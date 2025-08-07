-- First, let's clear existing data to avoid conflicts
DELETE FROM treatment_addon_associations WHERE id IS NOT NULL;
DELETE FROM location_treatments WHERE id IS NOT NULL;
DELETE FROM treatments WHERE id IS NOT NULL;
DELETE FROM treatment_addons WHERE id IS NOT NULL;
DELETE FROM treatment_categories WHERE id IS NOT NULL;

-- Insert treatment categories
INSERT INTO treatment_categories (id, name, description, display_order, is_active, created_at, updated_at) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Facial Treatments', 'Rejuvenating facial treatments for all skin types', 1, true, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440002', 'Body Treatments', 'Relaxing and therapeutic body treatments', 2, true, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440003', 'Massage Therapy', 'Professional massage services for relaxation and wellness', 3, true, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440004', 'Wellness Services', 'Holistic wellness and therapeutic services', 4, true, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440005', 'Beauty Services', 'Professional beauty and grooming services', 5, true, NOW(), NOW());

-- Insert treatment addons with correct column name (base_price)
INSERT INTO treatment_addons (id, name, description, base_price, duration, is_active, consent_required, consent_text, created_at, updated_at) VALUES
('660e8400-e29b-41d4-a716-446655440001', 'Aromatherapy Enhancement', 'Add essential oils for enhanced relaxation and therapeutic benefits', 25.00, 0, true, false, null, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440002', 'Hot Stone Addition', 'Heated basalt stones for deeper muscle relaxation and improved circulation', 35.00, 15, true, true, 'Hot stones may cause burns if too hot. Please inform your therapist immediately if you experience any discomfort.', NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440003', 'Scalp Massage', 'Relaxing scalp and head massage to promote circulation and relaxation', 20.00, 10, true, false, null, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440004', 'Eye Treatment', 'Specialized under-eye care with cooling masks and targeted serums', 30.00, 15, true, false, null, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440005', 'Paraffin Hand Treatment', 'Moisturizing paraffin wax treatment for hands to soften skin', 15.00, 10, true, false, null, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440006', 'Foot Scrub', 'Exfoliating foot treatment to remove dead skin and soften feet', 25.00, 15, true, false, null, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440007', 'CBD Enhancement', 'CBD-infused oils for enhanced pain relief and relaxation', 40.00, 0, true, true, 'CBD products may interact with certain medications. Please consult with your healthcare provider.', NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440008', 'Collagen Mask', 'Anti-aging collagen-infused mask to boost skin hydration and elasticity', 35.00, 20, true, false, null, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440009', 'Lymphatic Drainage', 'Specialized lymphatic massage technique to reduce swelling and improve circulation', 45.00, 20, true, false, null, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440010', 'Cupping Therapy', 'Traditional cupping technique to improve circulation and release muscle tension', 30.00, 15, true, true, 'Cupping may leave temporary circular marks on the skin that typically fade within a few days.', NOW(), NOW());

-- Insert treatments with correct column names
INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, is_active, consent_required, consent_text, created_at, updated_at) VALUES
-- Facial Treatments
('770e8400-e29b-41d4-a716-446655440001', 'Classic European Facial', 'Deep cleansing facial with steam, extraction, exfoliation, and moisturizing mask for all skin types', 85.00, 60, '550e8400-e29b-41d4-a716-446655440001', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440002', 'Anti-Aging Facial', 'Advanced facial treatment using peptides, antioxidants, and LED light therapy to reduce fine lines and improve skin elasticity', 120.00, 75, '550e8400-e29b-41d4-a716-446655440001', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440003', 'Hydrating Facial', 'Intensive moisture treatment using hyaluronic acid and nourishing serums perfect for dry or dehydrated skin', 95.00, 60, '550e8400-e29b-41d4-a716-446655440001', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440004', 'Acne Treatment Facial', 'Specialized treatment for acne-prone skin using salicylic acid and antibacterial ingredients to clear breakouts', 100.00, 75, '550e8400-e29b-41d4-a716-446655440001', true, true, 'This treatment may cause temporary redness or peeling. Please inform us of any skin sensitivities.', NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440005', 'Brightening Facial', 'Vitamin C treatment with brightening serums to reduce dark spots and create radiant, glowing skin', 110.00, 60, '550e8400-e29b-41d4-a716-446655440001', true, false, null, NOW(), NOW()),

-- Body Treatments
('770e8400-e29b-41d4-a716-446655440006', 'Full Body Exfoliation', 'Complete body scrub using natural exfoliants followed by moisturizing treatment for smooth, soft skin', 90.00, 60, '550e8400-e29b-41d4-a716-446655440002', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440007', 'Body Wrap Treatment', 'Detoxifying and slimming body wrap using mineral-rich mud or seaweed to purify and tone skin', 130.00, 90, '550e8400-e29b-41d4-a716-446655440002', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440008', 'Cellulite Treatment', 'Targeted treatment combining massage techniques and specialized products to reduce the appearance of cellulite', 140.00, 75, '550e8400-e29b-41d4-a716-446655440002', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440009', 'Back Treatment', 'Deep cleansing and exfoliation treatment for back acne and congestion with purifying mask', 75.00, 45, '550e8400-e29b-41d4-a716-446655440002', true, false, null, NOW(), NOW()),

-- Massage Therapy
('770e8400-e29b-41d4-a716-446655440010', 'Swedish Massage', 'Classic relaxation massage using long, flowing strokes to reduce tension and promote overall well-being', 80.00, 60, '550e8400-e29b-41d4-a716-446655440003', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440011', 'Deep Tissue Massage', 'Therapeutic massage targeting deeper muscle layers to release chronic tension, knots, and muscle pain', 95.00, 60, '550e8400-e29b-41d4-a716-446655440003', true, true, 'Deep tissue massage may cause temporary soreness. Please communicate your comfort level during treatment.', NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440012', 'Hot Stone Massage', 'Relaxing massage using heated basalt stones to warm muscles and enhance the therapeutic benefits', 110.00, 75, '550e8400-e29b-41d4-a716-446655440003', true, true, 'Hot stones may cause burns if too hot. Please inform your therapist immediately if you experience discomfort.', NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440013', 'Prenatal Massage', 'Gentle massage specifically designed for expecting mothers to relieve pregnancy-related discomfort', 85.00, 60, '550e8400-e29b-41d4-a716-446655440003', true, true, 'Prenatal massage is only available after the first trimester. Please provide your due date.', NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440014', 'Couples Massage', 'Relaxing massage experience for two people in the same room with choice of massage styles', 160.00, 60, '550e8400-e29b-41d4-a716-446655440003', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440015', 'Sports Massage', 'Therapeutic massage designed for athletes to improve performance and aid in recovery', 100.00, 60, '550e8400-e29b-41d4-a716-446655440003', true, false, null, NOW(), NOW()),

-- Wellness Services
('770e8400-e29b-41d4-a716-446655440016', 'Reflexology', 'Therapeutic foot massage focusing on pressure points that correspond to different organs and systems', 70.00, 45, '550e8400-e29b-41d4-a716-446655440004', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440017', 'Reiki Healing', 'Energy healing session focusing on chakra balancing and spiritual wellness', 85.00, 60, '550e8400-e29b-41d4-a716-446655440004', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440018', 'Acupuncture', 'Traditional Chinese acupuncture treatment for pain relief and wellness', 120.00, 60, '550e8400-e29b-41d4-a716-446655440004', true, true, 'Please inform us of any medical conditions or medications before treatment.', NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440019', 'Meditation Session', 'Guided meditation and mindfulness session for stress relief and mental clarity', 50.00, 45, '550e8400-e29b-41d4-a716-446655440004', true, false, null, NOW(), NOW()),

-- Beauty Services
('770e8400-e29b-41d4-a716-446655440020', 'Manicure', 'Professional nail care including cuticle care, shaping, and polish application', 35.00, 45, '550e8400-e29b-41d4-a716-446655440005', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440021', 'Pedicure', 'Complete foot care including exfoliation, nail care, and polish application', 45.00, 60, '550e8400-e29b-41d4-a716-446655440005', true, false, null, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440022', 'Eyebrow Shaping', 'Professional eyebrow waxing and shaping to enhance your natural brow shape', 25.00, 30, '550e8400-e29b-41d4-a716-446655440005', true, false, null, NOW(), NOW());

-- Make treatments available at all locations (if locations exist)
INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes, created_at, updated_at)
SELECT 
    l.id as location_id,
    t.id as treatment_id,
    true as is_active,
    0 as price_adjustment,
    null as price,
    null as duration_minutes,
    NOW() as created_at,
    NOW() as updated_at
FROM locations l
CROSS JOIN treatments t
WHERE l.is_active = true AND t.is_active = true
ON CONFLICT (location_id, treatment_id) DO NOTHING;

-- Display results
SELECT 
    'Data population completed successfully' as result,
    (SELECT COUNT(*) FROM treatment_categories WHERE is_active = true) as categories_count,
    (SELECT COUNT(*) FROM treatment_addons WHERE is_active = true) as addons_count,
    (SELECT COUNT(*) FROM treatments WHERE is_active = true) as treatments_count,
    (SELECT COUNT(*) FROM location_treatments) as location_treatments_count;
