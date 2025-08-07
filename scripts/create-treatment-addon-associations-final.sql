-- Create the treatment_addon_associations table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL,
    addon_id UUID NOT NULL,
    is_recommended BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT fk_treatment_addon_treatment 
        FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE,
    CONSTRAINT fk_treatment_addon_addon 
        FOREIGN KEY (addon_id) REFERENCES treatment_addons(id) ON DELETE CASCADE,
    CONSTRAINT unique_treatment_addon 
        UNIQUE (treatment_id, addon_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment_id 
    ON treatment_addon_associations(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon_id 
    ON treatment_addon_associations(addon_id);

-- Add RLS policies if needed
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Allow read treatment addon associations" ON treatment_addon_associations;
DROP POLICY IF EXISTS "Allow full access to treatment addon associations for authenticated users" ON treatment_addon_associations;

-- Policy to allow reading associations
CREATE POLICY "Allow read treatment addon associations" 
    ON treatment_addon_associations FOR SELECT 
    USING (true);

-- Policy to allow insert/update/delete for authenticated users
CREATE POLICY "Allow full access to treatment addon associations for authenticated users" 
    ON treatment_addon_associations FOR ALL 
    USING (auth.role() = 'authenticated');

-- Display table info
SELECT 
    'treatment_addon_associations table created successfully' as result,
    COUNT(*) as existing_records
FROM treatment_addon_associations;
