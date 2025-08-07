-- This script creates associations between treatments and addons
-- Run this AFTER creating the treatment_addon_associations table and populating treatments/addons

-- Clear existing associations to start fresh
DELETE FROM treatment_addon_associations WHERE id IS NOT NULL;

-- Create treatment-addon associations based on the actual treatment and addon IDs
-- We'll use realistic associations based on spa treatment compatibility

-- Facial Treatment Associations
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_recommended, created_at) VALUES
-- Classic European Facial
('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440003', false, NOW()), -- Scalp Massage (optional)
('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440004', true, NOW()),  -- Eye Treatment (recommended)
('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440005', false, NOW()), -- Paraffin Hand Treatment (optional)

-- Anti-Aging Facial
('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440004', true, NOW()),  -- Eye Treatment (recommended)
('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440008', true, NOW()),  -- Collagen Mask (recommended)
('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440009', false, NOW()), -- Lymphatic Drainage (optional)
('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440003', false, NOW()), -- Scalp Massage (optional)

-- Hydrating Facial
('770e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440001', false, NOW()), -- Aromatherapy (optional)
('770e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440004', true, NOW()),  -- Eye Treatment (recommended)
('770e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440005', true, NOW()),  -- Paraffin Hand Treatment (recommended)
('770e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440008', false, NOW()), -- Collagen Mask (optional)

-- Acne Treatment Facial
('770e8400-e29b-41d4-a716-446655440004', '660e8400-e29b-41d4-a716-446655440009', true, NOW()),  -- Lymphatic Drainage (recommended)
('770e8400-e29b-41d4-a716-446655440004', '660e8400-e29b-41d4-a716-446655440003', false, NOW()), -- Scalp Massage (optional)

-- Brightening Facial
('770e8400-e29b-41d4-a716-446655440005', '660e8400-e29b-41d4-a716-446655440004', true, NOW()),  -- Eye Treatment (recommended)
('770e8400-e29b-41d4-a716-446655440005', '660e8400-e29b-41d4-a716-446655440008', false, NOW()), -- Collagen Mask (optional)
('770e8400-e29b-41d4-a716-446655440005', '660e8400-e29b-41d4-a716-446655440001', false, NOW()), -- Aromatherapy (optional)

-- Body Treatment Associations
-- Full Body Exfoliation
('770e8400-e29b-41d4-a716-446655440006', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440006', '660e8400-e29b-41d4-a716-446655440006', true, NOW()),  -- Foot Scrub (recommended)
('770e8400-e29b-41d4-a716-446655440006', '660e8400-e29b-41d4-a716-446655440005', false, NOW()), -- Paraffin Hand Treatment (optional)

-- Body Wrap Treatment
('770e8400-e29b-41d4-a716-446655440007', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440007', '660e8400-e29b-41d4-a716-446655440009', true, NOW()),  -- Lymphatic Drainage (recommended)
('770e8400-e29b-41d4-a716-446655440007', '660e8400-e29b-41d4-a716-446655440007', false, NOW()), -- CBD Enhancement (optional)

-- Cellulite Treatment
('770e8400-e29b-41d4-a716-446655440008', '660e8400-e29b-41d4-a716-446655440009', true, NOW()),  -- Lymphatic Drainage (recommended)
('770e8400-e29b-41d4-a716-446655440008', '660e8400-e29b-41d4-a716-446655440010', true, NOW()), -- Cupping Therapy (recommended)
('770e8400-e29b-41d4-a716-446655440008', '660e8400-e29b-41d4-a716-446655440007', false, NOW()), -- CBD Enhancement (optional)

-- Back Treatment
('770e8400-e29b-41d4-a716-446655440009', '660e8400-e29b-41d4-a716-446655440001', false, NOW()), -- Aromatherapy (optional)
('770e8400-e29b-41d4-a716-446655440009', '660e8400-e29b-41d4-a716-446655440002', true, NOW()),  -- Hot Stone Addition (recommended)

-- Massage Therapy Associations
-- Swedish Massage
('770e8400-e29b-41d4-a716-446655440010', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440010', '660e8400-e29b-41d4-a716-446655440003', true, NOW()),  -- Scalp Massage (recommended)
('770e8400-e29b-41d4-a716-446655440010', '660e8400-e29b-41d4-a716-446655440002', false, NOW()), -- Hot Stone Addition (optional)
('770e8400-e29b-41d4-a716-446655440010', '660e8400-e29b-41d4-a716-446655440006', false, NOW()), -- Foot Scrub (optional)

-- Deep Tissue Massage
('770e8400-e29b-41d4-a716-446655440011', '660e8400-e29b-41d4-a716-446655440007', true, NOW()),  -- CBD Enhancement (recommended)
('770e8400-e29b-41d4-a716-446655440011', '660e8400-e29b-41d4-a716-446655440002', true, NOW()),  -- Hot Stone Addition (recommended)
('770e8400-e29b-41d4-a716-446655440011', '660e8400-e29b-41d4-a716-446655440010', false, NOW()), -- Cupping Therapy (optional)
('770e8400-e29b-41d4-a716-446655440011', '660e8400-e29b-41d4-a716-446655440001', false, NOW()), -- Aromatherapy (optional)

-- Hot Stone Massage
('770e8400-e29b-41d4-a716-446655440012', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440012', '660e8400-e29b-41d4-a716-446655440003', false, NOW()), -- Scalp Massage (optional)
('770e8400-e29b-41d4-a716-446655440012', '660e8400-e29b-41d4-a716-446655440007', false, NOW()), -- CBD Enhancement (optional)

-- Prenatal Massage
('770e8400-e29b-41d4-a716-446655440013', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440013', '660e8400-e29b-41d4-a716-446655440003', true, NOW()),  -- Scalp Massage (recommended)
('770e8400-e29b-41d4-a716-446655440013', '660e8400-e29b-41d4-a716-446655440006', false, NOW()), -- Foot Scrub (optional)

-- Couples Massage
('770e8400-e29b-41d4-a716-446655440014', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440014', '660e8400-e29b-41d4-a716-446655440002', false, NOW()), -- Hot Stone Addition (optional)
('770e8400-e29b-41d4-a716-446655440014', '660e8400-e29b-41d4-a716-446655440003', false, NOW()), -- Scalp Massage (optional)

-- Sports Massage
('770e8400-e29b-41d4-a716-446655440015', '660e8400-e29b-41d4-a716-446655440007', true, NOW()),  -- CBD Enhancement (recommended)
('770e8400-e29b-41d4-a716-446655440015', '660e8400-e29b-41d4-a716-446655440010', true, NOW()), -- Cupping Therapy (recommended)
('770e8400-e29b-41d4-a716-446655440015', '660e8400-e29b-41d4-a716-446655440002', false, NOW()), -- Hot Stone Addition (optional)

-- Wellness Services Associations
-- Reflexology
('770e8400-e29b-41d4-a716-446655440016', '660e8400-e29b-41d4-a716-446655440001', false, NOW()), -- Aromatherapy (optional)
('770e8400-e29b-41d4-a716-446655440016', '660e8400-e29b-41d4-a716-446655440006', true, NOW()),  -- Foot Scrub (recommended)
('770e8400-e29b-41d4-a716-446655440016', '660e8400-e29b-41d4-a716-446655440005', true, NOW()),  -- Paraffin Hand Treatment (recommended)

-- Reiki Healing
('770e8400-e29b-41d4-a716-446655440017', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)
('770e8400-e29b-41d4-a716-446655440017', '660e8400-e29b-41d4-a716-446655440007', false, NOW()), -- CBD Enhancement (optional)

-- Acupuncture
('770e8400-e29b-41d4-a716-446655440018', '660e8400-e29b-41d4-a716-446655440007', true, NOW()),  -- CBD Enhancement (recommended)
('770e8400-e29b-41d4-a716-446655440018', '660e8400-e29b-41d4-a716-446655440010', false, NOW()), -- Cupping Therapy (optional)

-- Meditation Session
('770e8400-e29b-41d4-a716-446655440019', '660e8400-e29b-41d4-a716-446655440001', true, NOW()),  -- Aromatherapy (recommended)

-- Beauty Services Associations
-- Manicure
('770e8400-e29b-41d4-a716-446655440020', '660e8400-e29b-41d4-a716-446655440005', true, NOW()),  -- Paraffin Hand Treatment (recommended)

-- Pedicure
('770e8400-e29b-41d4-a716-446655440021', '660e8400-e29b-41d4-a716-446655440006', true, NOW()),  -- Foot Scrub (recommended)
('770e8400-e29b-41d4-a716-446655440021', '660e8400-e29b-41d4-a716-446655440005', false, NOW()); -- Paraffin Hand Treatment (optional)

-- Display results
SELECT 
    'Treatment-addon associations created successfully' as result,
    COUNT(*) as total_associations,
    COUNT(CASE WHEN is_recommended = true THEN 1 END) as recommended_associations,
    COUNT(CASE WHEN is_recommended = false THEN 1 END) as optional_associations
FROM treatment_addon_associations;

-- Show sample associations with treatment and addon names
SELECT 
    t.name as treatment_name,
    ta.name as addon_name,
    CASE WHEN taa.is_recommended THEN 'Recommended' ELSE 'Optional' END as recommendation,
    '$' || ta.base_price::text as addon_price,
    CASE WHEN ta.duration > 0 THEN ta.duration::text || ' min' ELSE 'No time added' END as duration
FROM treatment_addon_associations taa
JOIN treatments t ON taa.treatment_id = t.id
JOIN treatment_addons ta ON taa.addon_id = ta.id
ORDER BY t.name, taa.is_recommended DESC, ta.name
LIMIT 20;

-- Show summary by treatment category
SELECT 
    tc.name as category_name,
    COUNT(DISTINCT t.id) as treatments_with_addons,
    COUNT(taa.id) as total_addon_associations,
    COUNT(CASE WHEN taa.is_recommended THEN 1 END) as recommended_addons,
    ROUND(AVG(ta.base_price), 2) as avg_addon_price
FROM treatment_categories tc
JOIN treatments t ON tc.id = t.treatment_categories
LEFT JOIN treatment_addon_associations taa ON t.id = taa.treatment_id
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
WHERE tc.is_active = true AND t.is_active = true
GROUP BY tc.id, tc.name, tc.display_order
ORDER BY tc.display_order;
