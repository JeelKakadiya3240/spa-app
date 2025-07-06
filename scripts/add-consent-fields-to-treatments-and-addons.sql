-- Add consent fields to treatments table
ALTER TABLE treatments 
ADD COLUMN IF NOT EXISTS consent_required BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS consent_text TEXT;

-- Add consent fields to treatment_addons table
ALTER TABLE treatment_addons 
ADD COLUMN IF NOT EXISTS consent_required BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS consent_text TEXT;

-- Create treatment_addon_associations table if it doesn't exist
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
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment_id ON treatment_addon_associations(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon_id ON treatment_addon_associations(addon_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active ON treatment_addon_associations(is_active);

-- Add RLS policies for treatment_addon_associations
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view treatment addon associations" ON treatment_addon_associations;
DROP POLICY IF EXISTS "Admin and office users can manage treatment addon associations" ON treatment_addon_associations;

-- Policy for authenticated users to read associations
CREATE POLICY "Users can view treatment addon associations" ON treatment_addon_associations
    FOR SELECT USING (auth.role() = 'authenticated');

-- Policy for admin/office users to manage associations
CREATE POLICY "Admin and office users can manage treatment addon associations" ON treatment_addon_associations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.id = auth.uid() 
            AND user_profiles.role IN ('admin', 'office')
            AND user_profiles.is_active = true
        )
    );

-- Update existing treatments and addons to have default consent values
UPDATE treatments SET consent_required = FALSE WHERE consent_required IS NULL;
UPDATE treatment_addons SET consent_required = FALSE WHERE consent_required IS NULL;

-- Add comments for documentation
COMMENT ON COLUMN treatments.consent_required IS 'Whether this treatment requires special consent from the client';
COMMENT ON COLUMN treatments.consent_text IS 'The consent text that will be shown to clients for this treatment';
COMMENT ON COLUMN treatment_addons.consent_required IS 'Whether this addon requires special consent from the client';
COMMENT ON COLUMN treatment_addons.consent_text IS 'The consent text that will be shown to clients for this addon';
COMMENT ON TABLE treatment_addon_associations IS 'Associates addons with treatments - many-to-many relationship';
