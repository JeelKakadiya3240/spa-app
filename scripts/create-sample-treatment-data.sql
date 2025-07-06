-- Insert sample treatment categories
INSERT INTO treatment_categories (name, description, color, icon, display_order, is_active, created_at, updated_at)
VALUES 
  ('Facial Treatments', 'Professional facial treatments for skin health and beauty', '#FF6B6B', '✨', 1, true, NOW(), NOW()),
  ('Body Treatments', 'Full body treatments and massage therapy', '#4ECDC4', '💆', 2, true, NOW(), NOW()),
  ('Laser Treatments', 'Advanced laser therapy and light treatments', '#45B7D1', '⚡', 3, true, NOW(), NOW()),
  ('Injectable Treatments', 'Botox, fillers, and other injectable services', '#96CEB4', '💉', 4, true, NOW(), NOW()),
  ('Chemical Peels', 'Professional chemical peels and skin resurfacing', '#FFEAA7', '🧴', 5, true, NOW(), NOW()),
  ('Wellness', 'Holistic wellness and health treatments', '#DDA0DD', '🌿', 6, true, NOW(), NOW())
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  color = EXCLUDED.color,
  icon = EXCLUDED.icon,
  display_order = EXCLUDED.display_order,
  updated_at = NOW();

-- Get category IDs for reference
DO $$
DECLARE
    facial_cat_id UUID;
    body_cat_id UUID;
    laser_cat_id UUID;
    injectable_cat_id UUID;
    peel_cat_id UUID;
    wellness_cat_id UUID;
    location_id UUID;
BEGIN
    -- Get category IDs
    SELECT id INTO facial_cat_id FROM treatment_categories WHERE name = 'Facial Treatments';
    SELECT id INTO body_cat_id FROM treatment_categories WHERE name = 'Body Treatments';
    SELECT id INTO laser_cat_id FROM treatment_categories WHERE name = 'Laser Treatments';
    SELECT id INTO injectable_cat_id FROM treatment_categories WHERE name = 'Injectable Treatments';
    SELECT id INTO peel_cat_id FROM treatment_categories WHERE name = 'Chemical Peels';
    SELECT id INTO wellness_cat_id FROM treatment_categories WHERE name = 'Wellness';
    
    -- Get first location ID (if any)
    SELECT id INTO location_id FROM locations WHERE is_active = true LIMIT 1;

    -- Insert sample treatments
    INSERT INTO treatments (name, description, duration, price, treatment_categories, location_id, is_active, created_at, updated_at)
    VALUES 
      -- Facial Treatments
      ('Classic European Facial', 'A relaxing and rejuvenating facial treatment with deep cleansing and moisturizing', 60, 85.00, facial_cat_id, NULL, true, NOW(), NOW()),
      ('Anti-Aging Facial', 'Advanced anti-aging treatment with peptides and antioxidants', 75, 120.00, facial_cat_id, NULL, true, NOW(), NOW()),
      ('Acne Treatment Facial', 'Specialized facial for acne-prone skin with extractions and healing masks', 90, 95.00, facial_cat_id, NULL, true, NOW(), NOW()),
      ('Hydrating Facial', 'Deep hydration treatment for dry and dehydrated skin', 60, 90.00, facial_cat_id, NULL, true, NOW(), NOW()),
      
      -- Body Treatments
      ('Swedish Massage', 'Classic full-body relaxation massage', 60, 100.00, body_cat_id, NULL, true, NOW(), NOW()),
      ('Deep Tissue Massage', 'Therapeutic massage targeting muscle tension and knots', 90, 140.00, body_cat_id, NULL, true, NOW(), NOW()),
      ('Hot Stone Massage', 'Relaxing massage with heated volcanic stones', 75, 125.00, body_cat_id, NULL, true, NOW(), NOW()),
      ('Body Wrap Treatment', 'Detoxifying and moisturizing full-body wrap', 90, 110.00, body_cat_id, NULL, true, NOW(), NOW()),
      
      -- Laser Treatments
      ('Laser Hair Removal', 'Permanent hair reduction using advanced laser technology', 30, 150.00, laser_cat_id, NULL, true, NOW(), NOW()),
      ('IPL Photofacial', 'Intense pulsed light treatment for sun damage and pigmentation', 45, 180.00, laser_cat_id, NULL, true, NOW(), NOW()),
      ('Laser Skin Resurfacing', 'Fractional laser treatment for skin texture and tone improvement', 60, 250.00, laser_cat_id, NULL, true, NOW(), NOW()),
      
      -- Injectable Treatments
      ('Botox Treatment', 'Wrinkle reduction with botulinum toxin injections', 30, 300.00, injectable_cat_id, NULL, true, NOW(), NOW()),
      ('Dermal Fillers', 'Volume restoration and wrinkle filling with hyaluronic acid', 45, 450.00, injectable_cat_id, NULL, true, NOW(), NOW()),
      ('Lip Enhancement', 'Lip volume and shape enhancement with dermal fillers', 30, 350.00, injectable_cat_id, NULL, true, NOW(), NOW()),
      
      -- Chemical Peels
      ('Light Chemical Peel', 'Gentle exfoliation for improved skin texture and tone', 30, 75.00, peel_cat_id, NULL, true, NOW(), NOW()),
      ('Medium Chemical Peel', 'Deeper exfoliation for sun damage and fine lines', 45, 125.00, peel_cat_id, NULL, true, NOW(), NOW()),
      ('Deep Chemical Peel', 'Intensive treatment for severe skin damage and wrinkles', 60, 200.00, peel_cat_id, NULL, true, NOW(), NOW()),
      
      -- Wellness
      ('Aromatherapy Session', 'Relaxing treatment with essential oils and massage', 60, 85.00, wellness_cat_id, NULL, true, NOW(), NOW()),
      ('Reflexology Treatment', 'Therapeutic foot massage targeting pressure points', 45, 70.00, wellness_cat_id, NULL, true, NOW(), NOW()),
      ('Meditation Session', 'Guided meditation and relaxation therapy', 30, 50.00, wellness_cat_id, NULL, true, NOW(), NOW())
    ON CONFLICT (name) DO NOTHING;

    -- Insert sample add-ons
    INSERT INTO treatment_addons (name, description, duration, price, treatment_categories, location_id, is_active, created_at, updated_at)
    VALUES 
      -- Facial Add-ons
      ('Eye Treatment Add-on', 'Specialized under-eye treatment with peptide mask', 15, 25.00, facial_cat_id, NULL, true, NOW(), NOW()),
      ('Lip Treatment Add-on', 'Hydrating and plumping lip treatment', 10, 20.00, facial_cat_id, NULL, true, NOW(), NOW()),
      ('LED Light Therapy', 'Red and blue light therapy for skin healing', 20, 35.00, facial_cat_id, NULL, true, NOW(), NOW()),
      
      -- Body Add-ons
      ('Aromatherapy Enhancement', 'Essential oil enhancement for any massage', 0, 15.00, body_cat_id, NULL, true, NOW(), NOW()),
      ('Hot Towel Treatment', 'Warm towel application for enhanced relaxation', 10, 20.00, body_cat_id, NULL, true, NOW(), NOW()),
      ('Scalp Massage Add-on', 'Relaxing scalp and head massage', 15, 25.00, body_cat_id, NULL, true, NOW(), NOW()),
      
      -- Laser Add-ons
      ('Cooling Gel Treatment', 'Soothing post-laser cooling treatment', 10, 30.00, laser_cat_id, NULL, true, NOW(), NOW()),
      ('Numbing Cream Application', 'Topical anesthetic for comfort during treatment', 15, 25.00, laser_cat_id, NULL, true, NOW(), NOW()),
      
      -- Injectable Add-ons
      ('Consultation Fee', 'Professional consultation and treatment planning', 30, 50.00, injectable_cat_id, NULL, true, NOW(), NOW()),
      ('Touch-up Session', 'Minor adjustments within 2 weeks of treatment', 15, 75.00, injectable_cat_id, NULL, true, NOW(), NOW()),
      
      -- Peel Add-ons
      ('Post-Peel Mask', 'Soothing and healing mask after chemical peel', 15, 30.00, peel_cat_id, NULL, true, NOW(), NOW()),
      ('Take-Home Care Kit', 'Professional skincare products for post-treatment care', 0, 45.00, peel_cat_id, NULL, true, NOW(), NOW()),
      
      -- Wellness Add-ons
      ('Meditation Music', 'Curated playlist for enhanced relaxation', 0, 10.00, wellness_cat_id, NULL, true, NOW(), NOW()),
      ('Herbal Tea Service', 'Organic herbal tea selection during treatment', 0, 15.00, wellness_cat_id, NULL, true, NOW(), NOW()),
      ('Chakra Balancing', 'Energy healing and chakra alignment session', 20, 40.00, wellness_cat_id, NULL, true, NOW(), NOW())
    ON CONFLICT (name) DO NOTHING;

END $$;

-- Create some sample clients for testing
INSERT INTO clients (email, phone, first_name, last_name, date_of_birth, status, total_visits) VALUES
('sarah.johnson@email.com', '(555) 123-4567', 'Sarah', 'Johnson', '1985-03-15', 'lead', 0),
('mike.chen@email.com', '(555) 234-5678', 'Mike', 'Chen', '1978-11-22', 'member', 8),
('emma.davis@email.com', '(555) 345-6789', 'Emma', 'Davis', '1992-07-08', 'lead', 2),
('james.wilson@email.com', '(555) 456-7890', 'James', 'Wilson', '1980-12-03', 'member', 12),
('lisa.brown@email.com', '(555) 567-8901', 'Lisa', 'Brown', '1988-09-17', 'lead', 1)
ON CONFLICT (email) DO NOTHING;

-- Verify the data was inserted
SELECT 
  'Treatments' as type,
  COUNT(*) as count
FROM treatments 
WHERE is_active = true

UNION ALL

SELECT 
  'Add-ons' as type,
  COUNT(*) as count
FROM treatment_addons 
WHERE is_active = true

UNION ALL

SELECT 
  'Categories' as type,
  COUNT(*) as count
FROM treatment_categories 
WHERE is_active = true;

-- Show sample data
SELECT 
  t.name as treatment_name,
  t.price,
  t.duration,
  tc.name as category_name,
  tc.color as category_color
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.is_active = true
ORDER BY tc.display_order, t.name
LIMIT 10;

COMMIT;
