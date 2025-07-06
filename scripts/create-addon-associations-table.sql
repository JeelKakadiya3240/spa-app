-- Create comprehensive addon association system
-- This script sets up the many-to-many relationship between treatments and addons

BEGIN;

-- 1. Create the treatment_addon_associations table
CREATE TABLE IF NOT EXISTS public.treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES public.treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES public.treatment_addons(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, addon_id)
);

-- 2. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_treatment_id ON public.treatment_addon_associations(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_addon_id ON public.treatment_addon_associations(addon_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_is_active ON public.treatment_addon_associations(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_unique ON public.treatment_addon_associations(treatment_id, addon_id);

-- 3. Enable RLS and create policies
ALTER TABLE public.treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "treatment_addon_associations_select_policy" ON public.treatment_addon_associations;
DROP POLICY IF EXISTS "treatment_addon_associations_insert_policy" ON public.treatment_addon_associations;
DROP POLICY IF EXISTS "treatment_addon_associations_update_policy" ON public.treatment_addon_associations;
DROP POLICY IF EXISTS "treatment_addon_associations_delete_policy" ON public.treatment_addon_associations;

-- Create RLS policies
CREATE POLICY "treatment_addon_associations_select_policy" ON public.treatment_addon_associations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'office', 'therapist')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addon_associations_insert_policy" ON public.treatment_addon_associations
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addon_associations_update_policy" ON public.treatment_addon_associations
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addon_associations_delete_policy" ON public.treatment_addon_associations
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role = 'admin'
            AND up.is_active = true
        )
    );

-- 4. Create updated_at trigger
CREATE OR REPLACE FUNCTION update_treatment_addon_associations_updated_at()
RETURNS TRIGGER AS $trigger_function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$trigger_function$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_treatment_addon_associations_updated_at ON public.treatment_addon_associations;
CREATE TRIGGER trigger_update_treatment_addon_associations_updated_at
    BEFORE UPDATE ON public.treatment_addon_associations
    FOR EACH ROW
    EXECUTE FUNCTION update_treatment_addon_associations_updated_at();

-- 5. Clear existing associations to start fresh
DELETE FROM public.treatment_addon_associations;

-- 6. Create associations for treatment-specific addons (those with treatment_id set)
INSERT INTO public.treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
    ta.treatment_id,
    ta.id as addon_id,
    true as is_active
FROM public.treatment_addons ta
WHERE ta.treatment_id IS NOT NULL 
AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- 7. Associate general addons (those with treatment_id = NULL) with all treatments
INSERT INTO public.treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
    t.id as treatment_id,
    ta.id as addon_id,
    true as is_active
FROM public.treatments t
CROSS JOIN public.treatment_addons ta
WHERE t.is_active = true 
AND ta.is_active = true 
AND ta.treatment_id IS NULL  -- Only general addons
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- 8. Create a trigger function to automatically associate addons when treatments are assigned to locations
CREATE OR REPLACE FUNCTION auto_associate_treatment_addons()
RETURNS TRIGGER AS $trigger_function$
BEGIN
    -- When a treatment is made available at a location, also make its addons available
    IF NEW.is_available = true THEN
        INSERT INTO public.location_addons (location_id, addon_id, is_available, price_adjustment, created_at, updated_at)
        SELECT 
            NEW.location_id,
            taa.addon_id,
            true,
            0.00,
            NOW(),
            NOW()
        FROM public.treatment_addon_associations taa
        WHERE taa.treatment_id = NEW.treatment_id
        AND taa.is_active = true
        ON CONFLICT (location_id, addon_id) 
        DO UPDATE SET 
            is_available = true,
            updated_at = NOW();
    END IF;
    
    -- When a treatment is made unavailable at a location, optionally make its specific addons unavailable
    -- (We'll keep general addons available as they might be used by other treatments)
    IF NEW.is_available = false THEN
        UPDATE public.location_addons 
        SET is_available = false, updated_at = NOW()
        WHERE location_id = NEW.location_id
        AND addon_id IN (
            SELECT taa.addon_id 
            FROM public.treatment_addon_associations taa
            JOIN public.treatment_addons ta ON taa.addon_id = ta.id
            WHERE taa.treatment_id = NEW.treatment_id
            AND taa.is_active = true
            AND ta.treatment_id IS NOT NULL  -- Only treatment-specific addons
        );
    END IF;
    
    RETURN NEW;
END;
$trigger_function$ LANGUAGE plpgsql;

-- 9. Create the trigger on location_treatments table
DROP TRIGGER IF EXISTS trigger_auto_associate_treatment_addons ON public.location_treatments;
CREATE TRIGGER trigger_auto_associate_treatment_addons
    AFTER INSERT OR UPDATE ON public.location_treatments
    FOR EACH ROW
    EXECUTE FUNCTION auto_associate_treatment_addons();

-- 10. Create a view for easy querying of treatment-addon relationships (recreated after column type changes)
CREATE OR REPLACE VIEW public.treatment_addon_details AS
SELECT 
    t.id as treatment_id,
    t.name as treatment_name,
    t.base_price as treatment_price,
    t.duration as treatment_duration,
    ta.id as addon_id,
    ta.name as addon_name,
    ta.description as addon_description,
    ta.base_price as addon_price,
    ta.duration as addon_duration,
    taa.is_active as association_active,
    taa.created_at as associated_at,
    CASE 
        WHEN ta.treatment_id IS NOT NULL THEN 'Treatment-specific'
        ELSE 'General'
    END as addon_type
FROM public.treatments t
JOIN public.treatment_addon_associations taa ON t.id = taa.treatment_id
JOIN public.treatment_addons ta ON taa.addon_id = ta.id
WHERE t.is_active = true AND ta.is_active = true AND taa.is_active = true
ORDER BY t.name, addon_type, ta.name;

-- 11. Drop existing functions to avoid conflicts
DROP FUNCTION IF EXISTS get_treatment_addons(UUID);
DROP FUNCTION IF EXISTS get_addon_treatments(UUID);
DROP FUNCTION IF EXISTS get_location_treatment_addons(UUID, UUID);

-- 12. Create helper functions with proper data type matching
CREATE OR REPLACE FUNCTION get_treatment_addons(treatment_id_param UUID)
RETURNS TABLE (
    addon_id UUID,
    addon_name TEXT,
    addon_description TEXT,
    addon_price DECIMAL,
    addon_duration INTEGER,
    addon_type TEXT,
    is_associated BOOLEAN
) AS $function_body$
BEGIN
    RETURN QUERY
    SELECT 
        ta.id,
        ta.name::TEXT,
        ta.description::TEXT,
        ta.base_price,
        ta.duration,
        CASE 
            WHEN ta.treatment_id IS NOT NULL THEN 'Treatment-specific'::TEXT
            ELSE 'General'::TEXT
        END,
        CASE WHEN taa.id IS NOT NULL THEN true ELSE false END
    FROM public.treatment_addons ta
    LEFT JOIN public.treatment_addon_associations taa ON (
        ta.id = taa.addon_id 
        AND taa.treatment_id = treatment_id_param 
        AND taa.is_active = true
    )
    WHERE ta.is_active = true
    ORDER BY ta.name;
END;
$function_body$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_addon_treatments(addon_id_param UUID)
RETURNS TABLE (
    treatment_id UUID,
    treatment_name TEXT,
    treatment_price DECIMAL,
    treatment_duration INTEGER,
    is_associated BOOLEAN
) AS $function_body$
BEGIN
    RETURN QUERY
    SELECT 
        t.id,
        t.name::TEXT,
        t.base_price,
        t.duration,
        CASE WHEN taa.id IS NOT NULL THEN true ELSE false END
    FROM public.treatments t
    LEFT JOIN public.treatment_addon_associations taa ON (
        t.id = taa.treatment_id 
        AND taa.addon_id = addon_id_param 
        AND taa.is_active = true
    )
    WHERE t.is_active = true
    ORDER BY t.name;
END;
$function_body$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_location_treatment_addons(location_id_param UUID, treatment_id_param UUID)
RETURNS TABLE (
    addon_id UUID,
    addon_name TEXT,
    addon_description TEXT,
    base_price DECIMAL,
    location_price DECIMAL,
    addon_duration INTEGER,
    is_available BOOLEAN,
    addon_type TEXT
) AS $function_body$
BEGIN
    RETURN QUERY
    SELECT 
        ta.id,
        ta.name::TEXT,
        ta.description::TEXT,
        ta.base_price,
        COALESCE(ta.base_price + la.price_adjustment, ta.base_price) as location_price,
        ta.duration,
        COALESCE(la.is_available, false),
        CASE 
            WHEN ta.treatment_id IS NOT NULL THEN 'Treatment-specific'::TEXT
            ELSE 'General'::TEXT
        END
    FROM public.treatment_addon_associations taa
    JOIN public.treatment_addons ta ON taa.addon_id = ta.id
    LEFT JOIN public.location_addons la ON (ta.id = la.addon_id AND la.location_id = location_id_param)
    WHERE taa.treatment_id = treatment_id_param
    AND taa.is_active = true
    AND ta.is_active = true
    ORDER BY addon_type, ta.name;
END;
$function_body$ LANGUAGE plpgsql;

-- 13. Verification and summary
DO $verification$
DECLARE
    total_associations INTEGER;
    treatments_with_addons INTEGER;
    addons_with_associations INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_associations FROM public.treatment_addon_associations WHERE is_active = true;
    SELECT COUNT(DISTINCT treatment_id) INTO treatments_with_addons FROM public.treatment_addon_associations WHERE is_active = true;
    SELECT COUNT(DISTINCT addon_id) INTO addons_with_associations FROM public.treatment_addon_associations WHERE is_active = true;
    
    RAISE NOTICE 'Association creation summary:';
    RAISE NOTICE '- Total associations: %', total_associations;
    RAISE NOTICE '- Treatments with addons: %', treatments_with_addons;
    RAISE NOTICE '- Addons with associations: %', addons_with_associations;
    
    IF total_associations = 0 THEN
        RAISE EXCEPTION 'No associations were created - check treatment and addon data';
    END IF;
END $verification$;

COMMIT;

-- Final verification with detailed breakdown
SELECT 
    'Detailed breakdown' as check_type,
    t.name as treatment_name,
    ta.name as addon_name,
    ta.base_price,
    ta.duration,
    CASE 
        WHEN ta.treatment_id IS NOT NULL THEN 'Treatment-specific'
        ELSE 'General'
    END as addon_type
FROM public.treatment_addon_associations taa
JOIN public.treatments t ON taa.treatment_id = t.id
JOIN public.treatment_addons ta ON taa.addon_id = ta.id
WHERE taa.is_active = true
AND t.is_active = true
AND ta.is_active = true
ORDER BY t.name, addon_type, ta.name;
