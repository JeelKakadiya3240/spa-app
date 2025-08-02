-- Complete sample data population script
-- This script will populate all necessary tables for the booking system to work

-- First, let's ensure we have locations
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, timezone, is_active) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa & Wellness', 'downtown-spa', '123 Main Street', 'New York', 'NY', '10001', '555-0101', 'downtown@spa.com', 'America/New_York', true),
('550e8400-e29b-41d4-a716-446655440002', 'Westside Wellness Center', 'westside-wellness', '456 Oak Avenue', 'Los Angeles', 'CA', '90210', '555-0102', 'westside@spa.com', 'America/Los_Angeles', true),
('550e8400-e29b-41d4-a716-446655440003', 'Midtown Medical Spa', 'midtown-medical', '789 Pine Street', 'Chicago', 'IL', '60601', '555-0103', 'midtown@spa.com', 'America/Chicago', true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    address = EXCLUDED.address,
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    zip_code = EXCLUDED.zip_code,
    phone = EXCLUDED.phone,
    email = EXCLUDED.email,
    timezone = EXCLUDED.timezone,
    is_active = EXCLUDED.is_active;

-- Add treatment categories
INSERT INTO treatment_categories (id, name, description, color, is_active) VALUES
('550e8400-e29b-41d4-a716-446655441001', 'Facial Treatments', 'Professional facial treatments and skincare services', '#10B981', true),
('550e8400-e29b-41d4-a716-446655441002', 'Body Treatments', 'Relaxing and therapeutic body treatments', '#8B5CF6', true),
('550e8400-e29b-41d4-a716-446655441003', 'Laser Treatments', 'Advanced laser therapy and treatments', '#EF4444', true),
('550e8400-e29b-41d4-a716-446655441004', 'Wellness Services', 'Holistic wellness and relaxation services', '#F59E0B', true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    color = EXCLUDED.color,
    is_active = EXCLUDED.is_active;

-- Add treatments
INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active) VALUES
('550e8400-e29b-41d4-a716-446655442001', 'Classic European Facial', 'A rejuvenating facial treatment with deep cleansing, exfoliation, and moisturizing', 85.00, 60, '550e8400-e29b-41d4-a716-446655441001', false, null, true),
('550e8400-e29b-41d4-a716-446655442002', 'HydraFacial Treatment', 'Advanced facial treatment with instant results using patented technology', 150.00, 75, '550e8400-e29b-41d4-a716-446655441001', false, null, true),
('550e8400-e29b-41d4-a716-446655442003', 'Microneedling Session', 'Professional microneedling treatment for skin rejuvenation', 200.00, 90, '550e8400-e29b-41d4-a716-446655441001', true, 'This treatment may cause temporary redness and requires 24-48 hours of recovery time.', true),
('550e8400-e29b-41d4-a716-446655442004', 'Chemical Peel - Light', 'Gentle chemical peel for improved skin texture and tone', 120.00, 45, '550e8400-e29b-41d4-a716-446655441001', true, 'Skin may peel for 3-7 days following treatment. Sun protection is essential.', true),
('550e8400-e29b-41d4-a716-446655442005', 'Red Light Therapy', 'Therapeutic red light treatment for anti-aging and healing', 75.00, 30, '550e8400-e29b-41d4-a716-446655441004', false, null, true),
('550e8400-e29b-41d4-a716-446655442006', 'Full Body Massage', 'Relaxing full body massage therapy', 110.00, 60, '550e8400-e29b-41d4-a716-446655441002', false, null, true),
('550e8400-e29b-41d4-a716-446655442007', 'Laser Hair Removal - Small Area', 'Laser hair removal for small areas (upper lip, chin, underarms)', 75.00, 15, '550e8400-e29b-41d4-a716-446655441003', true, 'Multiple sessions required. Avoid sun exposure before and after treatment.', true),
('550e8400-e29b-41d4-a716-446655442008', 'Laser Hair Removal - Large Area', 'Laser hair removal for large areas (legs, back, chest)', 200.00, 45, '550e8400-e29b-41d4-a716-446655441003', true, 'Multiple sessions required. Avoid sun exposure before and after treatment.', true),
('550e8400-e29b-41d4-a716-446655442009', 'Infrared Sauna Session', 'Relaxing infrared sauna session for detoxification', 40.00, 30, '550e8400-e29b-41d4-a716-446655441004', false, null, true),
('550e8400-e29b-41d4-a716-446655442010', 'Cryotherapy Session', 'Whole body cryotherapy for recovery and wellness', 60.00, 15, '550e8400-e29b-41d4-a716-446655441004', true, 'Not suitable for pregnant women or those with certain medical conditions.', true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    base_price = EXCLUDED.base_price,
    duration = EXCLUDED.duration,
    treatment_categories = EXCLUDED.treatment_categories,
    consent_required = EXCLUDED.consent_required,
    consent_text = EXCLUDED.consent_text,
    is_active = EXCLUDED.is_active;

-- Add room types
INSERT INTO room_types (id, name, description, color, icon, allows_multiple_rooms, is_active) VALUES
('550e8400-e29b-41d4-a716-446655443001', 'Facial Room', 'Multi-purpose rooms for facial treatments and skin care', '#10B981', 'sparkles', true, true),
('550e8400-e29b-41d4-a716-446655443002', 'Wellness Room', 'Shared wellness space with sauna and relaxation equipment', '#8B5CF6', 'heart', false, true),
('550e8400-e29b-41d4-a716-446655443003', 'Laser Room', 'Specialized room for laser treatments with safety equipment', '#EF4444', 'zap', false, true),
('550e8400-e29b-41d4-a716-446655443004', 'Massage Room', 'Quiet rooms designed for massage and body treatments', '#F59E0B', 'hand', true, true),
('550e8400-e29b-41d4-a716-446655443005', 'Consultation Room', 'Private rooms for client consultations and assessments', '#6B7280', 'users', true, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    color = EXCLUDED.color,
    icon = EXCLUDED.icon,
    allows_multiple_rooms = EXCLUDED.allows_multiple_rooms,
    is_active = EXCLUDED.is_active;

-- Add equipment
INSERT INTO equipment (id, name, description, category, is_portable, is_active, requires_booking) VALUES
('550e8400-e29b-41d4-a716-446655444001', 'Basic Facial Equipment', 'Standard facial bed, steamer, magnifying lamp', 'facial', false, true, false),
('550e8400-e29b-41d4-a716-446655444002', 'Red Light Therapy Panel', 'LED red light therapy panel for anti-aging treatments', 'facial', false, true, false),
('550e8400-e29b-41d4-a716-446655444003', 'Microneedling Device', 'Professional microneedling pen with sterile cartridges', 'facial', true, true, true),
('550e8400-e29b-41d4-a716-446655444004', 'Chemical Peel Kit', 'Professional chemical peel solutions and neutralizers', 'facial', true, true, false),
('550e8400-e29b-41d4-a716-446655444005', 'HydraFacial Machine', 'Patented HydraFacial treatment device', 'facial', false, true, true),
('550e8400-e29b-41d4-a716-446655444006', 'Infrared Sauna', 'Full-size infrared sauna with temperature controls', 'wellness', false, true, false),
('550e8400-e29b-41d4-a716-446655444007', 'Red Light Bed', 'Full-body red light therapy bed', 'wellness', false, true, false),
('550e8400-e29b-41d4-a716-446655444008', 'Laser Machine - Diode', 'Professional diode laser for hair removal', 'laser', false, true, false),
('550e8400-e29b-41d4-a716-446655444009', 'Massage Table', 'Professional massage table with heating', 'massage', false, true, false),
('550e8400-e29b-41d4-a716-446655444010', 'Sound System', 'Bluetooth speaker system for ambient music', 'comfort', true, true, false)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    is_portable = EXCLUDED.is_portable,
    is_active = EXCLUDED.is_active,
    requires_booking = EXCLUDED.requires_booking;

-- Add rooms for each location
DO $$
DECLARE
    location_record RECORD;
    facial_room_type_id UUID := '550e8400-e29b-41d4-a716-446655443001';
    wellness_room_type_id UUID := '550e8400-e29b-41d4-a716-446655443002';
    laser_room_type_id UUID := '550e8400-e29b-41d4-a716-446655443003';
    massage_room_type_id UUID := '550e8400-e29b-41d4-a716-446655443004';
    consultation_room_type_id UUID := '550e8400-e29b-41d4-a716-446655443005';
BEGIN
    FOR location_record IN 
        SELECT id, name FROM locations WHERE is_active = true
    LOOP
        -- Create facial rooms
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active) VALUES
        (gen_random_uuid(), 'Facial Room 1', 'Primary facial treatment room with full equipment', location_record.id, facial_room_type_id, 1, true),
        (gen_random_uuid(), 'Facial Room 2', 'Secondary facial treatment room', location_record.id, facial_room_type_id, 1, true)
        ON CONFLICT (location_id, name) DO NOTHING;

        -- Create wellness room
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active) VALUES
        (gen_random_uuid(), 'Wellness Suite', 'Relaxation room with sauna and red light bed', location_record.id, wellness_room_type_id, 1, true)
        ON CONFLICT (location_id, name) DO NOTHING;

        -- Create laser room
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active) VALUES
        (gen_random_uuid(), 'Laser Treatment Room', 'Specialized laser treatment room', location_record.id, laser_room_type_id, 1, true)
        ON CONFLICT (location_id, name) DO NOTHING;

        -- Create massage rooms
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active) VALUES
        (gen_random_uuid(), 'Massage Room 1', 'Quiet massage therapy room', location_record.id, massage_room_type_id, 1, true),
        (gen_random_uuid(), 'Massage Room 2', 'Quiet massage therapy room', location_record.id, massage_room_type_id, 1, true)
        ON CONFLICT (location_id, name) DO NOTHING;

        -- Create consultation room
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active) VALUES
        (gen_random_uuid(), 'Consultation Room', 'Private consultation space', location_record.id, consultation_room_type_id, 2, true)
        ON CONFLICT (location_id, name) DO NOTHING;
    END LOOP;
END $$;

-- Assign equipment to rooms
INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity)
SELECT 
    r.id as room_id,
    e.id as equipment_id,
    CASE 
        WHEN e.name LIKE '%Facial Equipment%' OR e.name LIKE '%Red Light Panel%' THEN true
        ELSE false
    END as is_built_in,
    1 as quantity
FROM rooms r
CROSS JOIN equipment e
WHERE 
    (r.room_type_id = '550e8400-e29b-41d4-a716-446655443001' AND e.category IN ('facial', 'comfort')) OR  -- Facial rooms get facial equipment
    (r.room_type_id = '550e8400-e29b-41d4-a716-446655443002' AND e.category IN ('wellness', 'comfort')) OR  -- Wellness rooms get wellness equipment
    (r.room_type_id = '550e8400-e29b-41d4-a716-446655443003' AND e.category IN ('laser', 'comfort')) OR    -- Laser rooms get laser equipment
    (r.room_type_id = '550e8400-e29b-41d4-a716-446655443004' AND e.category IN ('massage', 'comfort'))     -- Massage rooms get massage equipment
ON CONFLICT (room_id, equipment_id) DO NOTHING;

-- Add treatment equipment requirements
INSERT INTO treatment_equipment_requirements (treatment_id, equipment_id, is_required, quantity_needed)
SELECT t.id, e.id, true, 1
FROM treatments t
CROSS JOIN equipment e
WHERE 
    (t.name LIKE '%Facial%' AND e.category = 'facial') OR
    (t.name LIKE '%HydraFacial%' AND e.name LIKE '%HydraFacial%') OR
    (t.name LIKE '%Microneedling%' AND e.name LIKE '%Microneedling%') OR
    (t.name LIKE '%Chemical Peel%' AND e.name LIKE '%Chemical Peel%') OR
    (t.name LIKE '%Red Light%' AND e.name LIKE '%Red Light%') OR
    (t.name LIKE '%Massage%' AND e.category = 'massage') OR
    (t.name LIKE '%Laser%' AND e.category = 'laser') OR
    (t.name LIKE '%Sauna%' AND e.name LIKE '%Sauna%')
ON CONFLICT (treatment_id, equipment_id) DO NOTHING;

-- Add treatment room requirements
INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required)
SELECT t.id, rt.id, true
FROM treatments t
CROSS JOIN room_types rt
WHERE 
    (t.name LIKE '%Facial%' OR t.name LIKE '%HydraFacial%' OR t.name LIKE '%Microneedling%' OR t.name LIKE '%Chemical Peel%' OR t.name LIKE '%Red Light%') AND rt.name = 'Facial Room' OR
    (t.name LIKE '%Massage%') AND rt.name = 'Massage Room' OR
    (t.name LIKE '%Laser%') AND rt.name = 'Laser Room' OR
    (t.name LIKE '%Sauna%' OR t.name LIKE '%Cryotherapy%') AND rt.name = 'Wellness Room'
ON CONFLICT (treatment_id, room_type_id) DO NOTHING;

-- Add location treatments (make treatments available at all locations with slight price variations)
INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes)
SELECT 
    l.id as location_id,
    t.id as treatment_id,
    true as is_active,
    CASE 
        WHEN l.city = 'New York' THEN 10.00  -- NYC surcharge
        WHEN l.city = 'Los Angeles' THEN 5.00   -- LA surcharge
        ELSE 0.00
    END as price_adjustment,
    null as price,  -- Use base price + adjustment
    null as duration_minutes  -- Use base duration
FROM locations l
CROSS JOIN treatments t
WHERE l.is_active = true AND t.is_active = true
ON CONFLICT (location_id, treatment_id) DO NOTHING;

-- Add some sample clients
INSERT INTO client_profiles (id, first_name, last_name, full_name, email, phone, membership_number, qr_code, date_of_birth, preferred_location_id, is_active, total_visits, created_at, updated_at) VALUES
('550e8400-e29b-41d4-a716-446655445001', 'Sarah', 'Johnson', 'Sarah Johnson', 'sarah.johnson@email.com', '555-0201', 'SPA-2024-000001', 'QR-SPA-2024-000001', '1985-03-15', '550e8400-e29b-41d4-a716-446655440001', true, 5, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655445002', 'Michael', 'Chen', 'Michael Chen', 'michael.chen@email.com', '555-0202', 'SPA-2024-000002', 'QR-SPA-2024-000002', '1990-07-22', '550e8400-e29b-41d4-a716-446655440002', true, 3, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655445003', 'Emma', 'Davis', 'Emma Davis', 'emma.davis@email.com', '555-0203', 'SPA-2024-000003', 'QR-SPA-2024-000003', '1988-11-08', '550e8400-e29b-41d4-a716-446655440001', true, 8, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655445004', 'James', 'Wilson', 'James Wilson', 'james.wilson@email.com', '555-0204', 'SPA-2024-000004', 'QR-SPA-2024-000004', '1982-05-30', '550e8400-e29b-41d4-a716-446655440003', true, 2, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655445005', 'Lisa', 'Anderson', 'Lisa Anderson', 'lisa.anderson@email.com', '555-0205', 'SPA-2024-000005', 'QR-SPA-2024-000005', '1992-09-14', '550e8400-e29b-41d4-a716-446655440002', true, 12, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    membership_number = EXCLUDED.membership_number,
    qr_code = EXCLUDED.qr_code,
    date_of_birth = EXCLUDED.date_of_birth,
    preferred_location_id = EXCLUDED.preferred_location_id,
    is_active = EXCLUDED.is_active,
    total_visits = EXCLUDED.total_visits,
    updated_at = NOW();

-- Create equipment inventory for each location
INSERT INTO equipment_inventory (location_id, equipment_id, quantity_total, quantity_available, quantity_in_use, quantity_maintenance)
SELECT 
    l.id as location_id,
    e.id as equipment_id,
    CASE 
        WHEN e.is_portable THEN 3
        ELSE 1
    END as quantity_total,
    CASE 
        WHEN e.is_portable THEN 3
        ELSE 1
    END as quantity_available,
    0 as quantity_in_use,
    0 as quantity_maintenance
FROM locations l
CROSS JOIN equipment e
WHERE l.is_active = true AND e.is_active = true
ON CONFLICT (location_id, equipment_id) DO NOTHING;

-- Add some sample bookings for testing (future dates)
INSERT INTO room_bookings (id, room_id, client_id, treatment_id, start_time, end_time, status, notes, created_at, updated_at)
SELECT 
    gen_random_uuid(),
    r.id,
    (SELECT id FROM client_profiles ORDER BY RANDOM() LIMIT 1),
    (SELECT id FROM treatments ORDER BY RANDOM() LIMIT 1),
    (CURRENT_DATE + INTERVAL '1 day' + (ROW_NUMBER() OVER ()) * INTERVAL '2 hours')::timestamp,
    (CURRENT_DATE + INTERVAL '1 day' + (ROW_NUMBER() OVER ()) * INTERVAL '2 hours' + INTERVAL '1 hour')::timestamp,
    'confirmed',
    'Sample booking for testing',
    NOW(),
    NOW()
FROM rooms r
WHERE r.is_active = true
LIMIT 10
ON CONFLICT DO NOTHING;

-- Verify the data
SELECT 
    'locations' as table_name, 
    COUNT(*) as record_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM locations
UNION ALL
SELECT 
    'treatments', 
    COUNT(*), 
    COUNT(*) FILTER (WHERE is_active = true)
FROM treatments
UNION ALL
SELECT 
    'rooms', 
    COUNT(*), 
    COUNT(*) FILTER (WHERE is_active = true)
FROM rooms
UNION ALL
SELECT 
    'equipment', 
    COUNT(*), 
    COUNT(*) FILTER (WHERE is_active = true)
FROM equipment
UNION ALL
SELECT 
    'room_types', 
    COUNT(*), 
    COUNT(*) FILTER (WHERE is_active = true)
FROM room_types
UNION ALL
SELECT 
    'client_profiles', 
    COUNT(*), 
    COUNT(*) FILTER (WHERE is_active = true)
FROM client_profiles
UNION ALL
SELECT 
    'location_treatments', 
    COUNT(*), 
    COUNT(*) FILTER (WHERE is_active = true)
FROM location_treatments;
