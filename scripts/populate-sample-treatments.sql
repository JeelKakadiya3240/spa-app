-- Insert sample treatment categories
INSERT INTO treatment_categories (id, name, color, description, is_active) VALUES
('cat-facial', 'Facial Treatments', '#3B82F6', 'Skincare and facial rejuvenation treatments', true),
('cat-massage', 'Massage Therapy', '#10B981', 'Therapeutic and relaxation massage services', true),
('cat-body', 'Body Treatments', '#8B5CF6', 'Full body wellness and beauty treatments', true),
('cat-specialty', 'Specialty Services', '#F59E0B', 'Unique and specialized spa treatments', true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  color = EXCLUDED.color,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- Insert sample treatments
INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
('treat-deep-tissue', 'Deep Tissue Massage', 'Therapeutic massage targeting deep muscle layers to relieve chronic tension and pain', 120.00, 60, 'cat-massage', false, null, true),
('treat-swedish', 'Swedish Massage', 'Classic relaxation massage using long, flowing strokes to promote relaxation and circulation', 100.00, 60, 'cat-massage', false, null, true),
('treat-hot-stone', 'Hot Stone Massage', 'Therapeutic massage using heated stones to warm and relax muscles', 140.00, 90, 'cat-massage', false, null, true),
('treat-hydrafacial', 'HydraFacial', 'Advanced facial treatment that cleanses, exfoliates, and hydrates the skin', 150.00, 45, 'cat-facial', false, null, true),
('treat-microderm', 'Microdermabrasion', 'Exfoliating treatment that removes dead skin cells to reveal smoother, brighter skin', 80.00, 30, 'cat-facial', false, null, true),
('treat-chemical-peel', 'Chemical Peel', 'Professional skin resurfacing treatment to improve skin texture and appearance', 120.00, 45, 'cat-facial', true, 'This treatment may cause temporary redness and peeling. Please inform us of any skin sensitivities or allergies.', true),
('treat-body-wrap', 'Detox Body Wrap', 'Full body treatment designed to detoxify, hydrate, and firm the skin', 130.00, 75, 'cat-body', false, null, true),
('treat-salt-scrub', 'Sea Salt Body Scrub', 'Exfoliating treatment that removes dead skin cells and leaves skin smooth and moisturized', 90.00, 45, 'cat-body', false, null, true),
('treat-couples-massage', 'Couples Massage', 'Side-by-side relaxation massage experience for two people', 200.00, 60, 'cat-specialty', false, null, true),
('treat-prenatal', 'Prenatal Massage', 'Specialized massage designed for expecting mothers to relieve pregnancy-related discomfort', 110.00, 60, 'cat-specialty', true, 'This treatment is designed for pregnant clients. Please confirm your pregnancy stage and any complications with your healthcare provider.', true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  base_price = EXCLUDED.base_price,
  duration = EXCLUDED.duration,
  treatment_categories = EXCLUDED.treatment_categories,
  consent_required = EXCLUDED.consent_required,
  consent_text = EXCLUDED.consent_text,
  is_active = EXCLUDED.is_active;

-- Insert sample treatment add-ons
INSERT INTO treatment_addons (id, name, description, base_price, price, duration, treatment_id, is_active, consent_required, consent_text) VALUES
('addon-aromatherapy', 'Aromatherapy Enhancement', 'Add essential oils to enhance relaxation and therapeutic benefits', 25.00, 25.00, 0, null, true, false, null),
('addon-hot-towel', 'Hot Towel Treatment', 'Warm, soothing towels to enhance relaxation', 15.00, 15.00, 10, null, true, false, null),
('addon-scalp-massage', 'Scalp Massage', 'Relaxing scalp and head massage to relieve tension', 30.00, 30.00, 15, 'treat-swedish', true, false, null),
('addon-foot-scrub', 'Foot Scrub', 'Exfoliating foot treatment to soften and smooth feet', 20.00, 20.00, 15, null, true, false, null),
('addon-eye-treatment', 'Eye Treatment', 'Specialized treatment for the delicate eye area', 35.00, 35.00, 15, 'treat-hydrafacial', true, false, null),
('addon-led-therapy', 'LED Light Therapy', 'Advanced light therapy to promote skin healing and rejuvenation', 40.00, 40.00, 20, 'treat-hydrafacial', true, false, null),
('addon-paraffin', 'Paraffin Hand Treatment', 'Moisturizing paraffin wax treatment for hands', 25.00, 25.00, 20, null, true, false, null),
('addon-reflexology', 'Reflexology Add-on', 'Therapeutic foot massage focusing on pressure points', 35.00, 35.00, 20, null, true, false, null)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  base_price = EXCLUDED.base_price,
  price = EXCLUDED.price,
  duration = EXCLUDED.duration,
  treatment_id = EXCLUDED.treatment_id,
  is_active = EXCLUDED.is_active,
  consent_required = EXCLUDED.consent_required,
  consent_text = EXCLUDED.consent_text;

-- Get location IDs for treatment location settings
DO $$
DECLARE
    location_record RECORD;
    treatment_record RECORD;
BEGIN
    -- Insert treatment location settings for all active locations
    FOR location_record IN SELECT id FROM locations WHERE is_active = true LOOP
        FOR treatment_record IN SELECT id FROM treatments WHERE is_active = true LOOP
            INSERT INTO treatment_location_settings (treatment_id, location_id, is_available, price, duration)
            VALUES (treatment_record.id, location_record.id, true, null, null)
            ON CONFLICT (treatment_id, location_id) DO UPDATE SET
                is_available = true,
                updated_at = CURRENT_TIMESTAMP;
        END LOOP;
    END LOOP;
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
