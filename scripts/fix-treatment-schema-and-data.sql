-- Fix treatment schema and data issues
-- This script will add missing columns and fix the data structure

-- First, ensure treatment_categories table has all required columns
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
        ALTER TABLE treatment_categories ADD COLUMN icon VARCHAR(50) DEFAULT 'Sparkles';
    END IF;
    
    -- Add display_order column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'display_order') THEN
        ALTER TABLE treatment_categories ADD COLUMN display_order INTEGER DEFAULT 0;
    END IF;

    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'is_active') THEN
        ALTER TABLE treatment_categories ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'created_at') THEN
        ALTER TABLE treatment_categories ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'updated_at') THEN
        ALTER TABLE treatment_categories ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Now ensure treatments table has the treatment_categories column
DO $$ 
BEGIN
    -- Add treatment_categories column to treatments if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'treatment_categories') THEN
        ALTER TABLE treatments ADD COLUMN treatment_categories UUID REFERENCES treatment_categories(id);
    END IF;

    -- Add duration column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'duration') THEN
        ALTER TABLE treatments ADD COLUMN duration INTEGER DEFAULT 60;
    END IF;

    -- Add price column if it doesn't exist (and base_price doesn't exist)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'price') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'treatments' AND column_name = 'base_price') THEN
        ALTER TABLE treatments ADD COLUMN price DECIMAL(10,2) DEFAULT 0.00;
    END IF;

    -- If base_price exists but price doesn't, add price column
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'treatments' AND column_name = 'base_price') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'treatments' AND column_name = 'price') THEN
        ALTER TABLE treatments ADD COLUMN price DECIMAL(10,2);
        -- Copy base_price to price
        UPDATE treatments SET price = base_price WHERE base_price IS NOT NULL;
    END IF;

    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'is_active') THEN
        ALTER TABLE treatments ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'created_at') THEN
        ALTER TABLE treatments ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'updated_at') THEN
        ALTER TABLE treatments ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Now ensure treatment_addons table has the treatment_categories column
DO $$ 
BEGIN
    -- Add treatment_categories column to treatment_addons if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'treatment_categories') THEN
        ALTER TABLE treatment_addons ADD COLUMN treatment_categories UUID REFERENCES treatment_categories(id);
    END IF;

    -- Add duration column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'duration') THEN
        ALTER TABLE treatment_addons ADD COLUMN duration INTEGER DEFAULT 0;
    END IF;

    -- Add price column if it doesn't exist (and base_price doesn't exist)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'price') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'treatment_addons' AND column_name = 'base_price') THEN
        ALTER TABLE treatment_addons ADD COLUMN price DECIMAL(10,2) DEFAULT 0.00;
    END IF;

    -- If base_price exists but price doesn't, add price column
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'treatment_addons' AND column_name = 'base_price') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'treatment_addons' AND column_name = 'price') THEN
        ALTER TABLE treatment_addons ADD COLUMN price DECIMAL(10,2);
        -- Copy base_price to price
        UPDATE treatment_addons SET price = base_price WHERE base_price IS NOT NULL;
    END IF;

    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'is_active') THEN
        ALTER TABLE treatment_addons ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'created_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'updated_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Update existing categories to have proper values
UPDATE treatment_categories 
SET 
    color = COALESCE(NULLIF(color, ''), '#3B82F6'),
    icon = COALESCE(NULLIF(icon, ''), 'Sparkles'),
    display_order = COALESCE(display_order, 0),
    is_active = COALESCE(is_active, true),
    created_at = COALESCE(created_at, NOW()),
    updated_at = COALESCE(updated_at, NOW())
WHERE color IS NULL OR color = '' OR icon IS NULL OR icon = '';

-- Create default categories if they don't exist
DO $$
BEGIN
    -- Facial category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Facial') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Facial', 'Facial treatments and skincare services', '#3B82F6', 'Smile', true, 1, NOW(), NOW());
    END IF;

    -- Body category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Body') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Body', 'Body treatments and wellness services', '#10B981', 'User', true, 2, NOW(), NOW());
    END IF;

    -- Massage category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Massage') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Massage', 'Massage therapy and relaxation services', '#8B5CF6', 'Heart', true, 3, NOW(), NOW());
    END IF;

    -- Beauty category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Beauty') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Beauty', 'Beauty and cosmetic treatments', '#EC4899', 'Sparkles', true, 4, NOW(), NOW());
    END IF;

    -- Wellness category
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Wellness') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Wellness', 'Wellness and therapeutic treatments', '#F59E0B', 'Heart', true, 5, NOW(), NOW());
    END IF;
END $$;

-- Fix treatment category references with proper UUID handling
DO $$
DECLARE
  default_category_id UUID;
BEGIN
  -- Get the Body category ID or any active category as fallback (as UUID)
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
    -- First, update treatments with NULL categories
    UPDATE treatments 
    SET treatment_categories = default_category_id,
        updated_at = NOW()
    WHERE treatment_categories IS NULL;

    -- Then, update treatments with invalid category references
    UPDATE treatments 
    SET treatment_categories = default_category_id,
        updated_at = NOW()
    WHERE treatment_categories IS NOT NULL 
      AND treatment_categories NOT IN (
        SELECT id FROM treatment_categories WHERE is_active = true
      );

    -- Same for treatment_addons - NULL categories
    UPDATE treatment_addons 
    SET treatment_categories = default_category_id,
        updated_at = NOW()
    WHERE treatment_categories IS NULL;

    -- Invalid category references for addons
    UPDATE treatment_addons 
    SET treatment_categories = default_category_id,
        updated_at = NOW()
    WHERE treatment_categories IS NOT NULL 
      AND treatment_categories NOT IN (
        SELECT id FROM treatment_categories WHERE is_active = true
      );
  END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_categories_active ON treatment_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_display_order ON treatment_categories(display_order);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_name ON treatment_categories(name) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_category ON treatment_addons(treatment_categories);

-- Add a unique constraint on name for active categories
CREATE UNIQUE INDEX IF NOT EXISTS idx_treatment_categories_unique_name 
ON treatment_categories(LOWER(name)) WHERE is_active = true;

-- Create some sample treatments if none exist
DO $$
DECLARE
    body_category_id UUID;
    facial_category_id UUID;
    massage_category_id UUID;
BEGIN
    -- Get category IDs as UUID
    SELECT id INTO body_category_id FROM treatment_categories WHERE name = 'Body' AND is_active = true LIMIT 1;
    SELECT id INTO facial_category_id FROM treatment_categories WHERE name = 'Facial' AND is_active = true LIMIT 1;
    SELECT id INTO massage_category_id FROM treatment_categories WHERE name = 'Massage' AND is_active = true LIMIT 1;
    
    -- Add sample body treatments if none exist
    IF body_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM treatments WHERE treatment_categories = body_category_id) THEN
        INSERT INTO treatments (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Full Body Massage', 'Relaxing full body massage therapy', 60, 120.00, body_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Body Wrap', 'Detoxifying body wrap treatment', 90, 150.00, body_category_id, true, NOW(), NOW());
    END IF;
    
    -- Add sample facial treatments if none exist
    IF facial_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM treatments WHERE treatment_categories = facial_category_id) THEN
        INSERT INTO treatments (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Classic Facial', 'Deep cleansing and moisturizing facial', 60, 80.00, facial_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Anti-Aging Facial', 'Advanced anti-aging facial treatment', 75, 120.00, facial_category_id, true, NOW(), NOW());
    END IF;

    -- Add sample massage treatments if none exist
    IF massage_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM treatments WHERE treatment_categories = massage_category_id) THEN
        INSERT INTO treatments (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Hot Stone Massage', 'Therapeutic hot stone massage', 75, 140.00, massage_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Swedish Massage', 'Classic Swedish massage therapy', 60, 100.00, massage_category_id, true, NOW(), NOW());
    END IF;
END $$;

-- Add some sample add-ons
DO $$
DECLARE
    body_category_id UUID;
    facial_category_id UUID;
BEGIN
    SELECT id INTO body_category_id FROM treatment_categories WHERE name = 'Body' AND is_active = true LIMIT 1;
    SELECT id INTO facial_category_id FROM treatment_categories WHERE name = 'Facial' AND is_active = true LIMIT 1;
    
    -- Add body add-ons
    IF body_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM treatment_addons WHERE treatment_categories = body_category_id) THEN
        INSERT INTO treatment_addons (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Aromatherapy Enhancement', 'Add essential oils to your treatment', 0, 15.00, body_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Extended Session', 'Add 30 minutes to your treatment', 30, 40.00, body_category_id, true, NOW(), NOW());
    END IF;

    -- Add facial add-ons
    IF facial_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM treatment_addons WHERE treatment_categories = facial_category_id) THEN
        INSERT INTO treatment_addons (id, name, description, duration, price, treatment_categories, is_active, created_at, updated_at)
        VALUES 
            (gen_random_uuid(), 'Eye Treatment Add-on', 'Specialized eye area treatment', 15, 25.00, facial_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Hydrating Mask', 'Deep hydration facial mask', 20, 30.00, facial_category_id, true, NOW(), NOW());
    END IF;
END $$;

-- Update any missing timestamps
UPDATE treatment_categories 
SET updated_at = NOW() 
WHERE updated_at IS NULL OR updated_at < created_at;

UPDATE treatments 
SET updated_at = NOW() 
WHERE updated_at IS NULL OR updated_at < created_at;

UPDATE treatment_addons 
SET updated_at = NOW() 
WHERE updated_at IS NULL OR updated_at < created_at;

-- Show results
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
LEFT JOIN treatments t ON t.treatment_categories = tc.id AND t.is_active = true
LEFT JOIN treatment_addons ta ON ta.treatment_categories = tc.id AND ta.is_active = true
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

-- Show sample of treatments with their categories
SELECT 
  'Sample Treatments' as section,
  t.name as treatment_name,
  tc.name as category_name,
  tc.color as category_color,
  t.price,
  t.duration
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.is_active = true
ORDER BY tc.display_order NULLS LAST, t.name
LIMIT 10;

-- Show sample of addons with their categories
SELECT 
  'Sample Add-ons' as section,
  ta.name as addon_name,
  tc.name as category_name,
  tc.color as category_color,
  ta.price,
  ta.duration
FROM treatment_addons ta
LEFT JOIN treatment_categories tc ON ta.treatment_categories = tc.id
WHERE ta.is_active = true
ORDER BY tc.display_order NULLS LAST, ta.name
LIMIT 10;
