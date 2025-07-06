-- Fix addon display issues and ensure proper UUID handling
-- This script addresses type casting issues and creates comprehensive addon data

BEGIN;

-- 1. Drop dependent views first to allow column type changes
DROP VIEW IF EXISTS public.treatment_addon_details;

-- 2. Check and fix the treatment_addons table structure
DO $fix_table_structure$
BEGIN
    -- Check if treatment_id column exists and has correct type
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
        AND column_name = 'treatment_id' 
        AND data_type = 'uuid'
    ) THEN
        -- Add or fix the treatment_id column
        ALTER TABLE public.treatment_addons 
        ADD COLUMN IF NOT EXISTS treatment_id UUID REFERENCES public.treatments(id) ON DELETE SET NULL;
    END IF;
    
    -- Ensure base_price column exists with correct type
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
        AND column_name = 'base_price' 
        AND data_type = 'numeric'
    ) THEN
        ALTER TABLE public.treatment_addons 
        ADD COLUMN IF NOT EXISTS base_price DECIMAL(10,2) DEFAULT 0.00;
    END IF;
    
    -- Ensure duration column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
        AND column_name = 'duration'
    ) THEN
        ALTER TABLE public.treatment_addons 
        ADD COLUMN IF NOT EXISTS duration INTEGER DEFAULT 0;
    END IF;
    
    -- Ensure description column is TEXT type (after dropping views)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
        AND column_name = 'description'
        AND data_type = 'character varying'
    ) THEN
        ALTER TABLE public.treatment_addons ALTER COLUMN description TYPE TEXT;
    END IF;
    
    -- Ensure name column is TEXT type for consistency (after dropping views)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
        AND column_name = 'name'
        AND data_type = 'character varying'
    ) THEN
        ALTER TABLE public.treatment_addons ALTER COLUMN name TYPE TEXT;
    END IF;
END $fix_table_structure$;

-- 3. Clear existing addon data to start fresh
DELETE FROM public.treatment_addon_associations WHERE TRUE;
DELETE FROM public.location_addons WHERE TRUE;
DELETE FROM public.treatment_addons WHERE TRUE;

-- 4. Create comprehensive addon data with proper UUID handling
INSERT INTO public.treatment_addons (
    id, name, description, duration, base_price, treatment_id, is_active, created_at, updated_at
) VALUES 
-- General addons (available for all treatments)
(gen_random_uuid(), 'Hot Towel Treatment', 'Relaxing hot towel application to open pores and enhance relaxation', 10, 15.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Aromatherapy Enhancement', 'Essential oil aromatherapy to enhance relaxation during treatment', 0, 20.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Cooling Gel Mask', 'Soothing cooling mask to reduce inflammation and calm skin', 15, 25.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'LED Light Therapy', 'Red and blue light therapy for skin rejuvenation and acne treatment', 20, 35.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Oxygen Infusion Treatment', 'Pure oxygen infusion to boost skin hydration and glow', 15, 45.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Peptide Firming Serum', 'Anti-aging peptide serum application for firmer skin', 5, 30.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Brightening Serum Application', 'Vitamin C brightening serum for radiant complexion', 5, 28.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Hydrating Eye Treatment', 'Specialized eye area hydration and anti-aging treatment', 15, 35.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Microcurrent Facial Toning', 'Non-invasive microcurrent therapy for facial muscle toning', 20, 50.00, NULL::uuid, true, NOW(), NOW()),
(gen_random_uuid(), 'Exfoliating Enzyme Mask', 'Gentle enzyme mask for natural exfoliation and skin renewal', 20, 32.00, NULL::uuid, true, NOW(), NOW()),

-- Hydrafacial-specific addons
(gen_random_uuid(), 'Hydrafacial Booster Serum', 'Specialized booster serum designed for Hydrafacial treatments', 5, 30.00, 
    (SELECT id FROM public.treatments WHERE name = 'Hydrafacial' AND is_active = true LIMIT 1), true, NOW(), NOW()),
(gen_random_uuid(), 'Hydrafacial Eye Treatment', 'Hydrafacial-specific eye area treatment with specialized tips', 15, 25.00, 
    (SELECT id FROM public.treatments WHERE name = 'Hydrafacial' AND is_active = true LIMIT 1), true, NOW(), NOW()),
(gen_random_uuid(), 'Deep Cleansing Boost', 'Enhanced deep cleansing specifically for Hydrafacial procedures', 15, 30.00, 
    (SELECT id FROM public.treatments WHERE name = 'Hydrafacial' AND is_active = true LIMIT 1), true, NOW(), NOW()),
(gen_random_uuid(), 'Collagen Infusion Mask', 'Premium collagen mask for post-Hydrafacial skin enhancement', 20, 40.00, 
    (SELECT id FROM public.treatments WHERE name = 'Hydrafacial' AND is_active = true LIMIT 1), true, NOW(), NOW()),
(gen_random_uuid(), 'Vitamin C Serum Boost', 'High-potency Vitamin C serum for Hydrafacial enhancement', 5, 28.00, 
    (SELECT id FROM public.treatments WHERE name = 'Hydrafacial' AND is_active = true LIMIT 1), true, NOW(), NOW()),

-- Chemical Peel-specific addons
(gen_random_uuid(), 'Post-Peel Neutralizing Treatment', 'Specialized neutralizing treatment for chemical peels', 10, 25.00, 
    (SELECT id FROM public.treatments WHERE name = 'Chemical Peel' AND is_active = true LIMIT 1), true, NOW(), NOW()),
(gen_random_uuid(), 'Healing Balm Application', 'Therapeutic healing balm for post-peel skin care', 5, 20.00, 
    (SELECT id FROM public.treatments WHERE name = 'Chemical Peel' AND is_active = true LIMIT 1), true, NOW(), NOW()),

-- Microdermabrasion-specific addons
(gen_random_uuid(), 'Diamond Tip Upgrade', 'Premium diamond tip for enhanced microdermabrasion results', 0, 35.00, 
    (SELECT id FROM public.treatments WHERE name = 'Microdermabrasion' AND is_active = true LIMIT 1), true, NOW(), NOW()),
(gen_random_uuid(), 'Post-Microderm Hydration Mask', 'Intensive hydration mask for post-microdermabrasion care', 15, 30.00, 
    (SELECT id FROM public.treatments WHERE name = 'Microdermabrasion' AND is_active = true LIMIT 1), true, NOW(), NOW()),

-- Laser Hair Removal-specific addons
(gen_random_uuid(), 'Cooling Gel Application', 'Specialized cooling gel for laser hair removal comfort', 5, 15.00, 
    (SELECT id FROM public.treatments WHERE name LIKE '%Laser Hair Removal%' AND is_active = true LIMIT 1), true, NOW(), NOW());

-- 5. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON public.treatment_addons(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON public.treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_name ON public.treatment_addons(name);

-- 6. Update RLS policies for treatment_addons
ALTER TABLE public.treatment_addons ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "treatment_addons_select_policy" ON public.treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_insert_policy" ON public.treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_update_policy" ON public.treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_delete_policy" ON public.treatment_addons;

-- Create comprehensive RLS policies
CREATE POLICY "treatment_addons_select_policy" ON public.treatment_addons
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'office', 'therapist')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addons_insert_policy" ON public.treatment_addons
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addons_update_policy" ON public.treatment_addons
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addons_delete_policy" ON public.treatment_addons
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = auth.uid()
            AND up.role = 'admin'
            AND up.is_active = true
        )
    );

-- 7. Create updated_at trigger
CREATE OR REPLACE FUNCTION update_treatment_addons_updated_at()
RETURNS TRIGGER AS $trigger_function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$trigger_function$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_treatment_addons_updated_at ON public.treatment_addons;
CREATE TRIGGER trigger_update_treatment_addons_updated_at
    BEFORE UPDATE ON public.treatment_addons
    FOR EACH ROW
    EXECUTE FUNCTION update_treatment_addons_updated_at();

-- 8. Verification
SELECT 
    'Summary' as status,
    'Add-ons ready for UI' as message,
    COUNT(*) as total_active_addons,
    COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as treatment_specific_addons,
    COUNT(CASE WHEN treatment_id IS NULL THEN 1 END) as general_addons
FROM public.treatment_addons 
WHERE is_active = true;

COMMIT;
