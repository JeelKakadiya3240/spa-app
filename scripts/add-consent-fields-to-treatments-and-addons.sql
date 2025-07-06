-- Add consent fields to treatments and treatment_addons tables
-- This script adds consent_required and consent_text fields to support consent management

-- First, add consent fields to treatments table
DO $$ 
BEGIN
    -- Add consent_required column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'consent_required'
    ) THEN
        ALTER TABLE treatments ADD COLUMN consent_required BOOLEAN DEFAULT FALSE;
    END IF;

    -- Add consent_text column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'consent_text'
    ) THEN
        ALTER TABLE treatments ADD COLUMN consent_text TEXT;
    END IF;
END $$;

-- Add consent fields to treatment_addons table
DO $$ 
BEGIN
    -- Add consent_required column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' AND column_name = 'consent_required'
    ) THEN
        ALTER TABLE treatment_addons ADD COLUMN consent_required BOOLEAN DEFAULT FALSE;
    END IF;

    -- Add consent_text column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' AND column_name = 'consent_text'
    ) THEN
        ALTER TABLE treatment_addons ADD COLUMN consent_text TEXT;
    END IF;
END $$;

-- Create treatment_addon_associations table for many-to-many relationships
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, addon_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment_id 
ON treatment_addon_associations(treatment_id);

CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon_id 
ON treatment_addon_associations(addon_id);

CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active 
ON treatment_addon_associations(is_active);

-- Enable RLS on the new table
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view treatment addon associations" ON treatment_addon_associations;
DROP POLICY IF EXISTS "Users can insert treatment addon associations" ON treatment_addon_associations;
DROP POLICY IF EXISTS "Users can update treatment addon associations" ON treatment_addon_associations;
DROP POLICY IF EXISTS "Users can delete treatment addon associations" ON treatment_addon_associations;

-- Create RLS policies for treatment_addon_associations
CREATE POLICY "Users can view treatment addon associations" ON treatment_addon_associations
    FOR SELECT USING (true);

CREATE POLICY "Users can insert treatment addon associations" ON treatment_addon_associations
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update treatment addon associations" ON treatment_addon_associations
    FOR UPDATE USING (true);

CREATE POLICY "Users can delete treatment addon associations" ON treatment_addon_associations
    FOR DELETE USING (true);

-- Add comments for documentation
COMMENT ON TABLE treatment_addon_associations IS 'Many-to-many relationship between treatments and addons';
COMMENT ON COLUMN treatments.consent_required IS 'Whether this treatment requires special consent from the client';
COMMENT ON COLUMN treatments.consent_text IS 'Custom consent text to be shown to clients';
COMMENT ON COLUMN treatment_addons.consent_required IS 'Whether this addon requires special consent from the client';
COMMENT ON COLUMN treatment_addons.consent_text IS 'Custom consent text to be shown to clients';

-- Update existing records to have default consent values
UPDATE treatments SET consent_required = FALSE WHERE consent_required IS NULL;
UPDATE treatment_addons SET consent_required = FALSE WHERE consent_required IS NULL;
