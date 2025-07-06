-- Ensure all required tables exist with proper structure

-- Create treatment_categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  color VARCHAR(7) NOT NULL DEFAULT '#98D8C8',
  icon VARCHAR(10),
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create treatments table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  duration INTEGER NOT NULL CHECK (duration > 0),
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  treatment_categories UUID REFERENCES treatment_categories(id),
  location_id UUID REFERENCES locations(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create treatment_addons table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_addons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  duration INTEGER DEFAULT 0 CHECK (duration >= 0),
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  treatment_categories UUID REFERENCES treatment_categories(id),
  location_id UUID REFERENCES locations(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatments_location ON treatments(location_id);
CREATE INDEX IF NOT EXISTS idx_treatments_active ON treatments(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_category ON treatment_addons(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_location ON treatment_addons(location_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_active ON treatment_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_order ON treatment_categories(display_order);

-- Enable RLS
ALTER TABLE treatment_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for treatment_categories
DROP POLICY IF EXISTS "treatment_categories_select_policy" ON treatment_categories;
CREATE POLICY "treatment_categories_select_policy" ON treatment_categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "treatment_categories_insert_policy" ON treatment_categories;
CREATE POLICY "treatment_categories_insert_policy" ON treatment_categories
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "treatment_categories_update_policy" ON treatment_categories;
CREATE POLICY "treatment_categories_update_policy" ON treatment_categories
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "treatment_categories_delete_policy" ON treatment_categories;
CREATE POLICY "treatment_categories_delete_policy" ON treatment_categories
  FOR DELETE USING (true);

-- Create RLS policies for treatments
DROP POLICY IF EXISTS "treatments_select_policy" ON treatments;
CREATE POLICY "treatments_select_policy" ON treatments
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "treatments_insert_policy" ON treatments;
CREATE POLICY "treatments_insert_policy" ON treatments
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "treatments_update_policy" ON treatments;
CREATE POLICY "treatments_update_policy" ON treatments
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "treatments_delete_policy" ON treatments;
CREATE POLICY "treatments_delete_policy" ON treatments
  FOR DELETE USING (true);

-- Create RLS policies for treatment_addons
DROP POLICY IF EXISTS "treatment_addons_select_policy" ON treatment_addons;
CREATE POLICY "treatment_addons_select_policy" ON treatment_addons
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "treatment_addons_insert_policy" ON treatment_addons;
CREATE POLICY "treatment_addons_insert_policy" ON treatment_addons
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "treatment_addons_update_policy" ON treatment_addons;
CREATE POLICY "treatment_addons_update_policy" ON treatment_addons
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "treatment_addons_delete_policy" ON treatment_addons;
CREATE POLICY "treatment_addons_delete_policy" ON treatment_addons
  FOR DELETE USING (true);

-- Insert sample categories if none exist
INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
VALUES 
  ('Facial Treatments', 'Professional facial treatments for skin health and beauty', '#FF6B6B', '✨', 1, true, NOW(), NOW()),
  ('Body Treatments', 'Full body treatments and massage therapy', '#4ECDC4', '💆', 2, true, NOW(), NOW()),
  ('Laser Treatments', 'Advanced laser therapy and light treatments', '#45B7D1', '⚡', 3, true, NOW(), NOW()),
  ('Injectable Treatments', 'Botox, fillers, and other injectable services', '#96CEB4', '💉', 4, true, NOW(), NOW()),
  ('Chemical Peels', 'Professional chemical peels and skin resurfacing', '#FFEAA7', '🧴', 5, true, NOW(), NOW()),
  ('Wellness', 'Holistic wellness and health treatments', '#DDA0DD', '🌿', 6, true, NOW(), NOW())
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  color = EXCLUDED.color,
  icon = EXCLUDED.icon,
  display_order = EXCLUDED.display_order,
  updated_at = NOW();

-- Verify the setup
SELECT 'Categories created:' as status, COUNT(*) as count FROM treatment_categories WHERE is_active = true;
SELECT 'Treatments exist:' as status, COUNT(*) as count FROM treatments WHERE is_active = true;
SELECT 'Add-ons exist:' as status, COUNT(*) as count FROM treatment_addons WHERE is_active = true;
