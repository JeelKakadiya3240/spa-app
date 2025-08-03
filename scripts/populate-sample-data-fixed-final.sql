-- Populate sample data for the spa booking system
-- This script will create locations, treatments, rooms, equipment, and other necessary data
-- Fixed version without ON CONFLICT clauses that don't match existing constraints

-- Clear existing sample data first (optional - comment out if you want to keep existing data)
-- DELETE FROM room_bookings WHERE created_at > now() - INTERVAL '1 hour';
-- DELETE FROM appointments WHERE created_at > now() - INTERVAL '1 hour';
-- DELETE FROM room_equipment;
-- DELETE FROM treatment_equipment_requirements;
-- DELETE FROM location_treatments;
-- DELETE FROM rooms;
-- DELETE FROM equipment;
-- DELETE FROM room_types;
-- DELETE FROM treatments;
-- DELETE FROM treatment_categories;
-- DELETE FROM client_profiles WHERE created_at > now() - INTERVAL '1 hour';
-- DELETE FROM locations WHERE created_at > now() - INTERVAL '1 hour';

-- Create locations
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Downtown Spa', 
  'downtown-spa', 
  '123 Main Street', 
  'New York', 
  'NY', 
  '10001', 
  '(555) 123-4567', 
  'downtown@spa.com', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'downtown-spa');

INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Uptown Wellness', 
  'uptown-wellness', 
  '456 Park Avenue', 
  'New York', 
  'NY', 
  '10002', 
  '(555) 234-5678', 
  'uptown@spa.com', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'uptown-wellness');

INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Westside Retreat', 
  'westside-retreat', 
  '789 West Side Drive', 
  'Los Angeles', 
  'CA', 
  '90210', 
  '(555) 345-6789', 
  'westside@spa.com', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'westside-retreat');

-- Create treatment categories
INSERT INTO treatment_categories (id, name, color, description, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Massage Therapy', 
  '#10B981', 
  'Relaxing and therapeutic massage treatments', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Massage Therapy');

INSERT INTO treatment_categories (id, name, color, description, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Facial Treatments', 
  '#3B82F6', 
  'Skincare and facial rejuvenation services', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Facial Treatments');

INSERT INTO treatment_categories (id, name, color, description, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Body Treatments', 
  '#8B5CF6', 
  'Full body wellness and beauty treatments', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Body Treatments');

INSERT INTO treatment_categories (id, name, color, description, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Wellness Services', 
  '#F59E0B', 
  'Holistic wellness and therapeutic services', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Wellness Services');

-- Create treatments
DO $$
DECLARE
    massage_cat_id uuid;
    facial_cat_id uuid;
    body_cat_id uuid;
    wellness_cat_id uuid;
BEGIN
    -- Get category IDs
    SELECT id INTO massage_cat_id FROM treatment_categories WHERE name = 'Massage Therapy';
    SELECT id INTO facial_cat_id FROM treatment_categories WHERE name = 'Facial Treatments';
    SELECT id INTO body_cat_id FROM treatment_categories WHERE name = 'Body Treatments';
    SELECT id INTO wellness_cat_id FROM treatment_categories WHERE name = 'Wellness Services';

    -- Insert treatments
    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Swedish Massage', 'Relaxing full-body massage with gentle pressure', 120.00, 60, massage_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Swedish Massage');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Deep Tissue Massage', 'Therapeutic massage targeting muscle tension', 150.00, 90, massage_cat_id, true, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Deep Tissue Massage');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Hot Stone Massage', 'Massage using heated stones for deep relaxation', 180.00, 90, massage_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hot Stone Massage');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Classic Facial', 'Deep cleansing and moisturizing facial treatment', 100.00, 60, facial_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Classic Facial');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Anti-Aging Facial', 'Advanced facial targeting signs of aging', 150.00, 75, facial_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Anti-Aging Facial');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Hydrating Facial', 'Intensive moisture treatment for dry skin', 120.00, 60, facial_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hydrating Facial');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Body Wrap', 'Detoxifying and moisturizing body treatment', 200.00, 90, body_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Body Wrap');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Salt Scrub', 'Exfoliating treatment for smooth skin', 130.00, 60, body_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Salt Scrub');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Aromatherapy Session', 'Relaxation therapy using essential oils', 90.00, 45, wellness_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Aromatherapy Session');

    INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Reflexology', 'Therapeutic foot massage and pressure point therapy', 80.00, 45, wellness_cat_id, false, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Reflexology');
END $$;

-- Create room types
INSERT INTO room_types (id, name, description, color, icon, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Treatment Room', 
  'Standard treatment room for massages and facials', 
  '#3B82F6', 
  'bed', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Treatment Room');

INSERT INTO room_types (id, name, description, color, icon, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Relaxation Suite', 
  'Premium suite with enhanced amenities', 
  '#10B981', 
  'home', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Relaxation Suite');

INSERT INTO room_types (id, name, description, color, icon, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Couples Room', 
  'Spacious room designed for couples treatments', 
  '#F59E0B', 
  'heart', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Couples Room');

INSERT INTO room_types (id, name, description, color, icon, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(), 
  'Wellness Room', 
  'Multi-purpose room for various wellness services', 
  '#8B5CF6', 
  'sparkles', 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Wellness Room');

-- Create equipment
INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Massage Table', 'Professional adjustable massage table', false, true, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Massage Table');

INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Hot Stone Warmer', 'Electric warmer for hot stone treatments', true, true, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Hot Stone Warmer');

INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Facial Steamer', 'Professional facial steaming equipment', true, true, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Facial Steamer');

INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Essential Oil Diffuser', 'Aromatherapy diffuser for relaxation', true, true, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Essential Oil Diffuser');

INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Sound System', 'Bluetooth speakers for ambient music', true, true, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Sound System');

INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Towel Warmer', 'Electric towel warming cabinet', false, true, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Towel Warmer');

INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'UV Sanitizer', 'UV light sanitizing equipment', true, true, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'UV Sanitizer');

-- Create rooms for each location
DO $$
DECLARE
    loc_record RECORD;
    treatment_room_type_id uuid;
    relaxation_suite_type_id uuid;
    couples_room_type_id uuid;
    wellness_room_type_id uuid;
BEGIN
    -- Get room type IDs
    SELECT id INTO treatment_room_type_id FROM room_types WHERE name = 'Treatment Room';
    SELECT id INTO relaxation_suite_type_id FROM room_types WHERE name = 'Relaxation Suite';
    SELECT id INTO couples_room_type_id FROM room_types WHERE name = 'Couples Room';
    SELECT id INTO wellness_room_type_id FROM room_types WHERE name = 'Wellness Room';

    -- Create rooms for each location
    FOR loc_record IN SELECT id, name FROM locations WHERE is_active = true LOOP
        -- Treatment Room
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at)
        SELECT gen_random_uuid(), 'Serenity Room', loc_record.id, treatment_room_type_id, 1, 'Quiet room perfect for relaxation treatments', true, now(), now()
        WHERE NOT EXISTS (SELECT 1 FROM rooms WHERE name = 'Serenity Room' AND location_id = loc_record.id);

        -- Relaxation Suite
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at)
        SELECT gen_random_uuid(), 'Harmony Suite', loc_record.id, relaxation_suite_type_id, 2, 'Premium suite with luxury amenities', true, now(), now()
        WHERE NOT EXISTS (SELECT 1 FROM rooms WHERE name = 'Harmony Suite' AND location_id = loc_record.id);

        -- Another Treatment Room
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at)
        SELECT gen_random_uuid(), 'Tranquil Space', loc_record.id, treatment_room_type_id, 1, 'Peaceful environment for therapeutic treatments', true, now(), now()
        WHERE NOT EXISTS (SELECT 1 FROM rooms WHERE name = 'Tranquil Space' AND location_id = loc_record.id);

        -- Couples Room
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at)
        SELECT gen_random_uuid(), 'Couples Sanctuary', loc_record.id, couples_room_type_id, 2, 'Romantic setting for couples treatments', true, now(), now()
        WHERE NOT EXISTS (SELECT 1 FROM rooms WHERE name = 'Couples Sanctuary' AND location_id = loc_record.id);

        -- Wellness Room
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at)
        SELECT gen_random_uuid(), 'Wellness Center', loc_record.id, wellness_room_type_id, 1, 'Versatile space for various wellness services', true, now(), now()
        WHERE NOT EXISTS (SELECT 1 FROM rooms WHERE name = 'Wellness Center' AND location_id = loc_record.id);
    END LOOP;
END $$;

-- Assign equipment to rooms
DO $$
DECLARE
    room_record RECORD;
    equipment_record RECORD;
BEGIN
    FOR room_record IN SELECT id FROM rooms WHERE is_active = true LOOP
        FOR equipment_record IN SELECT id, name FROM equipment WHERE name IN ('Massage Table', 'Sound System', 'Essential Oil Diffuser', 'Towel Warmer') LOOP
            INSERT INTO room_equipment (id, room_id, equipment_id, quantity, is_built_in, created_at, updated_at)
            SELECT 
                gen_random_uuid(),
                room_record.id,
                equipment_record.id,
                CASE 
                    WHEN equipment_record.name IN ('Massage Table', 'Towel Warmer') THEN 1
                    ELSE 1
                END,
                CASE 
                    WHEN equipment_record.name IN ('Massage Table', 'Towel Warmer') THEN true
                    ELSE false
                END,
                now(),
                now()
            WHERE NOT EXISTS (SELECT 1 FROM room_equipment WHERE room_id = room_record.id AND equipment_id = equipment_record.id);
        END LOOP;
    END LOOP;
END $$;

-- Create treatment equipment requirements
DO $$
DECLARE
    treatment_record RECORD;
    equipment_record RECORD;
BEGIN
    FOR treatment_record IN SELECT id, name FROM treatments WHERE is_active = true LOOP
        FOR equipment_record IN SELECT id, name FROM equipment WHERE is_active = true LOOP
            IF (treatment_record.name LIKE '%Massage%' AND equipment_record.name = 'Massage Table') OR
               (treatment_record.name = 'Hot Stone Massage' AND equipment_record.name = 'Hot Stone Warmer') OR
               (treatment_record.name LIKE '%Facial%' AND equipment_record.name = 'Facial Steamer') OR
               (treatment_record.name = 'Aromatherapy Session' AND equipment_record.name = 'Essential Oil Diffuser') THEN
                
                INSERT INTO treatment_equipment_requirements (id, treatment_id, equipment_id, created_at)
                SELECT gen_random_uuid(), treatment_record.id, equipment_record.id, now()
                WHERE NOT EXISTS (SELECT 1 FROM treatment_equipment_requirements WHERE treatment_id = treatment_record.id AND equipment_id = equipment_record.id);
            END IF;
        END LOOP;
    END LOOP;
END $$;

-- Create location treatments (make treatments available at all locations)
DO $$
DECLARE
    location_record RECORD;
    treatment_record RECORD;
BEGIN
    FOR location_record IN SELECT id FROM locations WHERE is_active = true LOOP
        FOR treatment_record IN SELECT id, base_price, duration FROM treatments WHERE is_active = true LOOP
            INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, price, duration_minutes, created_at, updated_at)
            SELECT 
                gen_random_uuid(),
                location_record.id,
                treatment_record.id,
                true,
                0,
                treatment_record.base_price,
                treatment_record.duration,
                now(),
                now()
            WHERE NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = location_record.id AND treatment_id = treatment_record.id);
        END LOOP;
    END LOOP;
END $$;

-- Create some sample clients
INSERT INTO client_profiles (
  id, first_name, last_name, full_name, email, phone, membership_number, qr_code,
  date_of_birth, address, city, state, zip_code, is_active, total_visits,
  marketing_consent, created_at, updated_at
)
SELECT 
  gen_random_uuid(), 
  'Sarah', 
  'Johnson', 
  'Sarah Johnson', 
  'sarah.johnson@email.com', 
  '(555) 111-2222', 
  'SPA-2024-001234', 
  'QR-SPA-2024-001234', 
  '1985-03-15', 
  '123 Oak Street', 
  'New York', 
  'NY', 
  '10001', 
  true, 
  3, 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'sarah.johnson@email.com');

INSERT INTO client_profiles (
  id, first_name, last_name, full_name, email, phone, membership_number, qr_code,
  date_of_birth, address, city, state, zip_code, is_active, total_visits,
  marketing_consent, created_at, updated_at
)
SELECT 
  gen_random_uuid(), 
  'Michael', 
  'Chen', 
  'Michael Chen', 
  'michael.chen@email.com', 
  '(555) 222-3333', 
  'SPA-2024-002345', 
  'QR-SPA-2024-002345', 
  '1990-07-22', 
  '456 Pine Avenue', 
  'New York', 
  'NY', 
  '10002', 
  true, 
  1, 
  false, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'michael.chen@email.com');

INSERT INTO client_profiles (
  id, first_name, last_name, full_name, email, phone, membership_number, qr_code,
  date_of_birth, address, city, state, zip_code, is_active, total_visits,
  marketing_consent, created_at, updated_at
)
SELECT 
  gen_random_uuid(), 
  'Emily', 
  'Davis', 
  'Emily Davis', 
  'emily.davis@email.com', 
  '(555) 333-4444', 
  'SPA-2024-003456', 
  'QR-SPA-2024-003456', 
  '1988-11-08', 
  '789 Maple Drive', 
  'Los Angeles', 
  'CA', 
  '90210', 
  true, 
  5, 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'emily.davis@email.com');

INSERT INTO client_profiles (
  id, first_name, last_name, full_name, email, phone, membership_number, qr_code,
  date_of_birth, address, city, state, zip_code, is_active, total_visits,
  marketing_consent, created_at, updated_at
)
SELECT 
  gen_random_uuid(), 
  'David', 
  'Wilson', 
  'David Wilson', 
  'david.wilson@email.com', 
  '(555) 444-5555', 
  'SPA-2024-004567', 
  'QR-SPA-2024-004567', 
  '1982-05-30', 
  '321 Elm Street', 
  'New York', 
  'NY', 
  '10003', 
  true, 
  2, 
  true, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'david.wilson@email.com');

INSERT INTO client_profiles (
  id, first_name, last_name, full_name, email, phone, membership_number, qr_code,
  date_of_birth, address, city, state, zip_code, is_active, total_visits,
  marketing_consent, created_at, updated_at
)
SELECT 
  gen_random_uuid(), 
  'Jessica', 
  'Brown', 
  'Jessica Brown', 
  'jessica.brown@email.com', 
  '(555) 555-6666', 
  'SPA-2024-005678', 
  'QR-SPA-2024-005678', 
  '1993-09-12', 
  '654 Cedar Lane', 
  'Los Angeles', 
  'CA', 
  '90211', 
  true, 
  0, 
  false, 
  now(), 
  now()
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'jessica.brown@email.com');

-- Final verification queries
SELECT 'Locations created:' as info, count(*) as count FROM locations WHERE is_active = true;
SELECT 'Treatments created:' as info, count(*) as count FROM treatments WHERE is_active = true;
SELECT 'Rooms created:' as info, count(*) as count FROM rooms WHERE is_active = true;
SELECT 'Equipment created:' as info, count(*) as count FROM equipment WHERE is_active = true;
SELECT 'Clients created:' as info, count(*) as count FROM client_profiles WHERE is_active = true;
SELECT 'Room types created:' as info, count(*) as count FROM room_types WHERE is_active = true;
SELECT 'Treatment categories created:' as info, count(*) as count FROM treatment_categories WHERE is_active = true;
SELECT 'Location treatments created:' as info, count(*) as count FROM location_treatments WHERE is_active = true;
SELECT 'Room equipment assignments:' as info, count(*) as count FROM room_equipment;
SELECT 'Treatment equipment requirements:' as info, count(*) as count FROM treatment_equipment_requirements;

-- Success message
SELECT 'Sample data population completed successfully!' as status;
