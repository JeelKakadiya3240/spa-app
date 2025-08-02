-- Populate Sample Data for Complete Booking System
-- This script creates all necessary sample data for testing

-- First, ensure we have locations
INSERT INTO locations (id, name, slug, city, state, zip_code, phone, email, timezone, is_active) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa', 'downtown-spa', 'New York', 'NY', '10001', '(555) 123-4567', 'downtown@spa.com', 'America/New_York', true),
('550e8400-e29b-41d4-a716-446655440002', 'Uptown Wellness', 'uptown-wellness', 'New York', 'NY', '10028', '(555) 234-5678', 'uptown@spa.com', 'America/New_York', true),
('550e8400-e29b-41d4-a716-446655440003', 'Brooklyn Heights Spa', 'brooklyn-heights', 'Brooklyn', 'NY', '11201', '(555) 345-6789', 'brooklyn@spa.com', 'America/New_York', true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    is_active = EXCLUDED.is_active;

-- Create treatment categories
INSERT INTO treatment_categories (id, name, description, color, is_active) VALUES
('cat-facial', 'Facial Treatments', 'All facial and skincare treatments', '#10B981', true),
('cat-wellness', 'Wellness Treatments', 'Relaxation and wellness treatments', '#8B5CF6', true),
('cat-laser', 'Laser Treatments', 'Laser and advanced treatments', '#EF4444', true),
('cat-body', 'Body Treatments', 'Full body treatments and therapies', '#F59E0B', true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    color = EXCLUDED.color,
    is_active = EXCLUDED.is_active;

-- Create treatments
INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
('treat-facial-basic', 'Basic Facial', 'Deep cleansing facial with extraction and moisturizing', 85.00, 60, 'cat-facial', false, null, true),
('treat-facial-deluxe', 'Deluxe Anti-Aging Facial', 'Advanced facial with red light therapy and microneedling', 150.00, 90, 'cat-facial', true, 'This treatment involves microneedling which may cause temporary redness.', true),
('treat-chemical-peel', 'Chemical Peel', 'Professional chemical peel for skin rejuvenation', 120.00, 45, 'cat-facial', true, 'Chemical peels may cause peeling and sensitivity for several days.', true),
('treat-red-light', 'Red Light Therapy', 'Full body red light therapy for wellness and recovery', 65.00, 30, 'cat-wellness', false, null, true),
('treat-sauna', 'Infrared Sauna Session', 'Relaxing infrared sauna session', 45.00, 45, 'cat-wellness', false, null, true),
('treat-laser-hair', 'Laser Hair Removal', 'Professional laser hair removal treatment', 200.00, 60, 'cat-laser', true, 'Laser treatments require patch testing and sun avoidance.', true),
('treat-laser-facial', 'Laser Facial Rejuvenation', 'Laser treatment for facial skin rejuvenation', 250.00, 75, 'cat-laser', true, 'Laser facial treatments may cause temporary redness and require aftercare.', true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    base_price = EXCLUDED.base_price,
    duration = EXCLUDED.duration,
    treatment_categories = EXCLUDED.treatment_categories,
    is_active = EXCLUDED.is_active;

-- Create room types (if not exists)
INSERT INTO room_types (id, name, description, color, icon, allows_multiple_rooms, is_active) VALUES
('rt-facial', 'Facial Room', 'Multi-purpose rooms for facial treatments', '#10B981', 'sparkles', true, true),
('rt-wellness', 'Wellness Room', 'Shared wellness space with sauna and red light bed', '#8B5CF6', 'heart', false, true),
('rt-laser', 'Laser Room', 'Dedicated room for laser treatments', '#EF4444', 'zap', false, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    color = EXCLUDED.color,
    is_active = EXCLUDED.is_active;

-- Create equipment
INSERT INTO equipment (id, name, description, category, is_portable, requires_booking, is_active) VALUES
('eq-facial-basic', 'Basic Facial Equipment', 'Standard facial bed, steamer, magnifying lamp', 'facial', false, false, true),
('eq-red-light-panel', 'Red Light Therapy Panel', 'Professional red light therapy panel', 'facial', false, false, true),
('eq-microneedle', 'Microneedling Device', 'Professional microneedling device', 'facial', true, true, true),
('eq-chemical-peel', 'Chemical Peel Kit', 'Chemical peel solutions and neutralizers', 'facial', true, false, true),
('eq-sauna', 'Infrared Sauna', 'Full infrared sauna equipment', 'wellness', false, false, true),
('eq-red-light-bed', 'Red Light Therapy Bed', 'Full-body red light therapy bed', 'wellness', false, false, true),
('eq-laser-machine', 'Professional Laser Device', 'Multi-purpose laser machine', 'laser', false, true, true),
('eq-towel-warmer', 'Towel Warmer', 'Electric towel warmer', 'comfort', true, false, true),
('eq-diffuser', 'Essential Oil Diffuser', 'Aromatherapy diffuser', 'comfort', true, false, true),
('eq-sound-system', 'Sound System', 'Bluetooth speaker system', 'comfort', true, false, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    is_portable = EXCLUDED.is_portable,
    is_active = EXCLUDED.is_active;

-- Create rooms for each location
DO $$
DECLARE
    location_record RECORD;
    room_id UUID;
BEGIN
    FOR location_record IN 
        SELECT id, name FROM locations WHERE is_active = true
    LOOP
        -- Facial Room 1
        room_id := gen_random_uuid();
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            room_id,
            'Facial Room 1',
            'Primary facial treatment room with full equipment',
            location_record.id,
            'rt-facial',
            1,
            true
        ) ON CONFLICT (location_id, name) DO NOTHING;

        -- Assign equipment to Facial Room 1
        INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
        (room_id, 'eq-facial-basic', true, 1),
        (room_id, 'eq-red-light-panel', true, 1),
        (room_id, 'eq-towel-warmer', false, 1),
        (room_id, 'eq-diffuser', false, 1),
        (room_id, 'eq-sound-system', false, 1)
        ON CONFLICT (room_id, equipment_id) DO NOTHING;

        -- Facial Room 2
        room_id := gen_random_uuid();
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            room_id,
            'Facial Room 2',
            'Secondary facial treatment room',
            location_record.id,
            'rt-facial',
            1,
            true
        ) ON CONFLICT (location_id, name) DO NOTHING;

        -- Assign equipment to Facial Room 2
        INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
        (room_id, 'eq-facial-basic', true, 1),
        (room_id, 'eq-towel-warmer', false, 1),
        (room_id, 'eq-sound-system', false, 1)
        ON CONFLICT (room_id, equipment_id) DO NOTHING;

        -- Wellness Suite
        room_id := gen_random_uuid();
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            room_id,
            'Wellness Suite',
            'Relaxation room with sauna and red light bed',
            location_record.id,
            'rt-wellness',
            1,
            true
        ) ON CONFLICT (location_id, name) DO NOTHING;

        -- Assign equipment to Wellness Suite
        INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
        (room_id, 'eq-sauna', true, 1),
        (room_id, 'eq-red-light-bed', true, 1),
        (room_id, 'eq-diffuser', false, 1),
        (room_id, 'eq-sound-system', false, 1)
        ON CONFLICT (room_id, equipment_id) DO NOTHING;

        -- Laser Treatment Room
        room_id := gen_random_uuid();
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            room_id,
            'Laser Treatment Room',
            'Specialized room for laser treatments',
            location_record.id,
            'rt-laser',
            1,
            true
        ) ON CONFLICT (location_id, name) DO NOTHING;

        -- Assign equipment to Laser Room
        INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
        (room_id, 'eq-laser-machine', true, 1),
        (room_id, 'eq-towel-warmer', false, 1),
        (room_id, 'eq-sound-system', false, 1)
        ON CONFLICT (room_id, equipment_id) DO NOTHING;

    END LOOP;
END $$;

-- Create treatment equipment requirements
INSERT INTO treatment_equipment_requirements (id, treatment_id, equipment_id, quantity_needed, is_required) VALUES
-- Basic Facial requirements
(gen_random_uuid(), 'treat-facial-basic', 'eq-facial-basic', 1, true),
(gen_random_uuid(), 'treat-facial-basic', 'eq-towel-warmer', 1, false),

-- Deluxe Facial requirements
(gen_random_uuid(), 'treat-facial-deluxe', 'eq-facial-basic', 1, true),
(gen_random_uuid(), 'treat-facial-deluxe', 'eq-red-light-panel', 1, true),
(gen_random_uuid(), 'treat-facial-deluxe', 'eq-microneedle', 1, true),

-- Chemical Peel requirements
(gen_random_uuid(), 'treat-chemical-peel', 'eq-facial-basic', 1, true),
(gen_random_uuid(), 'treat-chemical-peel', 'eq-chemical-peel', 1, true),

-- Red Light Therapy requirements
(gen_random_uuid(), 'treat-red-light', 'eq-red-light-bed', 1, true),

-- Sauna requirements
(gen_random_uuid(), 'treat-sauna', 'eq-sauna', 1, true),

-- Laser treatments requirements
(gen_random_uuid(), 'treat-laser-hair', 'eq-laser-machine', 1, true),
(gen_random_uuid(), 'treat-laser-facial', 'eq-laser-machine', 1, true)
ON CONFLICT (treatment_id, equipment_id) DO NOTHING;

-- Create treatment room requirements
INSERT INTO treatment_room_requirements (id, treatment_id, room_type_id, quantity_needed) VALUES
-- Facial treatments need facial rooms
(gen_random_uuid(), 'treat-facial-basic', 'rt-facial', 1),
(gen_random_uuid(), 'treat-facial-deluxe', 'rt-facial', 1),
(gen_random_uuid(), 'treat-chemical-peel', 'rt-facial', 1),

-- Wellness treatments need wellness room
(gen_random_uuid(), 'treat-red-light', 'rt-wellness', 1),
(gen_random_uuid(), 'treat-sauna', 'rt-wellness', 1),

-- Laser treatments need laser room
(gen_random_uuid(), 'treat-laser-hair', 'rt-laser', 1),
(gen_random_uuid(), 'treat-laser-facial', 'rt-laser', 1)
ON CONFLICT (treatment_id, room_type_id) DO NOTHING;

-- Create sample clients
INSERT INTO client_profiles (id, first_name, last_name, full_name, email, phone, membership_number, qr_code, date_of_birth, is_active, total_visits) VALUES
('client-001', 'Sarah', 'Johnson', 'Sarah Johnson', 'sarah.johnson@email.com', '(555) 111-2222', 'SPA-2024-001', 'QR-SPA-2024-001', '1985-03-15', true, 5),
('client-002', 'Michael', 'Chen', 'Michael Chen', 'michael.chen@email.com', '(555) 333-4444', 'SPA-2024-002', 'QR-SPA-2024-002', '1990-07-22', true, 3),
('client-003', 'Emily', 'Rodriguez', 'Emily Rodriguez', 'emily.rodriguez@email.com', '(555) 555-6666', 'SPA-2024-003', 'QR-SPA-2024-003', '1988-11-08', true, 8),
('client-004', 'David', 'Thompson', 'David Thompson', 'david.thompson@email.com', '(555) 777-8888', 'SPA-2024-004', 'QR-SPA-2024-004', '1992-01-30', true, 2),
('client-005', 'Jessica', 'Williams', 'Jessica Williams', 'jessica.williams@email.com', '(555) 999-0000', 'SPA-2024-005', 'QR-SPA-2024-005', '1987-09-12', true, 12)
ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    is_active = EXCLUDED.is_active;

-- Verify the setup
SELECT 'Locations' as table_name, count(*) as count FROM locations WHERE is_active = true
UNION ALL
SELECT 'Treatments' as table_name, count(*) as count FROM treatments WHERE is_active = true
UNION ALL
SELECT 'Room Types' as table_name, count(*) as count FROM room_types WHERE is_active = true
UNION ALL
SELECT 'Equipment' as table_name, count(*) as count FROM equipment WHERE is_active = true
UNION ALL
SELECT 'Rooms' as table_name, count(*) as count FROM rooms WHERE is_active = true
UNION ALL
SELECT 'Clients' as table_name, count(*) as count FROM client_profiles WHERE is_active = true
UNION ALL
SELECT 'Treatment Equipment Requirements' as table_name, count(*) as count FROM treatment_equipment_requirements
UNION ALL
SELECT 'Treatment Room Requirements' as table_name, count(*) as count FROM treatment_room_requirements;
