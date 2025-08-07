-- Create treatment categories with proper UUIDs
INSERT INTO treatment_categories (id, name, description, color, icon, is_active, created_at, updated_at)
VALUES 
  ('550e8400-e29b-41d4-a716-446655440001', 'Facial Treatments', 'Professional facial treatments for skin health and rejuvenation', '#3B82F6', 'Sparkles', true, NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440002', 'Body Treatments', 'Full body wellness and therapeutic treatments', '#10B981', 'User', true, NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440003', 'Massage Therapy', 'Therapeutic massage services for relaxation and healing', '#8B5CF6', 'Hand', true, NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440004', 'Wellness Packages', 'Combined treatment packages for comprehensive wellness', '#F59E0B', 'Package', true, NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440005', 'Skincare', 'Advanced skincare treatments and procedures', '#EF4444', 'Heart', true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  color = EXCLUDED.color,
  updated_at = NOW();

-- Insert realistic spa treatments with proper UUIDs
INSERT INTO treatments (id, name, description, duration, base_price, treatment_categories, is_active, consent_required, consent_text, created_at, updated_at)
VALUES 
  -- Facial Treatments
  ('650e8400-e29b-41d4-a716-446655440001', 'Deep Cleansing Facial', 'A comprehensive facial treatment that deeply cleanses pores, removes impurities, and leaves skin refreshed and glowing. Includes steam, extraction, and moisturizing mask.', 60, 120.00, '550e8400-e29b-41d4-a716-446655440001', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440002', 'Anti-Aging Facial', 'Advanced anti-aging treatment using peptides and antioxidants to reduce fine lines and improve skin elasticity. Includes LED light therapy.', 75, 180.00, '550e8400-e29b-41d4-a716-446655440001', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440003', 'Hydrating Facial', 'Intensive hydration treatment perfect for dry or dehydrated skin. Uses hyaluronic acid and nourishing serums to restore moisture balance.', 60, 140.00, '550e8400-e29b-41d4-a716-446655440001', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440004', 'Acne Treatment Facial', 'Specialized treatment for acne-prone skin using salicylic acid and antibacterial ingredients to clear breakouts and prevent future blemishes.', 60, 130.00, '550e8400-e29b-41d4-a716-446655440001', true, true, 'This treatment may cause temporary redness or peeling. Please inform us of any skin sensitivities or allergies.', NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440005', 'Microdermabrasion Facial', 'Professional exfoliation treatment that removes dead skin cells and stimulates cell renewal for smoother, brighter skin.', 45, 160.00, '550e8400-e29b-41d4-a716-446655440005', true, true, 'Microdermabrasion may cause temporary redness. Avoid sun exposure for 24 hours after treatment.', NOW(), NOW()),

  -- Massage Therapy
  ('650e8400-e29b-41d4-a716-446655440006', 'Swedish Massage', 'Classic relaxation massage using long, flowing strokes to reduce tension and promote overall well-being. Perfect for stress relief.', 60, 110.00, '550e8400-e29b-41d4-a716-446655440003', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440007', 'Deep Tissue Massage', 'Therapeutic massage targeting deeper muscle layers to release chronic tension and knots. Ideal for athletes and those with muscle pain.', 60, 130.00, '550e8400-e29b-41d4-a716-446655440003', true, true, 'Deep tissue massage may cause temporary soreness. Please communicate your comfort level during treatment.', NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440008', 'Hot Stone Massage', 'Relaxing massage using heated basalt stones to warm muscles and enhance the therapeutic benefits of massage therapy.', 90, 180.00, '550e8400-e29b-41d4-a716-446655440003', true, true, 'Hot stones may cause burns if too hot. Please inform your therapist immediately if you experience any discomfort or excessive heat.', NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440009', 'Prenatal Massage', 'Gentle massage specifically designed for expecting mothers to relieve pregnancy-related discomfort and promote relaxation.', 60, 120.00, '550e8400-e29b-41d4-a716-446655440003', true, true, 'Prenatal massage is only available after the first trimester. Please provide your due date and any pregnancy complications.', NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440010', 'Couples Massage', 'Relaxing massage experience for two people in the same room. Choose from Swedish, deep tissue, or aromatherapy options.', 60, 220.00, '550e8400-e29b-41d4-a716-446655440003', true, false, null, NOW(), NOW()),

  -- Body Treatments
  ('650e8400-e29b-41d4-a716-446655440011', 'Full Body Exfoliation', 'Invigorating body scrub using natural exfoliants to remove dead skin cells and reveal smooth, soft skin. Includes moisturizing treatment.', 45, 100.00, '550e8400-e29b-41d4-a716-446655440002', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440012', 'Body Wrap Detox', 'Purifying body wrap using mineral-rich mud or seaweed to detoxify skin and reduce the appearance of cellulite.', 60, 150.00, '550e8400-e29b-41d4-a716-446655440002', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440013', 'Aromatherapy Body Treatment', 'Relaxing full-body treatment combining massage with essential oils chosen for their therapeutic properties and personal preferences.', 75, 160.00, '550e8400-e29b-41d4-a716-446655440002', true, true, 'Please inform us of any essential oil allergies or sensitivities before treatment.', NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440014', 'Salt Glow Treatment', 'Energizing treatment using mineral-rich sea salt to exfoliate and remineralize the skin, followed by a hydrating body butter application.', 50, 120.00, '550e8400-e29b-41d4-a716-446655440002', true, false, null, NOW(), NOW()),

  -- Wellness Packages
  ('650e8400-e29b-41d4-a716-446655440015', 'Spa Day Package', 'Complete wellness experience including 60-minute massage, facial treatment, and access to spa facilities. Perfect for a full day of relaxation.', 180, 350.00, '550e8400-e29b-41d4-a716-446655440004', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440016', 'Couples Retreat Package', 'Romantic spa experience for two including side-by-side massages, champagne, and private relaxation area.', 120, 450.00, '550e8400-e29b-41d4-a716-446655440004', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440017', 'Bridal Package', 'Pre-wedding beauty package including facial, manicure, pedicure, and styling consultation to ensure you look perfect on your special day.', 240, 400.00, '550e8400-e29b-41d4-a716-446655440004', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440018', 'Executive Stress Relief', 'Targeted package for busy professionals including express facial, neck and shoulder massage, and stress-relief aromatherapy.', 90, 200.00, '550e8400-e29b-41d4-a716-446655440004', true, false, null, NOW(), NOW()),

  -- Advanced Skincare
  ('650e8400-e29b-41d4-a716-446655440019', 'Chemical Peel', 'Professional chemical exfoliation to improve skin texture, reduce fine lines, and address hyperpigmentation. Available in light, medium, and deep options.', 45, 200.00, '550e8400-e29b-41d4-a716-446655440005', true, true, 'Chemical peels may cause peeling, redness, and increased sun sensitivity. Detailed aftercare instructions will be provided.', NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440020', 'LED Light Therapy', 'Non-invasive treatment using specific wavelengths of light to stimulate collagen production and reduce acne bacteria.', 30, 80.00, '550e8400-e29b-41d4-a716-446655440005', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440021', 'Oxygen Facial', 'Rejuvenating treatment that infuses oxygen and vitamins into the skin to promote healing and create an immediate glow.', 60, 170.00, '550e8400-e29b-41d4-a716-446655440005', true, false, null, NOW(), NOW()),
  ('650e8400-e29b-41d4-a716-446655440022', 'Dermaplaning', 'Professional exfoliation technique that removes dead skin cells and fine facial hair for smoother, brighter skin.', 45, 150.00, '550e8400-e29b-41d4-a716-446655440005', true, true, 'Dermaplaning may cause temporary redness. Avoid sun exposure and use SPF 30+ for one week after treatment.', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  duration = EXCLUDED.duration,
  base_price = EXCLUDED.base_price,
  treatment_categories = EXCLUDED.treatment_categories,
  is_active = EXCLUDED.is_active,
  consent_required = EXCLUDED.consent_required,
  consent_text = EXCLUDED.consent_text,
  updated_at = NOW();

-- Insert treatment addons with proper UUIDs
INSERT INTO treatment_addons (id, name, description, base_price, duration, is_active, consent_required, consent_text, created_at, updated_at)
VALUES 
  ('750e8400-e29b-41d4-a716-446655440001', 'Aromatherapy Enhancement', 'Add essential oils and aromatherapy to any treatment for enhanced relaxation and therapeutic benefits. Choose from lavender, eucalyptus, or citrus blends.', 25.00, 0, true, false, null, NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440002', 'Hot Stone Addition', 'Incorporate heated basalt stones into massage treatments for deeper muscle relaxation and improved circulation.', 35.00, 15, true, true, 'Hot stones may cause burns if too hot. Please inform your therapist immediately if you experience any discomfort or excessive heat.', NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440003', 'CBD Oil Treatment', 'Premium CBD-infused oils for enhanced therapeutic benefits, pain relief, and additional relaxation during massage treatments.', 45.00, 0, true, true, 'CBD products may interact with certain medications. Please consult with your healthcare provider if you have any concerns about CBD use.', NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440004', 'Scalp Massage Add-on', 'Relaxing scalp massage to complement facial treatments and promote circulation. Includes nourishing hair oil treatment.', 20.00, 10, true, false, null, NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440005', 'Paraffin Hand Treatment', 'Moisturizing paraffin wax treatment for hands to soften skin and soothe joint pain. Perfect addition to any spa service.', 30.00, 20, true, false, null, NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440006', 'Eye Treatment Enhancement', 'Specialized eye treatment with cooling masks and targeted serums to reduce puffiness and fine lines around the delicate eye area.', 40.00, 15, true, false, null, NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440007', 'Foot Reflexology', 'Therapeutic foot massage focusing on pressure points that correspond to different organs and systems in the body.', 35.00, 20, true, false, null, NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440008', 'Collagen Mask Upgrade', 'Premium collagen-infused mask to boost skin hydration and elasticity. Available for facial treatments.', 50.00, 10, true, false, null, NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440009', 'Cupping Therapy', 'Traditional cupping technique to improve circulation and release muscle tension. Can be added to massage treatments.', 40.00, 15, true, true, 'Cupping may leave temporary circular marks on the skin that typically fade within a few days.', NOW(), NOW()),
  ('750e8400-e29b-41d4-a716-446655440010', 'Himalayan Salt Scrub', 'Luxurious body scrub using pink Himalayan salt to exfoliate and mineralize the skin during body treatments.', 30.00, 10, true, false, null, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  base_price = EXCLUDED.base_price,
  duration = EXCLUDED.duration,
  is_active = EXCLUDED.is_active,
  consent_required = EXCLUDED.consent_required,
  consent_text = EXCLUDED.consent_text,
  updated_at = NOW();

-- Create treatment-addon associations (which addons can be used with which treatments)
INSERT INTO treatment_addon_associations (treatment_id, addon_id, created_at)
VALUES 
  -- Aromatherapy can be added to most treatments
  ('650e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440001', NOW()), -- Swedish Massage + Aromatherapy
  ('650e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440001', NOW()), -- Deep Tissue + Aromatherapy
  ('650e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440001', NOW()), -- Hot Stone + Aromatherapy
  ('650e8400-e29b-41d4-a716-446655440009', '750e8400-e29b-41d4-a716-446655440001', NOW()), -- Prenatal + Aromatherapy
  ('650e8400-e29b-41d4-a716-446655440010', '750e8400-e29b-41d4-a716-446655440001', NOW()), -- Couples + Aromatherapy
  ('650e8400-e29b-41d4-a716-446655440013', '750e8400-e29b-41d4-a716-446655440001', NOW()), -- Aromatherapy Body + Aromatherapy

  -- Hot stones work well with massage treatments
  ('650e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440002', NOW()), -- Swedish + Hot Stones
  ('650e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440002', NOW()), -- Deep Tissue + Hot Stones
  ('650e8400-e29b-41d4-a716-446655440010', '750e8400-e29b-41d4-a716-446655440002', NOW()), -- Couples + Hot Stones

  -- CBD oil for therapeutic massages
  ('650e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440003', NOW()), -- Deep Tissue + CBD
  ('650e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440003', NOW()), -- Hot Stone + CBD
  ('650e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440003', NOW()), -- Swedish + CBD

  -- Scalp massage with facial treatments
  ('650e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440004', NOW()), -- Deep Cleansing + Scalp
  ('650e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440004', NOW()), -- Anti-Aging + Scalp
  ('650e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440004', NOW()), -- Hydrating + Scalp

  -- Eye treatments with facials
  ('650e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440006', NOW()), -- Deep Cleansing + Eye
  ('650e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440006', NOW()), -- Anti-Aging + Eye
  ('650e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440006', NOW()), -- Hydrating + Eye
  ('650e8400-e29b-41d4-a716-446655440021', '750e8400-e29b-41d4-a716-446655440006', NOW()), -- Oxygen + Eye

  -- Collagen masks with skincare treatments
  ('650e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440008', NOW()), -- Anti-Aging + Collagen
  ('650e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440008', NOW()), -- Hydrating + Collagen
  ('650e8400-e29b-41d4-a716-446655440021', '750e8400-e29b-41d4-a716-446655440008', NOW()), -- Oxygen + Collagen

  -- Reflexology with massage treatments
  ('650e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440007', NOW()), -- Swedish + Reflexology
  ('650e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440007', NOW()), -- Deep Tissue + Reflexology
  ('650e8400-e29b-41d4-a716-446655440009', '750e8400-e29b-41d4-a716-446655440007', NOW()), -- Prenatal + Reflexology

  -- Cupping with therapeutic treatments
  ('650e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440009', NOW()), -- Deep Tissue + Cupping
  ('650e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440009', NOW()), -- Hot Stone + Cupping

  -- Salt scrub with body treatments
  ('650e8400-e29b-41d4-a716-446655440011', '750e8400-e29b-41d4-a716-446655440010', NOW()), -- Body Exfoliation + Salt Scrub
  ('650e8400-e29b-41d4-a716-446655440012', '750e8400-e29b-41d4-a716-446655440010', NOW()), -- Body Wrap + Salt Scrub
  ('650e8400-e29b-41d4-a716-446655440014', '750e8400-e29b-41d4-a716-446655440010', NOW())  -- Salt Glow + Salt Scrub
ON CONFLICT (treatment_id, addon_id) DO NOTHING;

-- Create location-specific treatment settings only if locations exist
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
WHERE l.is_active = true
  AND t.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM location_treatments lt 
    WHERE lt.location_id = l.id AND lt.treatment_id = t.id
  )
LIMIT 50; -- Limit to prevent too many combinations

-- Display results
SELECT 
  'Treatment Categories: ' || COUNT(*) as result
FROM treatment_categories 
WHERE is_active = true
UNION ALL
SELECT 
  'Treatments: ' || COUNT(*) as result
FROM treatments 
WHERE is_active = true
UNION ALL
SELECT 
  'Treatment Addons: ' || COUNT(*) as result
FROM treatment_addons 
WHERE is_active = true
UNION ALL
SELECT 
  'Treatment-Addon Associations: ' || COUNT(*) as result
FROM treatment_addon_associations
UNION ALL
SELECT 
  'Location-Treatment Settings: ' || COUNT(*) as result
FROM location_treatments;
