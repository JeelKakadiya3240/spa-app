-- Update category colors to make them visually distinct
-- This script assigns unique colors and icons to each category

-- Update Facial category
UPDATE treatment_categories 
SET 
  color = '#3B82F6',  -- Blue
  icon = 'Sparkles',
  updated_at = NOW()
WHERE name = 'Facial' AND is_active = true;

-- Update Body category  
UPDATE treatment_categories 
SET 
  color = '#10B981',  -- Green
  icon = 'Heart',
  updated_at = NOW()
WHERE name = 'Body' AND is_active = true;

-- Update Laser category
UPDATE treatment_categories 
SET 
  color = '#EF4444',  -- Red
  icon = 'Zap',
  updated_at = NOW()
WHERE name = 'Laser' AND is_active = true;

-- Verify the updates
SELECT 
  id,
  name,
  color,
  icon,
  is_active,
  display_order
FROM treatment_categories 
WHERE is_active = true
ORDER BY display_order, name;

-- Show sample of treatments with their updated category colors
SELECT 
  t.name as treatment_name,
  tc.name as category_name,
  tc.color as category_color,
  tc.icon as category_icon,
  t.price,
  t.duration
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.is_active = true
ORDER BY tc.name, t.name
LIMIT 10;

-- Show sample of add-ons with their updated category colors
SELECT 
  ta.name as addon_name,
  tc.name as category_name,
  tc.color as category_color,
  tc.icon as category_icon,
  ta.price,
  ta.duration
FROM treatment_addons ta
LEFT JOIN treatment_categories tc ON ta.treatment_categories = tc.id
WHERE ta.is_active = true
ORDER BY tc.name, ta.name
LIMIT 10;
