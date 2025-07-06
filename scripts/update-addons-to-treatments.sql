-- Update addons to be associated with treatments instead of categories

-- First, let's see the current structure
SELECT 'Current treatment_addons structure:' as info;

-- Add treatment_id column to treatment_addons if it doesn't exist
ALTER TABLE treatment_addons 
ADD COLUMN IF NOT EXISTS treatment_id UUID REFERENCES treatments(id) ON DELETE CASCADE;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON treatment_addons(treatment_id);

-- Remove the category constraint since addons will be associated with treatments
ALTER TABLE treatment_addons 
DROP CONSTRAINT IF EXISTS treatment_addons_treatment_categories_fkey;

-- Update the treatment_addons table structure
-- Keep treatment_categories column for backward compatibility but make it nullable
ALTER TABLE treatment_addons 
ALTER COLUMN treatment_categories DROP NOT NULL;

-- Create a junction table for treatment-addon relationships (many-to-many)
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
  addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(treatment_id, addon_id)
);

-- Enable RLS for the new table
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "treatment_addon_associations_select_policy" ON treatment_addon_associations
  FOR SELECT USING (true);

CREATE POLICY "treatment_addon_associations_insert_policy" ON treatment_addon_associations
  FOR INSERT WITH CHECK (true);

CREATE POLICY "treatment_addon_associations_update_policy" ON treatment_addon_associations
  FOR UPDATE USING (true);

CREATE POLICY "treatment_addon_associations_delete_policy" ON treatment_addon_associations
  FOR DELETE USING (true);

-- Grant permissions
GRANT ALL ON treatment_addon_associations TO anon, authenticated;

-- Update existing addons to be associated with treatments based on category matching
-- This is a one-time migration to associate existing addons with treatments of the same category
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT DISTINCT t.id as treatment_id, ta.id as addon_id, true
FROM treatments t
JOIN treatment_addons ta ON t.treatment_categories = ta.treatment_categories
WHERE t.treatment_categories IS NOT NULL 
  AND ta.treatment_categories IS NOT NULL
  AND t.is_active = true 
  AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Verify the migration
SELECT 
  'Migration Results:' as info,
  COUNT(*) as total_associations
FROM treatment_addon_associations;

-- Show sample associations
SELECT 
  t.name as treatment_name,
  ta.name as addon_name,
  tc.name as category_name
FROM treatment_addon_associations taa
JOIN treatments t ON taa.treatment_id = t.id
JOIN treatment_addons ta ON taa.addon_id = ta.id
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE taa.is_active = true
LIMIT 10;
