-- Create treatment-addon associations table and populate with relationships
-- This enables many-to-many relationships between treatments and addons

BEGIN;

-- 1. Create the associations table
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, addon_id)
);

-- 2. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_treatment_id ON treatment_addon_associations(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_addon_id ON treatment_addon_associations(addon_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_is_active ON treatment_addon_associations(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assoc_unique ON treatment_addon_associations(treatment_id, addon_id);

-- 3. Enable RLS and create policies
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "treatment_addon_associations_select_policy" ON treatment_addon_associations;
DROP POLICY IF EXISTS "treatment_addon_associations_insert_policy" ON treatment_addon_associations;
DROP POLICY IF EXISTS "treatment_addon_associations_update_policy" ON treatment_addon_associations;
DROP POLICY IF EXISTS "treatment_addon_associations_delete_policy" ON treatment_addon_associations;

-- Create RLS policies
CREATE POLICY "treatment_addon_associations_select_policy" ON treatment_addon_associations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role IN ('admin', 'office', 'therapist')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addon_associations_insert_policy" ON treatment_addon_associations
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addon_associations_update_policy" ON treatment_addon_associations
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addon_associations_delete_policy" ON treatment_addon_associations
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role = 'admin'
            AND up.is_active = true
        )
    );

-- 4. Create updated_at trigger
CREATE OR REPLACE FUNCTION update_treatment_addon_associations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_treatment_addon_associations_updated_at ON treatment_addon_associations;
CREATE TRIGGER trigger_update_treatment_addon_associations_updated_at
    BEFORE UPDATE ON treatment_addon_associations
    FOR EACH ROW
    EXECUTE FUNCTION update_treatment_addon_associations_updated_at();

-- 5. Clear existing associations to start fresh
DELETE FROM treatment_addon_associations;

-- 6. Create associations for treatment-specific addons
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
    ta.treatment_id,
    ta.id as addon_id,
    true as is_active
FROM treatment_addons ta
WHERE ta.treatment_id IS NOT NULL 
AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- 7. Associate general addons with all treatments
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
    t.id as treatment_id,
    ta.id as addon_id,
    true as is_active
FROM treatments t
CROSS JOIN treatment_addons ta
WHERE t.is_active = true 
AND ta.is_active = true 
AND ta.treatment_id IS NULL  -- Only general addons
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- 8. Verification and summary
DO $$
DECLARE
    total_associations INTEGER;
    treatments_with_addons INTEGER;
    addons_with_associations INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_associations FROM treatment_addon_associations WHERE is_active = true;
    SELECT COUNT(DISTINCT treatment_id) INTO treatments_with_addons FROM treatment_addon_associations WHERE is_active = true;
    SELECT COUNT(DISTINCT addon_id) INTO addons_with_associations FROM treatment_addon_associations WHERE is_active = true;
    
    RAISE NOTICE 'Association creation summary:';
    RAISE NOTICE '- Total associations: %', total_associations;
    RAISE NOTICE '- Treatments with addons: %', treatments_with_addons;
    RAISE NOTICE '- Addons with associations: %', addons_with_associations;
    
    IF total_associations = 0 THEN
        RAISE EXCEPTION 'No associations were created - check treatment and addon data';
    END IF;
END $$;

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
FROM treatment_addon_associations taa
JOIN treatments t ON taa.treatment_id = t.id
JOIN treatment_addons ta ON taa.addon_id = ta.id
WHERE taa.is_active = true
AND t.is_active = true
AND ta.is_active = true
ORDER BY t.name, addon_type, ta.name;
