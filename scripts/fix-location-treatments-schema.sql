-- Fix location_treatments table schema to match what the application expects

-- First, let's check the current structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'location_treatments' 
ORDER BY ordinal_position;

-- Add missing columns to location_treatments table
ALTER TABLE location_treatments 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Ensure treatments table has the expected structure
ALTER TABLE treatments 
ADD COLUMN IF NOT EXISTS treatment_categories TEXT DEFAULT 'general',
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS base_price DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS duration INTEGER DEFAULT 60,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Update existing treatments to have proper values
UPDATE treatments 
SET 
  treatment_categories = COALESCE(treatment_categories, 'general'),
  is_active = COALESCE(is_active, true),
  base_price = COALESCE(base_price, 100.00),
  duration = COALESCE(duration, 60)
WHERE treatment_categories IS NULL OR is_active IS NULL OR base_price IS NULL OR duration IS NULL;

-- Add some sample treatments if the table is empty
INSERT INTO treatments (name, description, base_price, duration, treatment_categories, is_active)
SELECT * FROM (VALUES
  ('HydraFacial', 'Deep cleansing and hydrating facial treatment', 150.00, 60, 'facial', true),
  ('Chemical Peel', 'Exfoliating treatment for skin renewal', 120.00, 45, 'facial', true),
  ('Microneedling', 'Collagen induction therapy', 200.00, 90, 'advanced', true),
  ('LED Light Therapy', 'Anti-aging light treatment', 80.00, 30, 'therapy', true),
  ('Dermaplaning', 'Exfoliation and hair removal', 100.00, 45, 'facial', true),
  ('Oxygen Facial', 'Rejuvenating oxygen infusion treatment', 130.00, 50, 'facial', true),
  ('Radiofrequency Treatment', 'Skin tightening and contouring', 250.00, 75, 'advanced', true),
  ('Vampire Facial', 'PRP facial rejuvenation', 300.00, 90, 'advanced', true),
  ('Botox Treatment', 'Wrinkle reduction injection', 350.00, 30, 'injectable', true),
  ('Dermal Fillers', 'Volume restoration treatment', 400.00, 45, 'injectable', true)
) AS t(name, description, base_price, duration, treatment_categories, is_active)
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = t.name);

-- Ensure proper foreign key constraints exist
ALTER TABLE location_treatments 
DROP CONSTRAINT IF EXISTS location_treatments_location_id_fkey,
DROP CONSTRAINT IF EXISTS location_treatments_treatment_id_fkey;

ALTER TABLE location_treatments 
ADD CONSTRAINT location_treatments_location_id_fkey 
  FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE,
ADD CONSTRAINT location_treatments_treatment_id_fkey 
  FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE;

-- Add unique constraint to prevent duplicate location-treatment pairs
ALTER TABLE location_treatments 
DROP CONSTRAINT IF EXISTS location_treatments_location_treatment_unique;

ALTER TABLE location_treatments 
ADD CONSTRAINT location_treatments_location_treatment_unique 
  UNIQUE(location_id, treatment_id);

-- Update RLS policies
ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "treatments_select_policy" ON treatments;
DROP POLICY IF EXISTS "treatments_insert_policy" ON treatments;
DROP POLICY IF EXISTS "treatments_update_policy" ON treatments;
DROP POLICY IF EXISTS "location_treatments_select_policy" ON location_treatments;
DROP POLICY IF EXISTS "location_treatments_insert_policy" ON location_treatments;
DROP POLICY IF EXISTS "location_treatments_update_policy" ON location_treatments;
DROP POLICY IF EXISTS "location_treatments_delete_policy" ON location_treatments;

-- Create new policies
CREATE POLICY "treatments_select_policy" ON treatments
  FOR SELECT USING (true);

CREATE POLICY "treatments_insert_policy" ON treatments
  FOR INSERT WITH CHECK (true);

CREATE POLICY "treatments_update_policy" ON treatments
  FOR UPDATE USING (true);

CREATE POLICY "location_treatments_select_policy" ON location_treatments
  FOR SELECT USING (true);

CREATE POLICY "location_treatments_insert_policy" ON location_treatments
  FOR INSERT WITH CHECK (true);

CREATE POLICY "location_treatments_update_policy" ON location_treatments
  FOR UPDATE USING (true);

CREATE POLICY "location_treatments_delete_policy" ON location_treatments
  FOR DELETE USING (true);

-- Grant permissions
GRANT ALL ON treatments TO anon, authenticated;
GRANT ALL ON location_treatments TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Show final structure
SELECT 'treatments' as table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'treatments' 
ORDER BY ordinal_position;

SELECT 'location_treatments' as table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'location_treatments' 
ORDER BY ordinal_position;

-- Show sample data
SELECT 'Sample treatments:' as info;
SELECT id, name, description, base_price, duration, treatment_categories, is_active
FROM treatments 
LIMIT 5;

SELECT 'Sample location_treatments:' as info;
SELECT id, location_id, treatment_id, is_active, price, duration_minutes
FROM location_treatments 
LIMIT 5;
