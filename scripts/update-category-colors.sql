-- Update treatment categories with vibrant colors
UPDATE treatment_categories 
SET 
  color = CASE 
    WHEN name ILIKE '%facial%' OR name ILIKE '%skin%' THEN '#FF6B6B'
    WHEN name ILIKE '%massage%' OR name ILIKE '%body%' THEN '#4ECDC4'
    WHEN name ILIKE '%laser%' OR name ILIKE '%light%' THEN '#45B7D1'
    WHEN name ILIKE '%injection%' OR name ILIKE '%filler%' THEN '#96CEB4'
    WHEN name ILIKE '%peel%' OR name ILIKE '%chemical%' THEN '#FFEAA7'
    WHEN name ILIKE '%wellness%' OR name ILIKE '%health%' THEN '#DDA0DD'
    ELSE '#98D8C8'
  END,
  updated_at = NOW()
WHERE color IS NULL OR color = '' OR color = '#000000';

-- Ensure all categories have proper display order
UPDATE treatment_categories 
SET display_order = COALESCE(display_order, 0)
WHERE display_order IS NULL;

-- Update specific categories if they exist
UPDATE treatment_categories 
SET 
  color = '#FF6B6B',
  icon = '✨',
  updated_at = NOW()
WHERE name = 'Facial Treatments';

UPDATE treatment_categories 
SET 
  color = '#4ECDC4',
  icon = '💆',
  updated_at = NOW()
WHERE name = 'Body Treatments';

UPDATE treatment_categories 
SET 
  color = '#45B7D1',
  icon = '⚡',
  updated_at = NOW()
WHERE name = 'Laser Treatments';

UPDATE treatment_categories 
SET 
  color = '#96CEB4',
  icon = '💉',
  updated_at = NOW()
WHERE name = 'Injectable Treatments';

UPDATE treatment_categories 
SET 
  color = '#FFEAA7',
  icon = '🧴',
  updated_at = NOW()
WHERE name = 'Chemical Peels';

UPDATE treatment_categories 
SET 
  color = '#DDA0DD',
  icon = '🌿',
  updated_at = NOW()
WHERE name = 'Wellness';

-- Add some sample categories if none exist
INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
SELECT 
  'Facial Treatments',
  'Professional facial treatments for skin health and beauty',
  '#FF6B6B',
  '✨',
  1,
  true,
  NOW(),
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Facial Treatments');

INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
SELECT 
  'Body Treatments',
  'Full body treatments and massage therapy',
  '#4ECDC4',
  '💆',
  2,
  true,
  NOW(),
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Body Treatments');

INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
SELECT 
  'Laser Treatments',
  'Advanced laser therapy and light treatments',
  '#45B7D1',
  '⚡',
  3,
  true,
  NOW(),
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Laser Treatments');

INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
SELECT 
  'Injectable Treatments',
  'Botox, fillers, and other injectable services',
  '#96CEB4',
  '💉',
  4,
  true,
  NOW(),
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Injectable Treatments');

INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
SELECT 
  'Chemical Peels',
  'Professional chemical peels and skin resurfacing',
  '#FFEAA7',
  '🧴',
  5,
  true,
  NOW(),
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Chemical Peels');

INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
SELECT 
  'Wellness',
  'Holistic wellness and health treatments',
  '#DDA0DD',
  '🌿',
  6,
  true,
  NOW(),
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Wellness');

-- Verify the updates
SELECT 
  name,
  description,
  color,
  icon,
  display_order,
  is_active
FROM treatment_categories 
ORDER BY display_order, name;
