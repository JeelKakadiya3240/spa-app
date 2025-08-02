-- Populate sample data for the spa booking system
-- This script uses only existing columns and handles constraints properly

-- First, let's check what we're working with
DO $$
BEGIN
    RAISE NOTICE 'Starting sample data population...';
END $$;

-- 1. Insert Equipment (using only existing columns)
INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at) VALUES
    (gen_random_uuid(), 'Professional Massage Table', 'Adjustable professional massage table with heating', false, true, NOW(), NOW()),
    (gen_random_uuid(), 'Facial Steaming Equipment', 'Professional facial steaming and aromatherapy equipment', true, true, NOW(), NOW()),
    (gen_random_uuid(), 'Hot Stone Warming System', 'Professional equipment for heating massage stones', true, true, NOW(), NOW()),
    (gen_random_uuid(), 'Aromatherapy Diffusion System', 'Essential oil diffusion and aromatherapy system', true, true, NOW(), NOW()),
    (gen_random_uuid(), 'UV Equipment Sanitizer', 'Professional equipment sanitization system', true, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- 2. Insert Room Types (if not exists)
INSERT INTO room_types (id, name, description, color, created_at, updated_at) VALUES
    (gen_random_uuid(), 'Treatment Room', 'Standard treatment room for massages and facials', '#3B82F6', NOW(), NOW()),
    (gen_random_uuid(), 'VIP Suite', 'Premium suite with enhanced amenities', '#8B5CF6', NOW(), NOW()),
    (gen_random_uuid(), 'Couples Room', 'Spacious room designed for couples treatments', '#EC4899', NOW(), NOW()),
    (gen_random_uuid(), 'Relaxation Lounge', 'Quiet space for pre and post treatment relaxation', '#10B981', NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- 3. Insert Locations (if not exists)
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at) VALUES
    (gen_random_uuid(), 'Downtown Spa & Wellness', 'downtown-spa', '123 Main Street', 'Anytown', 'CA', '90210', '(555) 123-4567', 'downtown@jsospa.com', true, NOW(), NOW()),
    (gen_random_uuid(), 'Westside Retreat Center', 'westside-retreat', '456 Ocean Avenue', 'Westside', 'CA', '90401', '(555) 234-5678', 'westside@jsospa.com', true, NOW(), NOW()),
    (gen_random_uuid(), 'Mountain View Wellness', 'mountain-view', '789 Hill Road', 'Mountain View', 'CA', '94041', '(555) 345-6789', 'mountain@jsospa.com', true, NOW(), NOW())
ON CONFLICT (slug) DO NOTHING;

-- 4. Insert Rooms (linking to locations and room types)
DO $$
DECLARE
    location_id_1 uuid;
    location_id_2 uuid;
    location_id_3 uuid;
    room_type_treatment uuid;
    room_type_vip uuid;
    room_type_couples uuid;
    room_type_lounge uuid;
BEGIN
    -- Get location IDs
    SELECT id INTO location_id_1 FROM locations WHERE slug = 'downtown-spa' LIMIT 1;
    SELECT id INTO location_id_2 FROM locations WHERE slug = 'westside-retreat' LIMIT 1;
    SELECT id INTO location_id_3 FROM locations WHERE slug = 'mountain-view' LIMIT 1;
    
    -- Get room type IDs
    SELECT id INTO room_type_treatment FROM room_types WHERE name = 'Treatment Room' LIMIT 1;
    SELECT id INTO room_type_vip FROM room_types WHERE name = 'VIP Suite' LIMIT 1;
    SELECT id INTO room_type_couples FROM room_types WHERE name = 'Couples Room' LIMIT 1;
    SELECT id INTO room_type_lounge FROM room_types WHERE name = 'Relaxation Lounge' LIMIT 1;
    
    -- Insert rooms for Downtown Spa
    IF location_id_1 IS NOT NULL THEN
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, is_active, created_at, updated_at) VALUES
            (gen_random_uuid(), 'Serenity Suite', location_id_1, room_type_treatment, 1, true, NOW(), NOW()),
            (gen_random_uuid(), 'Harmony Room', location_id_1, room_type_treatment, 1, true, NOW(), NOW()),
            (gen_random_uuid(), 'Tranquil VIP', location_id_1, room_type_vip, 1, true, NOW(), NOW()),
            (gen_random_uuid(), 'Couples Paradise', location_id_1, room_type_couples, 2, true, NOW(), NOW())
        ON CONFLICT (name, location_id) DO NOTHING;
    END IF;
    
    -- Insert rooms for Westside Retreat
    IF location_id_2 IS NOT NULL THEN
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, is_active, created_at, updated_at) VALUES
            (gen_random_uuid(), 'Ocean Breeze', location_id_2, room_type_treatment, 1, true, NOW(), NOW()),
            (gen_random_uuid(), 'Sunset Suite', location_id_2, room_type_vip, 1, true, NOW(), NOW()),
            (gen_random_uuid(), 'Relaxation Deck', location_id_2, room_type_lounge, 4, true, NOW(), NOW())
        ON CONFLICT (name, location_id) DO NOTHING;
    END IF;
    
    -- Insert rooms for Mountain View
    IF location_id_3 IS NOT NULL THEN
        INSERT INTO rooms (id, name, location_id, room_type_id, capacity, is_active, created_at, updated_at) VALUES
            (gen_random_uuid(), 'Alpine Retreat', location_id_3, room_type_treatment, 1, true, NOW(), NOW()),
            (gen_random_uuid(), 'Summit Suite', location_id_3, room_type_vip, 1, true, NOW(), NOW())
        ON CONFLICT (name, location_id) DO NOTHING;
    END IF;
END $$;

-- 5. Insert Treatment Categories
INSERT INTO treatment_categories (id, name, description, color, is_active, created_at, updated_at) VALUES
    (gen_random_uuid(), 'Massage Therapy', 'Therapeutic and relaxation massage treatments', '#3B82F6', true, NOW(), NOW()),
    (gen_random_uuid(), 'Facial Treatments', 'Skincare and facial rejuvenation services', '#10B981', true, NOW(), NOW()),
    (gen_random_uuid(), 'Body Treatments', 'Full body wellness and beauty treatments', '#8B5CF6', true, NOW(), NOW()),
    (gen_random_uuid(), 'Wellness Services', 'Holistic wellness and therapeutic services', '#F59E0B', true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- 6. Insert Treatments
DO $$
DECLARE
    cat_massage uuid;
    cat_facial uuid;
    cat_body uuid;
    cat_wellness uuid;
BEGIN
    -- Get category IDs
    SELECT id INTO cat_massage FROM treatment_categories WHERE name = 'Massage Therapy' LIMIT 1;
    SELECT id INTO cat_facial FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1;
    SELECT id INTO cat_body FROM treatment_categories WHERE name = 'Body Treatments' LIMIT 1;
    SELECT id INTO cat_wellness FROM treatment_categories WHERE name = 'Wellness Services' LIMIT 1;
    
    -- Insert treatments
    INSERT INTO treatments (id, name, description, category_id, base_price, duration, is_active, created_at, updated_at) VALUES
        (gen_random_uuid(), 'Swedish Massage', 'Classic relaxation massage with long flowing strokes', cat_massage, 120.00, 60, true, NOW(), NOW()),
        (gen_random_uuid(), 'Deep Tissue Massage', 'Therapeutic massage targeting muscle tension and knots', cat_massage, 140.00, 75, true, NOW(), NOW()),
        (gen_random_uuid(), 'Hot Stone Massage', 'Relaxing massage using heated volcanic stones', cat_massage, 160.00, 90, true, NOW(), NOW()),
        (gen_random_uuid(), 'European Facial', 'Classic facial with cleansing, exfoliation, and moisturizing', cat_facial, 95.00, 60, true, NOW(), NOW()),
        (gen_random_uuid(), 'Anti-Aging Facial', 'Advanced facial treatment targeting signs of aging', cat_facial, 135.00, 75, true, NOW(), NOW()),
        (gen_random_uuid(), 'Body Wrap Treatment', 'Detoxifying and moisturizing full body treatment', cat_body, 110.00, 60, true, NOW(), NOW()),
        (gen_random_uuid(), 'Aromatherapy Session', 'Relaxing treatment using essential oils and aromatherapy', cat_wellness, 85.00, 45, true, NOW(), NOW())
    ON CONFLICT (name) DO NOTHING;
END $$;

-- 7. Insert Sample Clients (with proper name parsing)
INSERT INTO client_profiles (
    id, email, phone, first_name, last_name, full_name, 
    date_of_birth, emergency_contact_name, emergency_contact_phone,
    is_active, total_visits, created_at, updated_at
) VALUES
    (gen_random_uuid(), 'sarah.johnson@email.com', '(555) 123-4567', 'Sarah', 'Johnson', 'Sarah Johnson', '1985-03-15', 'John Johnson', '(555) 123-4568', true, 0, NOW(), NOW()),
    (gen_random_uuid(), 'mike.chen@email.com', '(555) 234-5678', 'Mike', 'Chen', 'Mike Chen', '1990-07-22', 'Lisa Chen', '(555) 234-5679', true, 0, NOW(), NOW()),
    (gen_random_uuid(), 'emma.davis@email.com', '(555) 345-6789', 'Emma', 'Davis', 'Emma Davis', '1988-11-08', 'David Davis', '(555) 345-6790', true, 0, NOW(), NOW()),
    (gen_random_uuid(), 'alex.rodriguez@email.com', '(555) 456-7890', 'Alex', 'Rodriguez', 'Alex Rodriguez', '1992-04-12', 'Maria Rodriguez', '(555) 456-7891', true, 0, NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- 8. Link Equipment to Rooms (sample room equipment assignments)
DO $$
DECLARE
    room_rec RECORD;
    equip_rec RECORD;
BEGIN
    -- Assign massage tables to treatment rooms
    FOR room_rec IN 
        SELECT r.id as room_id 
        FROM rooms r 
        JOIN room_types rt ON r.room_type_id = rt.id 
        WHERE rt.name IN ('Treatment Room', 'VIP Suite', 'Couples Room')
    LOOP
        FOR equip_rec IN 
            SELECT id as equipment_id 
            FROM equipment 
            WHERE name = 'Professional Massage Table'
        LOOP
            INSERT INTO room_equipment (id, room_id, equipment_id, quantity, created_at, updated_at)
            VALUES (gen_random_uuid(), room_rec.room_id, equip_rec.equipment_id, 1, NOW(), NOW())
            ON CONFLICT (room_id, equipment_id) DO NOTHING;
        END LOOP;
    END LOOP;
    
    -- Assign aromatherapy systems to all rooms
    FOR room_rec IN SELECT id as room_id FROM rooms LOOP
        FOR equip_rec IN 
            SELECT id as equipment_id 
            FROM equipment 
            WHERE name = 'Aromatherapy Diffusion System'
        LOOP
            INSERT INTO room_equipment (id, room_id, equipment_id, quantity, created_at, updated_at)
            VALUES (gen_random_uuid(), room_rec.room_id, equip_rec.equipment_id, 1, NOW(), NOW())
            ON CONFLICT (room_id, equipment_id) DO NOTHING;
        END LOOP;
    END LOOP;
END $$;

-- 9. Create some sample bookings for testing
DO $$
DECLARE
    client_id uuid;
    room_id uuid;
    treatment_id uuid;
    booking_date date := CURRENT_DATE + INTERVAL '1 day';
BEGIN
    -- Get sample IDs
    SELECT id INTO client_id FROM client_profiles WHERE email = 'sarah.johnson@email.com' LIMIT 1;
    SELECT id INTO room_id FROM rooms WHERE name = 'Serenity Suite' LIMIT 1;
    SELECT id INTO treatment_id FROM treatments WHERE name = 'Swedish Massage' LIMIT 1;
    
    -- Create a sample booking for tomorrow
    IF client_id IS NOT NULL AND room_id IS NOT NULL AND treatment_id IS NOT NULL THEN
        INSERT INTO room_bookings (
            id, room_id, client_id, treatment_id, booking_date, 
            start_time, end_time, status, created_at, updated_at
        ) VALUES (
            gen_random_uuid(), room_id, client_id, treatment_id, booking_date,
            '10:00', '11:00', 'confirmed', NOW(), NOW()
        ) ON CONFLICT (room_id, booking_date, start_time) DO NOTHING;
    END IF;
END $$;

-- Final verification
DO $$
DECLARE
    location_count int;
    room_count int;
    treatment_count int;
    client_count int;
    equipment_count int;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations;
    SELECT COUNT(*) INTO room_count FROM rooms;
    SELECT COUNT(*) INTO treatment_count FROM treatments;
    SELECT COUNT(*) INTO client_count FROM client_profiles;
    SELECT COUNT(*) INTO equipment_count FROM equipment;
    
    RAISE NOTICE 'Sample data population complete!';
    RAISE NOTICE 'Locations: %, Rooms: %, Treatments: %, Clients: %, Equipment: %', 
        location_count, room_count, treatment_count, client_count, equipment_count;
END $$;
