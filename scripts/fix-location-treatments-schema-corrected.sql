-- Fix location_treatments table schema with proper UUID handling

-- First, ensure we have some basic categories to work with
INSERT INTO treatment_categories (id, name, description, color, is_active, display_order, created_at, updated_at)
VALUES 
    (gen_random_uuid(), 'Facial Treatments', 'Basic and advanced facial treatments', '#3b82f6', true, 1, NOW(), NOW()),
    (gen_random_uuid(), 'Advanced Treatments', 'Advanced aesthetic treatments', '#8b5cf6', true, 2, NOW(), NOW()),
    (gen_random_uuid(), 'Injectable Treatments', 'Botox and filler treatments', '#ef4444', true, 3, NOW(), NOW()),
    (gen_random_uuid(), 'Therapy Treatments', 'Light and energy-based therapies', '#22c55e', true, 4, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Get category IDs for reference
DO $$
DECLARE
    facial_cat_id UUID;
    advanced_cat_id UUID;
    injectable_cat_id UUID;
    therapy_cat_id UUID;
BEGIN
    -- Get category IDs
    SELECT id INTO facial_cat_id FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1;
    SELECT id INTO advanced_cat_id FROM treatment_categories WHERE name = 'Advanced Treatments' LIMIT 1;
    SELECT id INTO injectable_cat_id FROM treatment_categories WHERE name = 'Injectable Treatments' LIMIT 1;
    SELECT id INTO therapy_cat_id FROM treatment_categories WHERE name = 'Therapy Treatments' LIMIT 1;

    -- Add missing columns to location_treatments table
    BEGIN
        ALTER TABLE location_treatments ADD COLUMN is_active BOOLEAN DEFAULT false;
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE location_treatments ADD COLUMN price DECIMAL(10,2);
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE location_treatments ADD COLUMN duration_minutes INTEGER;
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE location_treatments ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW();
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE location_treatments ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    -- Ensure treatments table has proper structure
    BEGIN
        ALTER TABLE treatments ADD COLUMN is_active BOOLEAN DEFAULT true;
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE treatments ADD COLUMN base_price DECIMAL(10,2) DEFAULT 0;
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE treatments ADD COLUMN duration INTEGER DEFAULT 60;
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE treatments ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW();
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    BEGIN
        ALTER TABLE treatments ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
    EXCEPTION
        WHEN duplicate_column THEN NULL;
    END;

    -- Update existing treatments to have proper values
    UPDATE treatments 
    SET 
        is_active = COALESCE(is_active, true),
        base_price = COALESCE(base_price, 100.00),
        duration = COALESCE(duration, 60),
        created_at = COALESCE(created_at, NOW()),
        updated_at = COALESCE(updated_at, NOW())
    WHERE is_active IS NULL OR base_price IS NULL OR duration IS NULL OR created_at IS NULL OR updated_at IS NULL;

    -- Update treatments without categories to have a default category
    UPDATE treatments 
    SET treatment_categories = facial_cat_id
    WHERE treatment_categories IS NULL;

    -- Add sample treatments if the table is empty or has very few records
    IF (SELECT COUNT(*) FROM treatments) < 5 THEN
        INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, is_active, created_at, updated_at)
        VALUES
            (gen_random_uuid(), 'HydraFacial', 'Deep cleansing and hydrating facial treatment', 150.00, 60, facial_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Chemical Peel', 'Exfoliating treatment for skin renewal', 120.00, 45, facial_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Microneedling', 'Collagen induction therapy', 200.00, 90, advanced_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'LED Light Therapy', 'Anti-aging light treatment', 80.00, 30, therapy_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Dermaplaning', 'Exfoliation and hair removal', 100.00, 45, facial_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Oxygen Facial', 'Rejuvenating oxygen infusion treatment', 130.00, 50, facial_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Radiofrequency Treatment', 'Skin tightening and contouring', 250.00, 75, advanced_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Vampire Facial', 'PRP facial rejuvenation', 300.00, 90, advanced_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Botox Treatment', 'Wrinkle reduction injection', 350.00, 30, injectable_cat_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Dermal Fillers', 'Volume restoration treatment', 400.00, 45, injectable_cat_id, true, NOW(), NOW())
        ON CONFLICT (name) DO NOTHING;
    END IF;

END $$;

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
GRANT ALL ON treatment_categories TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Show final structure and data
SELECT 'Final treatments table structure:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'treatments' 
ORDER BY ordinal_position;

SELECT 'Final location_treatments table structure:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'location_treatments' 
ORDER BY ordinal_position;

SELECT 'Sample treatments with categories:' as info;
SELECT t.id, t.name, t.base_price, t.duration, tc.name as category_name, tc.color
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.is_active = true
LIMIT 10;
