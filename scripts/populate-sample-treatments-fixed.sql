-- Insert sample treatment categories with proper UUIDs
INSERT INTO treatment_categories (id, name, color, description, is_active) VALUES
(gen_random_uuid(), 'Facial Treatments', '#3B82F6', 'Skincare and facial rejuvenation treatments', true),
(gen_random_uuid(), 'Massage Therapy', '#10B981', 'Therapeutic and relaxation massage services', true),
(gen_random_uuid(), 'Body Treatments', '#8B5CF6', 'Full body wellness and beauty treatments', true),
(gen_random_uuid(), 'Specialty Services', '#F59E0B', 'Unique and specialized spa treatments', true)
ON CONFLICT (id) DO NOTHING;

-- Get the category IDs we just created
DO $$
DECLARE
    facial_cat_id UUID;
    massage_cat_id UUID;
    body_cat_id UUID;
    specialty_cat_id UUID;
    deep_tissue_treatment_id UUID;
    location_record RECORD;
BEGIN
    -- Get category IDs
    SELECT id INTO facial_cat_id FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1;
    SELECT id INTO massage_cat_id FROM treatment_categories WHERE name = 'Massage Therapy' LIMIT 1;
    SELECT id INTO body_cat_id FROM treatment_categories WHERE name = 'Body Treatments' LIMIT 1;
    SELECT id INTO specialty_cat_id FROM treatment_categories WHERE name = 'Specialty Services' LIMIT 1;

    -- Insert sample treatments
    -- Deep Tissue Massage (save ID for addon reference)
    deep_tissue_treatment_id := gen_random_uuid();
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (deep_tissue_treatment_id, 'Deep Tissue Massage', 'Therapeutic massage targeting deep muscle layers to relieve chronic tension and pain', 120.00, 60, massage_cat_id, false, null, true);

    -- Swedish Massage
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Swedish Massage', 'Classic relaxation massage using long, flowing strokes to promote relaxation and circulation', 100.00, 60, massage_cat_id, false, null, true);

    -- Hot Stone Massage
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Hot Stone Massage', 'Therapeutic massage using heated stones to warm and relax muscles', 140.00, 90, massage_cat_id, false, null, true);

    -- HydraFacial
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'HydraFacial', 'Advanced facial treatment that cleanses, exfoliates, and hydrates the skin', 150.00, 45, facial_cat_id, false, null, true);

    -- Microdermabrasion
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Microdermabrasion', 'Exfoliating treatment that removes dead skin cells to reveal smoother, brighter skin', 80.00, 30, facial_cat_id, false, null, true);

    -- Chemical Peel
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Chemical Peel', 'Professional skin resurfacing treatment to improve skin texture and appearance', 120.00, 45, facial_cat_id, true, 'This treatment may cause temporary redness and peeling. Please inform us of any skin sensitivities or allergies.', true);

    -- Detox Body Wrap
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Detox Body Wrap', 'Full body treatment designed to detoxify, hydrate, and firm the skin', 130.00, 75, body_cat_id, false, null, true);

    -- Sea Salt Body Scrub
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Sea Salt Body Scrub', 'Exfoliating treatment that removes dead skin cells and leaves skin smooth and moisturized', 90.00, 45, body_cat_id, false, null, true);

    -- Couples Massage
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Couples Massage', 'Side-by-side relaxation massage experience for two people', 200.00, 60, specialty_cat_id, false, null, true);

    -- Prenatal Massage
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
    (gen_random_uuid(), 'Prenatal Massage', 'Specialized massage designed for expecting mothers to relieve pregnancy-related discomfort', 110.00, 60, specialty_cat_id, true, 'This treatment is designed for pregnant clients. Please confirm your pregnancy stage and any complications with your healthcare provider.', true);

    -- Insert sample treatment add-ons (without the non-existent 'price' column)
    INSERT INTO treatment_addons (id, name, description, base_price, duration, treatment_id, is_active, consent_required, consent_text) VALUES
    (gen_random_uuid(), 'Aromatherapy Enhancement', 'Add essential oils to enhance relaxation and therapeutic benefits', 25.00, 0, null, true, false, null),
    (gen_random_uuid(), 'Hot Towel Treatment', 'Warm, soothing towels to enhance relaxation', 15.00, 10, null, true, false, null),
    (gen_random_uuid(), 'Scalp Massage', 'Relaxing scalp and head massage to relieve tension', 30.00, 15, deep_tissue_treatment_id, true, false, null),
    (gen_random_uuid(), 'Foot Scrub', 'Exfoliating foot treatment to soften and smooth feet', 20.00, 15, null, true, false, null),
    (gen_random_uuid(), 'Eye Treatment', 'Specialized treatment for the delicate eye area', 35.00, 15, null, true, false, null),
    (gen_random_uuid(), 'LED Light Therapy', 'Advanced light therapy to promote skin healing and rejuvenation', 40.00, 20, null, true, false, null),
    (gen_random_uuid(), 'Paraffin Hand Treatment', 'Moisturizing paraffin wax treatment for hands', 25.00, 20, null, true, false, null),
    (gen_random_uuid(), 'Reflexology Add-on', 'Therapeutic foot massage focusing on pressure points', 35.00, 20, null, true, false, null);

    -- Insert treatment location settings for all active locations
    -- Fixed: Use qualified column names to avoid ambiguity
    FOR location_record IN SELECT id FROM locations WHERE is_active = true LOOP
        INSERT INTO treatment_location_settings (treatment_id, location_id, is_available, price, duration)
        SELECT t.id, location_record.id, true, null, null
        FROM treatments t
        WHERE t.is_active = true
        ON CONFLICT (treatment_id, location_id) DO UPDATE SET
            is_available = true,
            updated_at = CURRENT_TIMESTAMP;
    END LOOP;

    RAISE NOTICE 'Sample treatments and categories created successfully!';
END $$;

-- Verify the data
SELECT 
    t.name as treatment_name,
    tc.name as category_name,
    tc.color as category_color,
    t.base_price,
    t.duration,
    t.is_active,
    COUNT(tls.id) as location_count
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
LEFT JOIN treatment_location_settings tls ON t.id = tls.treatment_id AND tls.is_available = true
GROUP BY t.id, t.name, tc.name, tc.color, t.base_price, t.duration, t.is_active
ORDER BY t.name;

-- Show add-ons
SELECT 
    ta.name as addon_name,
    ta.base_price,
    ta.duration,
    t.name as associated_treatment,
    ta.is_active
FROM treatment_addons ta
LEFT JOIN treatments t ON ta.treatment_id = t.id
ORDER BY ta.name;
