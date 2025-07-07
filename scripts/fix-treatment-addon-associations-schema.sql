-- Fix treatment_addon_associations table schema
-- This script ensures the table has all required columns including is_active

-- Drop and recreate the table with proper structure
DROP TABLE IF EXISTS treatment_addon_associations CASCADE;

CREATE TABLE treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(treatment_id, addon_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment ON treatment_addon_associations(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon ON treatment_addon_associations(addon_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active ON treatment_addon_associations(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment_active ON treatment_addon_associations(treatment_id, is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon_active ON treatment_addon_associations(addon_id, is_active);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_treatment_addon_associations_updated_at ON treatment_addon_associations;
CREATE TRIGGER update_treatment_addon_associations_updated_at
    BEFORE UPDATE ON treatment_addon_associations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view treatment addon associations" ON treatment_addon_associations;
DROP POLICY IF EXISTS "Admins can manage treatment addon associations" ON treatment_addon_associations;

-- Create RLS policies
CREATE POLICY "Users can view treatment addon associations" ON treatment_addon_associations
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage treatment addon associations" ON treatment_addon_associations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

-- Populate with some sample associations if treatments and addons exist
DO $$
DECLARE
    treatment_record RECORD;
    addon_record RECORD;
    association_count INTEGER := 0;
BEGIN
    -- Get some treatments and addons to create sample associations
    FOR treatment_record IN 
        SELECT id, name FROM treatments WHERE is_active = true LIMIT 5
    LOOP
        FOR addon_record IN 
            SELECT id, name FROM treatment_addons WHERE is_active = true LIMIT 3
        LOOP
            -- Create association if it doesn't exist
            INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
            VALUES (treatment_record.id, addon_record.id, true)
            ON CONFLICT (treatment_id, addon_id) DO NOTHING;
            
            association_count := association_count + 1;
        END LOOP;
    END LOOP;
    
    RAISE NOTICE 'Created % sample treatment-addon associations', association_count;
END $$;

-- Verification
SELECT 
    'Treatment Addon Associations' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_records
FROM treatment_addon_associations;

RAISE NOTICE 'Treatment addon associations table schema fixed successfully!';
