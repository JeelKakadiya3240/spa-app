-- Fix treatment category references and ensure proper data structure
-- Version 2: Fixed ON CONFLICT issue

-- First, let's check the current structure of treatment_categories table
-- and make sure it has all required columns
DO $$ 
BEGIN
    -- Add color column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'color') THEN
        ALTER TABLE treatment_categories ADD COLUMN color VARCHAR(7) DEFAULT '#3B82F6';
    END IF;
    
    -- Add icon column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'icon') THEN
        ALTER TABLE treatment_categories ADD COLUMN icon VARCHAR(50);
    END IF;
    
    -- Add display_order column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'display_order') THEN
        ALTER TABLE treatment_categories ADD COLUMN display_order INTEGER;
    END IF;
END $$;

-- Update existing categories to have proper colors if they don't have them
UPDATE treatment_categories 
SET color = COALESCE(NULLIF(color, ''), '#3B82F6')
WHERE color IS NULL OR color = '';

-- Update display_order for existing categories if not set
UPDATE treatment_categories 
SET display_order = COALESCE(display_order, 0)
WHERE display_order IS NULL;

-- Ensure the Body category has a proper color and order
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Body') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (
            gen_random_uuid(),
            'Body',
            'Body treatments and wellness services',
            '#10B981',
            'User',
            true,
            2,
            NOW(),
            NOW()
        );
    END IF;
END $$;

-- Update existing categories with default values
UPDATE treatment_categories 
SET 
    color = CASE 
        WHEN name = 'Body' THEN '#10B981'
        WHEN name = 'Face' THEN '#F59E0B'
        WHEN name = 'Wellness' THEN '#8B5CF6'
        ELSE '#3B82F6'
    END,
    icon = CASE 
        WHEN name = 'Body' THEN 'User'
        WHEN name = 'Face' THEN 'Smile'
        WHEN name = 'Wellness' THEN 'Heart'
        ELSE 'Sparkles'
    END,
    display_order = CASE 
        WHEN name = 'Face' THEN 1
        WHEN name = 'Body' THEN 2
        WHEN name = 'Wellness' THEN 3
        ELSE 99
    END
WHERE color IS NULL OR icon IS NULL OR display_order IS NULL;

-- Add some default categories if they don't exist (using proper existence check)
DO $$
BEGIN
    -- Facial category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Facial') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Facial', 'Facial treatments and skincare services', '#3B82F6', 'Smile', true, 1, NOW(), NOW());
    END IF;

    -- Massage category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Massage') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Massage', 'Massage therapy and relaxation services', '#8B5CF6', 'Heart', true, 3, NOW(), NOW());
    END IF;

    -- Beauty category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Beauty') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Beauty', 'Beauty and cosmetic treatments', '#EC4899', 'Sparkles', true, 5, NOW(), NOW());
    END IF;

    -- Aesthetic category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Aesthetic') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Aesthetic', 'Advanced aesthetic procedures', '#F59E0B', 'Sparkles', true, 6, NOW(), NOW());
    END IF;
END $$;

-- Ensure treatments table references are correct
-- First, get a valid category ID to use as default
DO $$
DECLARE
  default_category_id UUID;
BEGIN
  -- Get the Body category ID or any active category as fallback
  SELECT id INTO default_category_id 
  FROM treatment_categories 
  WHERE is_active = true 
  ORDER BY 
    CASE WHEN name = 'Body' THEN 1 ELSE 2 END,
    display_order, 
    name 
  LIMIT 1;

  -- Update treatments with invalid category references
  IF default_category_id IS NOT NULL THEN
    UPDATE treatments 
    SET treatment_categories = default_category_id::text,
        updated_at = NOW()
    WHERE treatment_categories IS NULL 
       OR treatment_categories NOT IN (SELECT id::text FROM treatment_categories WHERE is_active = true);

    -- Same for treatment_addons
    UPDATE treatment_addons 
    SET treatment_categories = default_category_id::text,
        updated_at = NOW()
    WHERE treatment_categories IS NULL 
       OR treatment_categories NOT IN (SELECT id::text FROM treatment_categories WHERE is_active = true);
  END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_categories_active ON treatment_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_display_order ON treatment_categories(display_order);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_name ON treatment_categories(name) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_category ON treatment_addons(treatment_categories);

-- Add a unique constraint on name for active categories (optional, for data integrity)
-- This will prevent duplicate category names
CREATE UNIQUE INDEX IF NOT EXISTS idx_treatment_categories_unique_name 
ON treatment_categories(LOWER(name)) WHERE is_active = true;

-- Create some sample treatments if none exist
DO $$
DECLARE
    body_category_id UUID;
    face_category_id UUID;
BEGIN
    -- Get category IDs
    SELECT id INTO body_category_id FROM treatment_categories WHERE name = 'Body' LIMIT 1;
    SELECT id INTO face_category_id FROM treatment_categories WHERE name = 'Face' LIMIT 1;
    
    -- Add sample body treatments if none exist
    IF NOT EXISTS (SELECT 1 FROM treatments WHERE treatment_categories = body_category_id::text) THEN
        INSERT INTO treatments (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Full Body Massage', 'Relaxing full body massage therapy', 60, 120.00, body_category_id::text, true, NOW(), NOW()),
            (gen_random_uuid(), 'Body Wrap', 'Detoxifying body wrap treatment', 90, 150.00, body_category_id::text, true, NOW(), NOW()),
            (gen_random_uuid(), 'Hot Stone Massage', 'Therapeutic hot stone massage', 75, 140.00, body_category_id::text, true, NOW(), NOW());
    END IF;
    
    -- Add sample face treatments if none exist
    IF face_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM treatments WHERE treatment_categories = face_category_id::text) THEN
        INSERT INTO treatments (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Classic Facial', 'Deep cleansing and moisturizing facial', 60, 80.00, face_category_id::text, true, NOW(), NOW()),
            (gen_random_uuid(), 'Anti-Aging Facial', 'Advanced anti-aging facial treatment', 75, 120.00, face_category_id::text, true, NOW(), NOW());
    END IF;
END $$;

-- Add some sample add-ons
DO $$
DECLARE
    body_category_id UUID;
BEGIN
    SELECT id INTO body_category_id FROM treatment_categories WHERE name = 'Body' LIMIT 1;
    
    IF body_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM treatment_addons WHERE treatment_categories = body_category_id::text) THEN
        INSERT INTO treatment_addons (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Aromatherapy Enhancement', 'Add essential oils to your treatment', 0, 15.00, body_category_id::text, true, NOW(), NOW()),
            (gen_random_uuid(), 'Extended Session', 'Add 30 minutes to your treatment', 30, 40.00, body_category_id::text, true, NOW(), NOW());
    END IF;
END $$;

-- Verify the data and show results
SELECT 
  'Categories Overview' as section,
  tc.id,
  tc.name,
  tc.description,
  tc.color,
  tc.icon,
  tc.is_active,
  tc.display_order,
  COUNT(DISTINCT t.id) as treatment_count,
  COUNT(DISTINCT ta.id) as addon_count,
  (COUNT(DISTINCT t.id) + COUNT(DISTINCT ta.id)) as total_usage
FROM treatment_categories tc
LEFT JOIN treatments t ON t.treatment_categories = tc.id::text AND t.is_active = true
LEFT JOIN treatment_addons ta ON ta.treatment_categories = tc.id::text AND ta.is_active = true
WHERE tc.is_active = true
GROUP BY tc.id, tc.name, tc.description, tc.color, tc.icon, tc.is_active, tc.display_order
ORDER BY tc.display_order NULLS LAST, tc.name;

-- Show any treatments without categories
SELECT 
  'Treatments without categories' as section,
  COUNT(*) as count
FROM treatments 
WHERE treatment_categories IS NULL AND is_active = true;

-- Show any addons without categories  
SELECT 
  'Addons without categories' as section,
  COUNT(*) as count
FROM treatment_addons 
WHERE treatment_categories IS NULL AND is_active = true;

-- Update timestamps
UPDATE treatment_categories SET updated_at = NOW() WHERE updated_at < created_at;
