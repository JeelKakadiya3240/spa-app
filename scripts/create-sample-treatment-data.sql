-- Insert sample treatment categories
INSERT INTO treatment_categories (name, description, display_order) VALUES
('Facial Treatments', 'Professional facial treatments for skin rejuvenation', 1),
('Advanced Treatments', 'Advanced aesthetic procedures and therapies', 2),
('Body Treatments', 'Full body wellness and aesthetic treatments', 3),
('Consultation Services', 'Initial consultations and assessments', 4)
ON CONFLICT (name) DO NOTHING;

-- Get category IDs for reference
DO $$
DECLARE
    facial_cat_id UUID;
    advanced_cat_id UUID;
    body_cat_id UUID;
    consult_cat_id UUID;
BEGIN
    SELECT id INTO facial_cat_id FROM treatment_categories WHERE name = 'Facial Treatments';
    SELECT id INTO advanced_cat_id FROM treatment_categories WHERE name = 'Advanced Treatments';
    SELECT id INTO body_cat_id FROM treatment_categories WHERE name = 'Body Treatments';
    SELECT id INTO consult_cat_id FROM treatment_categories WHERE name = 'Consultation Services';

    -- Insert sample treatments
    INSERT INTO treatments (category_id, name, description, base_price, duration_minutes, display_order) VALUES
    -- Facial Treatments
    (facial_cat_id, 'LED Light Therapy Facial', 'Rejuvenating LED light therapy to improve skin texture and reduce signs of aging', 150.00, 60, 1),
    (facial_cat_id, 'HydraFacial MD', 'Deep cleansing and hydrating facial treatment with immediate results', 200.00, 75, 2),
    (facial_cat_id, 'European Facial', 'Classic European-style facial with deep cleansing and relaxation', 120.00, 90, 3),
    (facial_cat_id, 'Oxygen Infusion Facial', 'Oxygen-infused treatment for instant skin brightening and hydration', 175.00, 60, 4),
    
    -- Advanced Treatments
    (advanced_cat_id, 'Microneedling with PRP', 'Collagen induction therapy with platelet-rich plasma for skin rejuvenation', 350.00, 90, 1),
    (advanced_cat_id, 'Chemical Peel - Medium', 'Professional chemical peel for skin resurfacing and renewal', 250.00, 45, 2),
    (advanced_cat_id, 'Radiofrequency Skin Tightening', 'Non-invasive skin tightening using radiofrequency technology', 300.00, 60, 3),
    (advanced_cat_id, 'IPL Photofacial', 'Intense pulsed light treatment for sun damage and pigmentation', 275.00, 45, 4),
    
    -- Body Treatments
    (body_cat_id, 'Body Contouring Session', 'Non-invasive body sculpting and fat reduction treatment', 400.00, 90, 1),
    (body_cat_id, 'Cellulite Reduction Treatment', 'Targeted treatment to reduce the appearance of cellulite', 250.00, 60, 2),
    (body_cat_id, 'Full Body Skin Tightening', 'Comprehensive skin tightening treatment for the entire body', 500.00, 120, 3),
    
    -- Consultation Services
    (consult_cat_id, 'Initial Skin Consultation', 'Comprehensive skin analysis and treatment planning session', 75.00, 30, 1),
    (consult_cat_id, 'Follow-up Consultation', 'Progress review and treatment adjustment consultation', 50.00, 20, 2)
    ON CONFLICT DO NOTHING;

END $$;

-- Insert sample treatment add-ons
DO $$
DECLARE
    treatment_record RECORD;
BEGIN
    -- Add-ons for LED Light Therapy Facial
    SELECT id INTO treatment_record FROM treatments WHERE name = 'LED Light Therapy Facial';
    IF treatment_record.id IS NOT NULL THEN
        INSERT INTO treatment_addons (treatment_id, name, description, price, duration_minutes, display_order) VALUES
        (treatment_record.id, 'Collagen Mask Add-on', 'Premium collagen mask to enhance treatment results', 35.00, 15, 1),
        (treatment_record.id, 'Eye Treatment Enhancement', 'Specialized eye area treatment with peptide serum', 45.00, 10, 2),
        (treatment_record.id, 'Neck & Décolletage Extension', 'Extend treatment to neck and chest area', 50.00, 20, 3)
        ON CONFLICT DO NOTHING;
    END IF;

    -- Add-ons for HydraFacial MD
    SELECT id INTO treatment_record FROM treatments WHERE name = 'HydraFacial MD';
    IF treatment_record.id IS NOT NULL THEN
        INSERT INTO treatment_addons (treatment_id, name, description, price, duration_minutes, display_order) VALUES
        (treatment_record.id, 'Lymphatic Drainage Add-on', 'Manual lymphatic drainage to reduce puffiness', 40.00, 15, 1),
        (treatment_record.id, 'Vitamin C Booster', 'High-potency vitamin C serum infusion', 30.00, 5, 2),
        (treatment_record.id, 'Growth Factor Serum', 'Advanced growth factor treatment for anti-aging', 75.00, 10, 3)
        ON CONFLICT DO NOTHING;
    END IF;

    -- Add-ons for Microneedling with PRP
    SELECT id INTO treatment_record FROM treatments WHERE name = 'Microneedling with PRP';
    IF treatment_record.id IS NOT NULL THEN
        INSERT INTO treatment_addons (treatment_id, name, description, price, duration_minutes, display_order) VALUES
        (treatment_record.id, 'Hyaluronic Acid Serum', 'Deep hydration serum application post-treatment', 60.00, 10, 1),
        (treatment_record.id, 'LED Therapy Session', 'Post-treatment LED therapy to enhance healing', 50.00, 20, 2),
        (treatment_record.id, 'Take-home Recovery Kit', 'Professional aftercare products for optimal healing', 85.00, 0, 3)
        ON CONFLICT DO NOTHING;
    END IF;

    -- Add-ons for Chemical Peel
    SELECT id INTO treatment_record FROM treatments WHERE name = 'Chemical Peel - Medium';
    IF treatment_record.id IS NOT NULL THEN
        INSERT INTO treatment_addons (treatment_id, name, description, price, duration_minutes, display_order) VALUES
        (treatment_record.id, 'Soothing Mask Treatment', 'Calming mask to reduce post-peel irritation', 25.00, 15, 1),
        (treatment_record.id, 'Antioxidant Serum Application', 'Protective antioxidant serum for enhanced results', 40.00, 5, 2),
        (treatment_record.id, 'Post-Peel Care Package', 'Complete aftercare kit with SPF and healing products', 95.00, 0, 3)
        ON CONFLICT DO NOTHING;
    END IF;

    -- Add-ons for Body Contouring
    SELECT id INTO treatment_record FROM treatments WHERE name = 'Body Contouring Session';
    IF treatment_record.id IS NOT NULL THEN
        INSERT INTO treatment_addons (treatment_id, name, description, price, duration_minutes, display_order) VALUES
        (treatment_record.id, 'Lymphatic Massage', 'Post-treatment massage to enhance lymphatic drainage', 80.00, 30, 1),
        (treatment_record.id, 'Skin Tightening Serum', 'Professional-grade skin tightening serum application', 55.00, 10, 2),
        (treatment_record.id, 'Additional Treatment Area', 'Add one additional body area to the session', 150.00, 30, 3)
        ON CONFLICT DO NOTHING;
    END IF;

END $$;

-- Create some sample clients for testing
INSERT INTO clients (email, phone, first_name, last_name, date_of_birth, status, total_visits) VALUES
('sarah.johnson@email.com', '(555) 123-4567', 'Sarah', 'Johnson', '1985-03-15', 'lead', 0),
('mike.chen@email.com', '(555) 234-5678', 'Mike', 'Chen', '1978-11-22', 'member', 8),
('emma.davis@email.com', '(555) 345-6789', 'Emma', 'Davis', '1992-07-08', 'lead', 2),
('james.wilson@email.com', '(555) 456-7890', 'James', 'Wilson', '1980-12-03', 'member', 12),
('lisa.brown@email.com', '(555) 567-8901', 'Lisa', 'Brown', '1988-09-17', 'lead', 1)
ON CONFLICT (email) DO NOTHING;

COMMIT;
