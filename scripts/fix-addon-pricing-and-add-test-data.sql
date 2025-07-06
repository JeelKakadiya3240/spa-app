-- Fix addon pricing issues and add comprehensive test data

-- First, let's check current addon prices
SELECT 'Current addon prices before fix:' as info;
SELECT 
  name,
  base_price,
  duration,
  is_active
FROM treatment_addons
ORDER BY name;

-- Fix the zero-price addons with realistic pricing
UPDATE treatment_addons 
SET 
  base_price = CASE 
    WHEN name = 'Take-home LED Mask' THEN 45.00
    WHEN name = 'Hydrating Mask' THEN 25.00
    WHEN name = 'Eye Treatment Add-on' THEN 35.00
    WHEN name = 'Aromatherapy Enhancement' THEN 15.00
    WHEN name = 'Hot Stone Addition' THEN 25.00
    WHEN name = 'Collagen Boost Serum' THEN 35.00
    WHEN name = 'Lymphatic Drainage' THEN 40.00
    ELSE base_price
  END,
  updated_at = NOW()
WHERE base_price = 0 OR name IN (
  'Take-home LED Mask', 
  'Hydrating Mask', 
  'Eye Treatment Add-on',
  'Aromatherapy Enhancement',
  'Hot Stone Addition',
  'Collagen Boost Serum',
  'Lymphatic Drainage'
);

-- Add some additional diverse treatments for testing
INSERT INTO treatments (
  name, 
  description, 
  duration, 
  base_price, 
  treatment_categories,
  is_active,
  created_at,
  updated_at
) VALUES 
(
  'Deep Tissue Massage',
  'Therapeutic massage targeting muscle tension and knots',
  90,
  140.00,
  (SELECT id FROM treatment_categories WHERE name = 'Body' LIMIT 1),
  true,
  NOW(),
  NOW()
),
(
  'Hot Stone Massage',
  'Relaxing massage with heated volcanic stones',
  75,
  160.00,
  (SELECT id FROM treatment_categories WHERE name = 'Body' LIMIT 1),
  true,
  NOW(),
  NOW()
),
(
  'Prenatal Massage',
  'Gentle massage designed for expecting mothers',
  60,
  120.00,
  (SELECT id FROM treatment_categories WHERE name = 'Body' LIMIT 1),
  true,
  NOW(),
  NOW()
),
(
  'Acne Treatment Facial',
  'Specialized facial for acne-prone skin with extractions',
  75,
  95.00,
  (SELECT id FROM treatment_categories WHERE name = 'Facial' LIMIT 1),
  true,
  NOW(),
  NOW()
),
(
  'Anti-Aging Facial',
  'Advanced facial with peptides and collagen boosting ingredients',
  90,
  185.00,
  (SELECT id FROM treatment_categories WHERE name = 'Facial' LIMIT 1),
  true,
  NOW(),
  NOW()
)
ON CONFLICT DO NOTHING;

-- Add some body-specific addons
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
  'CBD Oil Enhancement',
  'Premium CBD-infused oil for enhanced relaxation',
  0,
  30.00,
  true,
  NOW(),
  NOW()
),
(
  'Sugar Scrub Exfoliation',
  'Full body exfoliation with natural sugar scrub',
  15,
  35.00,
  true,
  NOW(),
  NOW()
),
(
  'Muscle Relief Balm',
  'Therapeutic balm application for sore muscles',
  5,
  20.00,
  true,
  NOW(),
  NOW()
),
(
  'Pregnancy Pillow Support',
  'Specialized positioning pillows for prenatal treatments',
  0,
  10.00,
  true,
  NOW(),
  NOW()
),
(
  'LED Light Therapy',
  'Professional LED light treatment for skin rejuvenation',
  20,
  50.00,
  true,
  NOW(),
  NOW()
),
(
  'Oxygen Infusion',
  'Pressurized oxygen treatment for glowing skin',
  15,
  45.00,
  true,
  NOW(),
  NOW()
)
ON CONFLICT DO NOTHING;

-- Create strategic addon associations for the new treatments

-- Associate body treatments with appropriate addons
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
  t.id as treatment_id,
  ta.id as addon_id,
  true
FROM treatments t
CROSS JOIN treatment_addons ta
WHERE t.name IN ('Deep Tissue Massage', 'Hot Stone Massage')
  AND ta.name IN ('CBD Oil Enhancement', 'Muscle Relief Balm', 'Aromatherapy Enhancement')
  AND t.is_active = true
  AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Associate prenatal massage with specific addons
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
  t.id as treatment_id,
  ta.id as addon_id,
  true
FROM treatments t
CROSS JOIN treatment_addons ta
WHERE t.name = 'Prenatal Massage'
  AND ta.name IN ('Pregnancy Pillow Support', 'Aromatherapy Enhancement', 'CBD Oil Enhancement')
  AND t.is_active = true
  AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Associate advanced facials with premium addons
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
  t.id as treatment_id,
  ta.id as addon_id,
  true
FROM treatments t
CROSS JOIN treatment_addons ta
WHERE t.name IN ('Anti-Aging Facial', 'Acne Treatment Facial')
  AND ta.name IN ('LED Light Therapy', 'Oxygen Infusion', 'Collagen Boost Serum', 'Eye Treatment Add-on')
  AND t.is_active = true
  AND ta.is_active = true
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Add some cross-category associations for versatile addons
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
SELECT 
  t.id as treatment_id,
  ta.id as addon_id,
  true
FROM treatments t
CROSS JOIN treatment_addons ta
WHERE ta.name IN ('Aromatherapy Enhancement', 'Hot Stone Addition')
  AND t.is_active = true
  AND ta.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM treatment_addon_associations taa2 
    WHERE taa2.treatment_id = t.id AND taa2.addon_id = ta.id
  )
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Show updated pricing
SELECT 'Updated addon prices:' as info;
SELECT 
  name,
  base_price,
  duration,
  description
FROM treatment_addons
WHERE is_active = true
ORDER BY base_price DESC, name;

-- Show comprehensive treatment-addon associations
SELECT 'Complete treatment-addon associations:' as info;
SELECT 
  t.name as treatment_name,
  t.base_price as treatment_price,
  t.duration as treatment_duration,
  COUNT(taa.addon_id) as addon_count,
  COALESCE(SUM(ta.base_price), 0) as total_addon_value,
  COALESCE(SUM(ta.duration), 0) as total_addon_duration,
  t.base_price + COALESCE(SUM(ta.base_price), 0) as total_package_price,
  t.duration + COALESCE(SUM(ta.duration), 0) as total_package_duration
FROM treatments t
LEFT JOIN treatment_addon_associations taa ON t.id = taa.treatment_id AND taa.is_active = true
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id AND ta.is_active = true
WHERE t.is_active = true
GROUP BY t.id, t.name, t.base_price, t.duration
ORDER BY total_package_price DESC;

-- Show addon utilization stats
SELECT 'Addon utilization statistics:' as info;
SELECT 
  ta.name as addon_name,
  ta.base_price,
  ta.duration,
  COUNT(taa.treatment_id) as associated_treatments,
  STRING_AGG(t.name, ', ' ORDER BY t.name) as treatment_list
FROM treatment_addons ta
LEFT JOIN treatment_addon_associations taa ON ta.id = taa.addon_id AND taa.is_active = true
LEFT JOIN treatments t ON taa.treatment_id = t.id AND t.is_active = true
WHERE ta.is_active = true
GROUP BY ta.id, ta.name, ta.base_price, ta.duration
ORDER BY associated_treatments DESC, ta.base_price DESC;

-- Create some sample client data for testing the first visit forms
INSERT INTO clients (
  first_name,
  last_name,
  email,
  phone,
  date_of_birth,
  emergency_contact_name,
  emergency_contact_phone,
  is_active,
  created_at
) VALUES 
(
  'Sarah',
  'Johnson',
  'sarah.johnson@email.com',
  '(555) 123-4567',
  '1985-03-15',
  'Mike Johnson',
  '(555) 123-4568',
  true,
  NOW()
),
(
  'Emily',
  'Chen',
  'emily.chen@email.com',
  '(555) 234-5678',
  '1990-07-22',
  'David Chen',
  '(555) 234-5679',
  true,
  NOW()
),
(
  'Maria',
  'Rodriguez',
  'maria.rodriguez@email.com',
  '(555) 345-6789',
  '1988-11-08',
  'Carlos Rodriguez',
  '(555) 345-6790',
  true,
  NOW()
)
ON CONFLICT (email) DO NOTHING;

-- Show final summary
SELECT 'Final system summary:' as info;
SELECT 
  'Treatments' as item_type,
  COUNT(*) as count
FROM treatments 
WHERE is_active = true
UNION ALL
SELECT 
  'Add-ons' as item_type,
  COUNT(*) as count
FROM treatment_addons 
WHERE is_active = true
UNION ALL
SELECT 
  'Treatment Categories' as item_type,
  COUNT(*) as count
FROM treatment_categories 
WHERE is_active = true
UNION ALL
SELECT 
  'Active Associations' as item_type,
  COUNT(*) as count
FROM treatment_addon_associations 
WHERE is_active = true
UNION ALL
SELECT 
  'Clients' as item_type,
  COUNT(*) as count
FROM clients 
WHERE is_active = true;
