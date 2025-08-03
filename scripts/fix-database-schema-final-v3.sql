-- Complete Database Schema Fix with Proper Foreign Key Handling
-- This script ensures all tables match the actual schema and populates with non-duplicate sample data

-- Disable foreign key checks temporarily to allow clean deletion
SET session_replication_role = replica;

-- First, let's clean up any existing data in the correct order (child tables first)
DELETE FROM stock_adjustments;
DELETE FROM product_inventory;
DELETE FROM product_transactions;
DELETE FROM package_purchases;
DELETE FROM package_sessions;
DELETE FROM packages;
DELETE FROM product_categories;
DELETE FROM products;
DELETE FROM treatment_equipment_requirements;
DELETE FROM room_equipment;
DELETE FROM appointment_treatments;
DELETE FROM room_bookings;
DELETE FROM appointments;
DELETE FROM client_profiles;
DELETE FROM rooms;
DELETE FROM room_types;
DELETE FROM equipment;
DELETE FROM treatment_location_settings;
DELETE FROM treatment_addon_associations;
DELETE FROM treatments;
DELETE FROM locations;
DELETE FROM users;
DELETE FROM promotions;

-- Re-enable foreign key checks
SET session_replication_role = DEFAULT;

-- Reset sequences if they exist
DO $$ 
BEGIN
    -- Reset any sequences that might exist
    PERFORM setval(pg_get_serial_sequence('locations', 'id'), 1, false) WHERE pg_get_serial_sequence('locations', 'id') IS NOT NULL;
    PERFORM setval(pg_get_serial_sequence('treatments', 'id'), 1, false) WHERE pg_get_serial_sequence('treatments', 'id') IS NOT NULL;
    PERFORM setval(pg_get_serial_sequence('client_profiles', 'id'), 1, false) WHERE pg_get_serial_sequence('client_profiles', 'id') IS NOT NULL;
EXCEPTION WHEN OTHERS THEN
    -- Ignore errors if sequences don't exist
    NULL;
END $$;

-- Insert Locations (with required timezone field)
INSERT INTO locations (id, name, address, city, state, zip_code, phone, email, timezone, slug, description, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Downtown Spa', '123 Main Street', 'New York', 'NY', '10001', '(212) 555-0101', 'downtown@jsospa.com', 'America/New_York', 'downtown-spa', 'Our flagship location in the heart of Manhattan', true, now(), now()),
(gen_random_uuid(), 'Uptown Wellness', '456 Park Avenue', 'New York', 'NY', '10021', '(212) 555-0102', 'uptown@jsospa.com', 'America/New_York', 'uptown-wellness', 'Luxury wellness center on the Upper East Side', true, now(), now()),
(gen_random_uuid(), 'Brooklyn Heights', '789 Brooklyn Heights Promenade', 'Brooklyn', 'NY', '11201', '(718) 555-0103', 'brooklyn@jsospa.com', 'America/New_York', 'brooklyn-heights', 'Scenic spa with Manhattan skyline views', true, now(), now()),
(gen_random_uuid(), 'Queens Garden', '321 Northern Boulevard', 'Queens', 'NY', '11354', '(718) 555-0104', 'queens@jsospa.com', 'America/New_York', 'queens-garden', 'Tranquil garden spa in Queens', true, now(), now()),
(gen_random_uuid(), 'Westchester Retreat', '654 Central Avenue', 'White Plains', 'NY', '10601', '(914) 555-0105', 'westchester@jsospa.com', 'America/New_York', 'westchester-retreat', 'Peaceful retreat in Westchester County', true, now(), now());

-- Insert Room Types
INSERT INTO room_types (id, name, description, color, icon, allows_multiple_rooms, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Treatment Room', 'Private rooms for individual treatments', '#3B82F6', 'bed', false, true, now(), now()),
(gen_random_uuid(), 'Massage Room', 'Specialized rooms for massage therapy', '#10B981', 'hand', false, true, now(), now()),
(gen_random_uuid(), 'Facial Room', 'Dedicated rooms for facial treatments', '#F59E0B', 'sparkles', false, true, now(), now()),
(gen_random_uuid(), 'Consultation Room', 'Private rooms for client consultations', '#8B5CF6', 'user-check', false, true, now(), now()),
(gen_random_uuid(), 'Group Room', 'Large rooms for group sessions', '#EF4444', 'users', true, true, now(), now()),
(gen_random_uuid(), 'Relaxation Lounge', 'Common areas for relaxation', '#06B6D4', 'coffee', true, true, now(), now());

-- Insert Equipment
INSERT INTO equipment (id, name, description, category, is_portable, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Massage Table', 'Professional adjustable massage table', 'Furniture', false, true, now(), now()),
(gen_random_uuid(), 'Facial Steamer', 'Professional facial steaming equipment', 'Skincare', true, true, now(), now()),
(gen_random_uuid(), 'Hot Stone Warmer', 'Electric warmer for hot stone therapy', 'Massage', true, true, now(), now()),
(gen_random_uuid(), 'LED Light Therapy', 'Professional LED light therapy device', 'Technology', true, true, now(), now()),
(gen_random_uuid(), 'Ultrasonic Cleaner', 'Ultrasonic cleaning device for tools', 'Cleaning', true, true, now(), now()),
(gen_random_uuid(), 'Aromatherapy Diffuser', 'Essential oil diffusion system', 'Aromatherapy', true, true, now(), now()),
(gen_random_uuid(), 'Heated Towel Cabinet', 'Cabinet for warming towels', 'Furniture', false, true, now(), now()),
(gen_random_uuid(), 'Microdermabrasion Machine', 'Professional microdermabrasion equipment', 'Skincare', false, true, now(), now()),
(gen_random_uuid(), 'Sound System', 'Bluetooth-enabled sound system', 'Audio', true, true, now(), now()),
(gen_random_uuid(), 'Air Purifier', 'HEPA air filtration system', 'Environmental', true, true, now(), now()),
(gen_random_uuid(), 'Reflexology Chair', 'Specialized chair for foot treatments', 'Furniture', false, true, now(), now()),
(gen_random_uuid(), 'Wax Warmer', 'Professional wax heating system', 'Hair Removal', true, true, now(), now()),
(gen_random_uuid(), 'Paraffin Bath', 'Heated paraffin wax bath', 'Hand Care', true, true, now(), now()),
(gen_random_uuid(), 'Magnifying Lamp', 'LED magnifying lamp for detailed work', 'Lighting', true, true, now(), now()),
(gen_random_uuid(), 'Treatment Cart', 'Mobile cart for treatment supplies', 'Storage', true, true, now(), now());

-- Insert Treatments
INSERT INTO treatments (id, name, description, duration, base_price, category, treatment_categories, consent_required, consent_text, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Swedish Massage', 'Classic relaxation massage with long, flowing strokes', 60, 120.00, 'Massage', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Deep Tissue Massage', 'Therapeutic massage targeting deep muscle layers', 90, 160.00, 'Massage', gen_random_uuid(), true, 'This treatment may cause temporary discomfort. Please inform your therapist of any pain or discomfort.', true, now(), now()),
(gen_random_uuid(), 'Hot Stone Massage', 'Relaxing massage using heated volcanic stones', 75, 145.00, 'Massage', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Prenatal Massage', 'Gentle massage designed for expecting mothers', 60, 130.00, 'Massage', gen_random_uuid(), true, 'This treatment is designed for pregnant clients. Please confirm pregnancy stage and any complications.', true, now(), now()),
(gen_random_uuid(), 'European Facial', 'Classic facial with cleansing, exfoliation, and moisturizing', 60, 95.00, 'Facial', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Anti-Aging Facial', 'Advanced facial targeting signs of aging', 75, 125.00, 'Facial', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Acne Treatment Facial', 'Specialized facial for acne-prone skin', 60, 110.00, 'Facial', gen_random_uuid(), true, 'This treatment may cause temporary redness or sensitivity. Please inform us of any skin allergies.', true, now(), now()),
(gen_random_uuid(), 'Hydrating Facial', 'Intensive moisturizing facial for dry skin', 60, 100.00, 'Facial', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Microdermabrasion', 'Exfoliating treatment for skin renewal', 45, 85.00, 'Skincare', gen_random_uuid(), true, 'This treatment involves skin exfoliation. Please inform us of any skin sensitivities or recent sun exposure.', true, now(), now()),
(gen_random_uuid(), 'Chemical Peel', 'Professional chemical exfoliation treatment', 30, 75.00, 'Skincare', gen_random_uuid(), true, 'This treatment may cause peeling and sensitivity. Please follow all aftercare instructions.', true, now(), now()),
(gen_random_uuid(), 'Body Wrap', 'Detoxifying and moisturizing full-body treatment', 90, 140.00, 'Body', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Salt Scrub', 'Exfoliating body treatment with sea salt', 45, 80.00, 'Body', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Reflexology', 'Therapeutic foot massage targeting pressure points', 45, 70.00, 'Massage', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Aromatherapy Massage', 'Relaxing massage with essential oils', 60, 125.00, 'Massage', gen_random_uuid(), true, 'Please inform us of any allergies to essential oils or fragrances.', true, now(), now()),
(gen_random_uuid(), 'Couples Massage', 'Side-by-side massage for two people', 60, 240.00, 'Massage', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Express Facial', 'Quick refreshing facial treatment', 30, 65.00, 'Facial', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Eyebrow Shaping', 'Professional eyebrow waxing and shaping', 15, 35.00, 'Hair Removal', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Full Leg Wax', 'Complete leg hair removal treatment', 45, 85.00, 'Hair Removal', gen_random_uuid(), true, 'Please ensure hair is at least 1/4 inch long. Avoid sun exposure before and after treatment.', true, now(), now()),
(gen_random_uuid(), 'Manicure', 'Complete nail care and polish application', 30, 45.00, 'Nail Care', gen_random_uuid(), false, null, true, now(), now()),
(gen_random_uuid(), 'Pedicure', 'Complete foot and nail care treatment', 45, 55.00, 'Nail Care', gen_random_uuid(), false, null, true, now(), now());

-- Insert Client Profiles with unique data
INSERT INTO client_profiles (
    id, email, phone, first_name, last_name, full_name, membership_number, qr_code,
    date_of_birth, address, city, state, zip_code, emergency_contact_name, emergency_contact_phone,
    medical_conditions, allergies, medications, marketing_consent, notes, membership_type,
    total_spent, preferred_therapist, total_visits, is_active, created_at, updated_at
) VALUES
(gen_random_uuid(), 'sarah.johnson@email.com', '(555) 101-1001', 'Sarah', 'Johnson', 'Sarah Johnson', 'SPA-001', 'QR-SPA-001', '1985-03-15', '123 Oak Street', 'New York', 'NY', '10001', 'Mike Johnson', '(555) 101-1002', null, 'Shellfish', null, true, 'Prefers morning appointments', 'premium', 450.00, 'Lisa', 3, true, now(), now()),
(gen_random_uuid(), 'michael.chen@email.com', '(555) 102-1003', 'Michael', 'Chen', 'Michael Chen', 'SPA-002', 'QR-SPA-002', '1990-07-22', '456 Pine Avenue', 'Brooklyn', 'NY', '11201', 'Jenny Chen', '(555) 102-1004', 'Hypertension', null, 'Lisinopril', false, 'Prefers deep tissue massage', 'standard', 320.00, 'Maria', 2, true, now(), now()),
(gen_random_uuid(), 'emily.davis@email.com', '(555) 103-1005', 'Emily', 'Davis', 'Emily Davis', 'SPA-003', 'QR-SPA-003', '1988-11-08', '789 Maple Drive', 'Queens', 'NY', '11354', 'John Davis', '(555) 103-1006', null, 'Latex, Fragrances', null, true, 'Sensitive skin, prefers gentle treatments', 'premium', 680.00, 'Anna', 5, true, now(), now()),
(gen_random_uuid(), 'david.wilson@email.com', '(555) 104-1007', 'David', 'Wilson', 'David Wilson', 'SPA-004', 'QR-SPA-004', '1982-05-30', '321 Elm Street', 'White Plains', 'NY', '10601', 'Susan Wilson', '(555) 104-1008', 'Diabetes Type 2', null, 'Metformin', true, 'Regular client, books monthly', 'vip', 1250.00, 'Lisa', 8, true, now(), now()),
(gen_random_uuid(), 'jessica.brown@email.com', '(555) 105-1009', 'Jessica', 'Brown', 'Jessica Brown', 'SPA-005', 'QR-SPA-005', '1993-09-12', '654 Cedar Lane', 'New York', 'NY', '10021', 'Mark Brown', '(555) 105-1010', null, null, null, false, 'First-time client', 'standard', 95.00, null, 1, true, now(), now()),
(gen_random_uuid(), 'robert.garcia@email.com', '(555) 106-1011', 'Robert', 'Garcia', 'Robert Garcia', 'SPA-006', 'QR-SPA-006', '1975-12-03', '987 Birch Road', 'Brooklyn', 'NY', '11201', 'Maria Garcia', '(555) 106-1012', 'Arthritis', 'Aspirin', 'Ibuprofen', true, 'Prefers heated treatments', 'premium', 540.00, 'Maria', 4, true, now(), now()),
(gen_random_uuid(), 'amanda.taylor@email.com', '(555) 107-1013', 'Amanda', 'Taylor', 'Amanda Taylor', 'SPA-007', 'QR-SPA-007', '1991-04-18', '147 Spruce Street', 'Queens', 'NY', '11354', 'Tom Taylor', '(555) 107-1014', null, 'Peanuts', null, true, 'Loves aromatherapy treatments', 'standard', 280.00, 'Anna', 2, true, now(), now()),
(gen_random_uuid(), 'christopher.lee@email.com', '(555) 108-1015', 'Christopher', 'Lee', 'Christopher Lee', 'SPA-008', 'QR-SPA-008', '1987-08-25', '258 Willow Avenue', 'White Plains', 'NY', '10601', 'Linda Lee', '(555) 108-1016', 'Asthma', null, 'Albuterol inhaler', false, 'Avoid strong fragrances', 'standard', 160.00, 'Lisa', 1, true, now(), now()),
(gen_random_uuid(), 'michelle.martinez@email.com', '(555) 109-1017', 'Michelle', 'Martinez', 'Michelle Martinez', 'SPA-009', 'QR-SPA-009', '1989-01-14', '369 Poplar Drive', 'New York', 'NY', '10001', 'Carlos Martinez', '(555) 109-1018', null, null, 'Birth control', true, 'Regular facial client', 'premium', 420.00, 'Anna', 4, true, now(), now()),
(gen_random_uuid(), 'james.anderson@email.com', '(555) 110-1019', 'James', 'Anderson', 'James Anderson', 'SPA-010', 'QR-SPA-010', '1984-06-07', '741 Hickory Lane', 'Brooklyn', 'NY', '11201', 'Patricia Anderson', '(555) 110-1020', 'High cholesterol', null, 'Statin', true, 'Prefers weekend appointments', 'vip', 890.00, 'Maria', 6, true, now(), now()),
(gen_random_uuid(), 'lisa.thompson@email.com', '(555) 111-1021', 'Lisa', 'Thompson', 'Lisa Thompson', 'SPA-011', 'QR-SPA-011', '1992-10-29', '852 Ash Street', 'Queens', 'NY', '11354', 'Steve Thompson', '(555) 111-1022', null, 'Nickel', null, false, 'Jewelry allergies', 'standard', 125.00, 'Lisa', 1, true, now(), now()),
(gen_random_uuid(), 'kevin.white@email.com', '(555) 112-1023', 'Kevin', 'White', 'Kevin White', 'SPA-012', 'QR-SPA-012', '1986-02-16', '963 Beech Road', 'White Plains', 'NY', '10601', 'Nancy White', '(555) 112-1024', 'Migraines', 'Bright lights', 'Sumatriptan', true, 'Prefers dim lighting', 'premium', 380.00, 'Anna', 3, true, now(), now()),
(gen_random_uuid(), 'stephanie.harris@email.com', '(555) 113-1025', 'Stephanie', 'Harris', 'Stephanie Harris', 'SPA-013', 'QR-SPA-013', '1994-07-11', '159 Chestnut Avenue', 'New York', 'NY', '10021', 'Brian Harris', '(555) 113-1026', null, null, null, true, 'New client referral', 'standard', 0.00, null, 0, true, now(), now()),
(gen_random_uuid(), 'daniel.clark@email.com', '(555) 114-1027', 'Daniel', 'Clark', 'Daniel Clark', 'SPA-014', 'QR-SPA-014', '1981-12-20', '357 Walnut Drive', 'Brooklyn', 'NY', '11201', 'Helen Clark', '(555) 114-1028', 'Back injury', null, 'Physical therapy', false, 'Requires gentle pressure', 'standard', 240.00, 'Maria', 2, true, now(), now()),
(gen_random_uuid(), 'rachel.lewis@email.com', '(555) 115-1029', 'Rachel', 'Lewis', 'Rachel Lewis', 'SPA-015', 'QR-SPA-015', '1990-05-04', '468 Sycamore Lane', 'Queens', 'NY', '11354', 'Paul Lewis', '(555) 115-1030', null, 'Coconut oil', null, true, 'Prefers oil-free products', 'premium', 310.00, 'Anna', 2, true, now(), now()),
(gen_random_uuid(), 'matthew.walker@email.com', '(555) 116-1031', 'Matthew', 'Walker', 'Matthew Walker', 'SPA-016', 'QR-SPA-016', '1988-09-17', '579 Magnolia Street', 'White Plains', 'NY', '10601', 'Carol Walker', '(555) 116-1032', null, null, 'Vitamins', true, 'Athlete, prefers sports massage', 'vip', 720.00, 'Lisa', 5, true, now(), now()),
(gen_random_uuid(), 'nicole.hall@email.com', '(555) 117-1033', 'Nicole', 'Hall', 'Nicole Hall', 'SPA-017', 'QR-SPA-017', '1995-03-28', '680 Dogwood Road', 'New York', 'NY', '10001', 'Richard Hall', '(555) 117-1034', 'Pregnancy', null, 'Prenatal vitamins', true, 'Expecting, due in 3 months', 'standard', 130.00, 'Anna', 1, true, now(), now());

-- Create some rooms for each location
DO $$
DECLARE
    loc_record RECORD;
    treatment_room_type_id UUID;
    massage_room_type_id UUID;
    facial_room_type_id UUID;
BEGIN
    -- Get room type IDs
    SELECT id INTO treatment_room_type_id FROM room_types WHERE name = 'Treatment Room' LIMIT 1;
    SELECT id INTO massage_room_type_id FROM room_types WHERE name = 'Massage Room' LIMIT 1;
    SELECT id INTO facial_room_type_id FROM room_types WHERE name = 'Facial Room' LIMIT 1;
    
    -- Create rooms for each location
    FOR loc_record IN SELECT id, name FROM locations LOOP
        -- Treatment rooms
        INSERT INTO rooms (id, location_id, room_type_id, name, description, capacity, is_active, created_at, updated_at) VALUES
        (gen_random_uuid(), loc_record.id, treatment_room_type_id, 'Treatment Room 1', 'Private treatment room with adjustable lighting', 1, true, now(), now()),
        (gen_random_uuid(), loc_record.id, treatment_room_type_id, 'Treatment Room 2', 'Spacious treatment room with garden view', 1, true, now(), now());
        
        -- Massage rooms
        INSERT INTO rooms (id, location_id, room_type_id, name, description, capacity, is_active, created_at, updated_at) VALUES
        (gen_random_uuid(), loc_record.id, massage_room_type_id, 'Massage Room A', 'Quiet massage room with heated floors', 1, true, now(), now()),
        (gen_random_uuid(), loc_record.id, massage_room_type_id, 'Massage Room B', 'Premium massage room with sound system', 1, true, now(), now());
        
        -- Facial room
        INSERT INTO rooms (id, location_id, room_type_id, name, description, capacity, is_active, created_at, updated_at) VALUES
        (gen_random_uuid(), loc_record.id, facial_room_type_id, 'Facial Suite', 'Dedicated facial room with specialized equipment', 1, true, now(), now());
    END LOOP;
END $$;

-- Create some sample appointments
DO $$
DECLARE
    client_ids UUID[];
    location_ids UUID[];
    i INTEGER;
BEGIN
    -- Get some client and location IDs
    SELECT ARRAY(SELECT id FROM client_profiles LIMIT 10) INTO client_ids;
    SELECT ARRAY(SELECT id FROM locations LIMIT 5) INTO location_ids;
    
    -- Create appointments for the next few days
    FOR i IN 1..15 LOOP
        INSERT INTO appointments (
            id, client_id, location_id, appointment_date, appointment_time,
            status, total_amount, payment_method, payment_status, notes,
            created_at, updated_at
        ) VALUES (
            gen_random_uuid(),
            client_ids[((i-1) % array_length(client_ids, 1)) + 1],
            location_ids[((i-1) % array_length(location_ids, 1)) + 1],
            CURRENT_DATE + (i % 7),
            ('09:00:00'::time + (i * interval '30 minutes')),
            CASE 
                WHEN i % 4 = 0 THEN 'completed'
                WHEN i % 4 = 1 THEN 'confirmed'
                WHEN i % 4 = 2 THEN 'scheduled'
                ELSE 'in_progress'
            END,
            75.00 + (i * 15.00),
            CASE WHEN i % 3 = 0 THEN 'cash' WHEN i % 3 = 1 THEN 'card' ELSE 'online' END,
            CASE WHEN i % 4 = 0 THEN 'paid' ELSE 'pending' END,
            'Sample appointment ' || i,
            now() - (i || ' hours')::interval,
            now()
        );
    END LOOP;
END $$;

-- Create some sample room bookings
DO $$
DECLARE
    room_ids UUID[];
    client_ids UUID[];
    i INTEGER;
BEGIN
    -- Get some room and client IDs
    SELECT ARRAY(SELECT id FROM rooms LIMIT 10) INTO room_ids;
    SELECT ARRAY(SELECT id FROM client_profiles LIMIT 10) INTO client_ids;
    
    -- Create room bookings
    FOR i IN 1..20 LOOP
        INSERT INTO room_bookings (
            id, room_id, client_id, title, description, start_time, end_time,
            booking_type, status, notes, created_at, updated_at
        ) VALUES (
            gen_random_uuid(),
            room_ids[((i-1) % array_length(room_ids, 1)) + 1],
            client_ids[((i-1) % array_length(client_ids, 1)) + 1],
            'Treatment Session ' || i,
            'Scheduled treatment session',
            now() + (i || ' hours')::interval,
            now() + (i || ' hours')::interval + interval '1 hour',
            CASE WHEN i % 3 = 0 THEN 'treatment' WHEN i % 3 = 1 THEN 'consultation' ELSE 'maintenance' END,
            CASE WHEN i % 4 = 0 THEN 'confirmed' WHEN i % 4 = 1 THEN 'pending' ELSE 'completed' END,
            'Sample booking ' || i,
            now(),
            now()
        );
    END LOOP;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_client_profiles_email ON client_profiles(email);
CREATE INDEX IF NOT EXISTS idx_client_profiles_phone ON client_profiles(phone);
CREATE INDEX IF NOT EXISTS idx_client_profiles_membership_number ON client_profiles(membership_number);
CREATE INDEX IF NOT EXISTS idx_client_profiles_is_active ON client_profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_client_id ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_location_id ON appointments(location_id);
CREATE INDEX IF NOT EXISTS idx_room_bookings_start_time ON room_bookings(start_time);
CREATE INDEX IF NOT EXISTS idx_room_bookings_room_id ON room_bookings(room_id);
CREATE INDEX IF NOT EXISTS idx_rooms_location_id ON rooms(location_id);
CREATE INDEX IF NOT EXISTS idx_locations_slug ON locations(slug);
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(category);

-- Verify the data was inserted correctly
DO $$
DECLARE
    location_count INTEGER;
    treatment_count INTEGER;
    client_count INTEGER;
    room_count INTEGER;
    appointment_count INTEGER;
    booking_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations;
    SELECT COUNT(*) INTO treatment_count FROM treatments;
    SELECT COUNT(*) INTO client_count FROM client_profiles;
    SELECT COUNT(*) INTO room_count FROM rooms;
    SELECT COUNT(*) INTO appointment_count FROM appointments;
    SELECT COUNT(*) INTO booking_count FROM room_bookings;
    
    RAISE NOTICE 'Database populated successfully:';
    RAISE NOTICE '- Locations: %', location_count;
    RAISE NOTICE '- Treatments: %', treatment_count;
    RAISE NOTICE '- Clients: %', client_count;
    RAISE NOTICE '- Rooms: %', room_count;
    RAISE NOTICE '- Appointments: %', appointment_count;
    RAISE NOTICE '- Room Bookings: %', booking_count;
END $$;
