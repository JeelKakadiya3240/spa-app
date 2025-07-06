-- Fix treatment relationships and ensure proper data structure

-- Ensure treatments table has proper structure
ALTER TABLE treatments 
ADD COLUMN IF NOT EXISTS treatment_categories TEXT DEFAULT 'general',
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Ensure location_treatments table has proper structure
CREATE TABLE IF NOT EXISTS location_treatments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT false,
  price DECIMAL(10,2),
  duration_minutes INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(location_id, treatment_id)
);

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
  ('Vampire Facial', 'PRP facial rejuvenation', 300.00, 90, 'advanced', true)
) AS t(name, description, base_price, duration, treatment_categories, is_active)
WHERE NOT EXISTS (SELECT 1 FROM treatments LIMIT 1);

-- Update RLS policies for treatments table
ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "treatments_select_policy" ON treatments;
CREATE POLICY "treatments_select_policy" ON treatments
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "treatments_insert_policy" ON treatments;
CREATE POLICY "treatments_insert_policy" ON treatments
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "treatments_update_policy" ON treatments;
CREATE POLICY "treatments_update_policy" ON treatments
  FOR UPDATE USING (true);

-- Update RLS policies for location_treatments table
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "location_treatments_select_policy" ON location_treatments;
CREATE POLICY "location_treatments_select_policy" ON location_treatments
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "location_treatments_insert_policy" ON location_treatments;
CREATE POLICY "location_treatments_insert_policy" ON location_treatments
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "location_treatments_update_policy" ON location_treatments;
CREATE POLICY "location_treatments_update_policy" ON location_treatments
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "location_treatments_delete_policy" ON location_treatments;
CREATE POLICY "location_treatments_delete_policy" ON location_treatments
  FOR DELETE USING (true);

-- Grant necessary permissions
GRANT ALL ON treatments TO anon, authenticated;
GRANT ALL ON location_treatments TO anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
