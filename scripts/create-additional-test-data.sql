-- Create additional test data for addon-treatment associations

-- Insert some standalone addons that can be associated with multiple treatments
INSERT INTO treatment_addons (
  name, 
  description, 
  duration, 
  base_price, 
  is_active,
  created_at,
  updated_at
) VALUES 
(
  'Aromatherapy Enhancement',
  'Add relaxing essential oils to any treatment',
  0,
  15.00,
  true,
  NOW(),
  NOW()
),
(
  'Hot Stone Addition',
  'Warm stones for enhanced relaxation',
  15,
  25.00,
  true,
  NOW(),
  NOW()
),
(
  'Collagen Boost Serum',
  'Premium anti-aging serum application',
  5,
  35.00,
  true,
  NOW(),
  NOW()
),
(
  'Lymphatic Drainage',
  'Gentle massage to reduce puffiness',
  20,
  40.00,
  true,
  NOW(),
  NOW()
)
ON CONFLICT DO NOTHING;

-- Create some cross-category associations
-- Associate aromatherapy with all facial treatments
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
  t.id as treatment_id,
  ta.id as addon_id,
  true
FROM treatments t
CROSS JOIN treatment_addons ta
WHERE t.treatment_categories IN (
  SELECT id FROM treatment_categories WHERE name = 'Facial'
)
AND ta.name = 'Aromatherapy Enhancement'
AND t.is_active = true
AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Associate hot stone with body treatments if they exist
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
  t.id as treatment_id,
  ta.id as addon_id,
  true
FROM treatments t
CROSS JOIN treatment_addons ta
WHERE t.treatment_categories IN (
  SELECT id FROM treatment_categories WHERE name ILIKE '%body%' OR name ILIKE '%massage%'
)
AND ta.name = 'Hot Stone Addition'
AND t.is_active = true
AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Show the results
SELECT 'New addon associations created:' as info;
SELECT 
  t.name as treatment_name,
  ta.name as addon_name,
  tc.name as category_name
FROM treatment_addon_associations taa
JOIN treatments t ON taa.treatment_id = t.id
JOIN treatment_addons ta ON taa.addon_id = ta.id
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE taa.is_active = true
  AND ta.name IN ('Aromatherapy Enhancement', 'Hot Stone Addition')
ORDER BY t.name, ta.name;
