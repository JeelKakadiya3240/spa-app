-- Populate sample data for the spa booking system
-- This script will create locations, treatments, rooms, equipment, and other necessary data

-- First, let's create some locations
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Downtown Spa', 'downtown-spa', '123 Main Street', 'New York', 'NY', '10001', '(555) 123-4567', 'downtown@spa.com', true, now(), now()),
  (gen_random_uuid(), 'Uptown Wellness', 'uptown-wellness', '456 Park Avenue', 'New York', 'NY', '10002', '(555) 234-5678', 'uptown@spa.com', true, now(), now()),
  (gen_random_uuid(), 'Westside Retreat', 'westside-retreat', '789 West Side Drive', 'Los Angeles', 'CA', '90210', '(555) 345-6789', 'westside@spa.com', true, now(), now())
ON CONFLICT (slug) DO NOTHING;

-- Create treatment categories
INSERT INTO treatment_categories (id, name, color, description, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Massage Therapy', '#10B981', 'Relaxing and therapeutic massage treatments', true, now(), now()),
  (gen_random_uuid(), 'Facial Treatments', '#3B82F6', 'Skincare and facial rejuvenation services', true, now(), now()),
  (gen_random_uuid(), 'Body Treatments', '#8B5CF6', 'Full body wellness and beauty treatments', true, now(), now()),
  (gen_random_uuid(), 'Wellness Services', '#F59E0B', 'Holistic wellness and therapeutic services', true, now(), now())
ON CONFLICT (name) DO NOTHING;

-- Create treatments
WITH categories AS (
  SELECT id, name FROM treatment_categories WHERE name IN ('Massage Therapy', 'Facial Treatments', 'Body Treatments', 'Wellness Services')
)
INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  treatment_data.name,
  treatment_data.description,
  treatment_data.base_price,
  treatment_data.duration,
  categories.id,
  treatment_data.consent_required,
  true,
  now(),
  now()
FROM (
  VALUES 
    ('Swedish Massage', 'Relaxing full-body massage with gentle pressure', 120.00, 60, 'Massage Therapy', false),
    ('Deep Tissue Massage', 'Therapeutic massage targeting muscle tension', 150.00, 90, 'Massage Therapy', true),
    ('Hot Stone Massage', 'Massage using heated stones for deep relaxation', 180.00, 90, 'Massage Therapy', false),
    ('Classic Facial', 'Deep cleansing and moisturizing facial treatment', 100.00, 60, 'Facial Treatments', false),
    ('Anti-Aging Facial', 'Advanced facial targeting signs of aging', 150.00, 75, 'Facial Treatments', false),
    ('Hydrating Facial', 'Intensive moisture treatment for dry skin', 120.00, 60, 'Facial Treatments', false),
    ('Body Wrap', 'Detoxifying and moisturizing body treatment', 200.00, 90, 'Body Treatments', false),
    ('Salt Scrub', 'Exfoliating treatment for smooth skin', 130.00, 60, 'Body Treatments', false),
    ('Aromatherapy Session', 'Relaxation therapy using essential oils', 90.00, 45, 'Wellness Services', false),
    ('Reflexology', 'Therapeutic foot massage and pressure point therapy', 80.00, 45, 'Wellness Services', false)
) AS treatment_data(name, description, base_price, duration, category_name, consent_required)
JOIN categories ON categories.name = treatment_data.category_name
ON CONFLICT (name) DO NOTHING;

-- Create room types
INSERT INTO room_types (id, name, description, color, icon, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Treatment Room', 'Standard treatment room for massages and facials', '#3B82F6', 'bed', true, now(), now()),
  (gen_random_uuid(), 'Relaxation Suite', 'Premium suite with enhanced amenities', '#10B981', 'home', true, now(), now()),
  (gen_random_uuid(), 'Couples Room', 'Spacious room designed for couples treatments', '#F59E0B', 'heart', true, now(), now()),
  (gen_random_uuid(), 'Wellness Room', 'Multi-purpose room for various wellness services', '#8B5CF6', 'sparkles', true, now(), now())
ON CONFLICT (name) DO NOTHING;

-- Create equipment
INSERT INTO equipment (id, name, description, is_portable, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Massage Table', 'Professional adjustable massage table', false, true, now(), now()),
  (gen_random_uuid(), 'Hot Stone Warmer', 'Electric warmer for hot stone treatments', true, true, now(), now()),
  (gen_random_uuid(), 'Facial Steamer', 'Professional facial steaming equipment', true, true, now(), now()),
  (gen_random_uuid(), 'Essential Oil Diffuser', 'Aromatherapy diffuser for relaxation', true, true, now(), now()),
  (gen_random_uuid(), 'Sound System', 'Bluetooth speakers for ambient music', true, true, now(), now()),
  (gen_random_uuid(), 'Towel Warmer', 'Electric towel warming cabinet', false, true, now(), now()),
  (gen_random_uuid(), 'UV Sanitizer', 'UV light sanitizing equipment', true, true, now(), now())
ON CONFLICT (name) DO NOTHING;

-- Create rooms for each location
WITH locations_data AS (
  SELECT id, name FROM locations WHERE is_active = true
),
room_types_data AS (
  SELECT id, name FROM room_types WHERE is_active = true
)
INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  room_data.name,
  locations_data.id,
  room_types_data.id,
  room_data.capacity,
  room_data.description,
  true,
  now(),
  now()
FROM locations_data
CROSS JOIN (
  VALUES 
    ('Serenity Room', 1, 'Treatment Room', 'Quiet room perfect for relaxation treatments'),
    ('Harmony Suite', 2, 'Relaxation Suite', 'Premium suite with luxury amenities'),
    ('Tranquil Space', 1, 'Treatment Room', 'Peaceful environment for therapeutic treatments'),
    ('Couples Sanctuary', 2, 'Couples Room', 'Romantic setting for couples treatments'),
    ('Wellness Center', 1, 'Wellness Room', 'Versatile space for various wellness services')
) AS room_data(name, capacity, room_type_name, description)
JOIN room_types_data ON room_types_data.name = room_data.room_type_name
ON CONFLICT (name, location_id) DO NOTHING;

-- Assign equipment to rooms
WITH rooms_data AS (
  SELECT id, name FROM rooms WHERE is_active = true
),
equipment_data AS (
  SELECT id, name FROM equipment WHERE is_active = true
)
INSERT INTO room_equipment (id, room_id, equipment_id, quantity, is_built_in, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  rooms_data.id,
  equipment_data.id,
  CASE 
    WHEN equipment_data.name IN ('Massage Table', 'Towel Warmer') THEN 1
    WHEN equipment_data.name IN ('Sound System', 'Essential Oil Diffuser') THEN 1
    ELSE 1
  END,
  CASE 
    WHEN equipment_data.name IN ('Massage Table', 'Towel Warmer') THEN true
    ELSE false
  END,
  now(),
  now()
FROM rooms_data
CROSS JOIN equipment_data
WHERE equipment_data.name IN ('Massage Table', 'Sound System', 'Essential Oil Diffuser', 'Towel Warmer')
ON CONFLICT (room_id, equipment_id) DO NOTHING;

-- Create treatment equipment requirements
WITH treatments_data AS (
  SELECT id, name FROM treatments WHERE is_active = true
),
equipment_data AS (
  SELECT id, name FROM equipment WHERE is_active = true
)
INSERT INTO treatment_equipment_requirements (id, treatment_id, equipment_id, created_at)
SELECT 
  gen_random_uuid(),
  treatments_data.id,
  equipment_data.id,
  now()
FROM treatments_data
JOIN equipment_data ON (
  (treatments_data.name LIKE '%Massage%' AND equipment_data.name = 'Massage Table') OR
  (treatments_data.name = 'Hot Stone Massage' AND equipment_data.name = 'Hot Stone Warmer') OR
  (treatments_data.name LIKE '%Facial%' AND equipment_data.name = 'Facial Steamer') OR
  (treatments_data.name = 'Aromatherapy Session' AND equipment_data.name = 'Essential Oil Diffuser')
)
ON CONFLICT (treatment_id, equipment_id) DO NOTHING;

-- Create location treatments (make treatments available at all locations)
WITH locations_data AS (
  SELECT id FROM locations WHERE is_active = true
),
treatments_data AS (
  SELECT id, base_price, duration FROM treatments WHERE is_active = true
)
INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, price, duration_minutes, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  locations_data.id,
  treatments_data.id,
  true,
  0,
  treatments_data.base_price,
  treatments_data.duration,
  now(),
  now()
FROM locations_data
CROSS JOIN treatments_data
ON CONFLICT (location_id, treatment_id) DO NOTHING;

-- Create some sample clients
INSERT INTO client_profiles (
  id, first_name, last_name, full_name, email, phone, membership_number, qr_code,
  date_of_birth, address, city, state, zip_code, is_active, total_visits,
  marketing_consent, created_at, updated_at
)
VALUES 
  (gen_random_uuid(), 'Sarah', 'Johnson', 'Sarah Johnson', 'sarah.johnson@email.com', '(555) 111-2222', 'SPA-2024-001234', 'QR-SPA-2024-001234', '1985-03-15', '123 Oak Street', 'New York', 'NY', '10001', true, 3, true, now(), now()),
  (gen_random_uuid(), 'Michael', 'Chen', 'Michael Chen', 'michael.chen@email.com', '(555) 222-3333', 'SPA-2024-002345', 'QR-SPA-2024-002345', '1990-07-22', '456 Pine Avenue', 'New York', 'NY', '10002', true, 1, false, now(), now()),
  (gen_random_uuid(), 'Emily', 'Davis', 'Emily Davis', 'emily.davis@email.com', '(555) 333-4444', 'SPA-2024-003456', 'QR-SPA-2024-003456', '1988-11-08', '789 Maple Drive', 'Los Angeles', 'CA', '90210', true, 5, true, now(), now()),
  (gen_random_uuid(), 'David', 'Wilson', 'David Wilson', 'david.wilson@email.com', '(555) 444-5555', 'SPA-2024-004567', 'QR-SPA-2024-004567', '1982-05-30', '321 Elm Street', 'New York', 'NY', '10003', true, 2, true, now(), now()),
  (gen_random_uuid(), 'Jessica', 'Brown', 'Jessica Brown', 'jessica.brown@email.com', '(555) 555-6666', 'SPA-2024-005678', 'QR-SPA-2024-005678', '1993-09-12', '654 Cedar Lane', 'Los Angeles', 'CA', '90211', true, 0, false, now(), now())
ON CONFLICT (email) DO NOTHING;

-- Create some sample appointments
WITH locations_data AS (
  SELECT id FROM locations WHERE is_active = true LIMIT 1
),
treatments_data AS (
  SELECT id, duration FROM treatments WHERE is_active = true LIMIT 3
),
clients_data AS (
  SELECT id FROM client_profiles WHERE is_active = true LIMIT 3
),
rooms_data AS (
  SELECT id FROM rooms WHERE is_active = true LIMIT 2
)
INSERT INTO appointments (
  id, client_id, treatment_id, location_id, appointment_date, start_time, end_time,
  status, total_price, notes, created_at, updated_at
)
SELECT 
  gen_random_uuid(),
  clients_data.id,
  treatments_data.id,
  locations_data.id,
  CURRENT_DATE + INTERVAL '1 day',
  '10:00',
  '11:00',
  'scheduled',
  120.00,
  'Regular client appointment',
  now(),
  now()
FROM locations_data
CROSS JOIN treatments_data
CROSS JOIN clients_data
CROSS JOIN rooms_data
LIMIT 5
ON CONFLICT DO NOTHING;

-- Update client visit counts
UPDATE client_profiles 
SET last_visit = CURRENT_DATE - INTERVAL '7 days'
WHERE email IN ('sarah.johnson@email.com', 'michael.chen@email.com', 'emily.davis@email.com');

-- Create some room bookings for the appointments
WITH recent_appointments AS (
  SELECT id, appointment_date, start_time, end_time FROM appointments 
  WHERE created_at > now() - INTERVAL '1 minute'
),
available_rooms AS (
  SELECT id FROM rooms WHERE is_active = true LIMIT 1
)
INSERT INTO room_bookings (
  id, room_id, appointment_id, booking_date, start_time, end_time,
  status, created_at, updated_at
)
SELECT 
  gen_random_uuid(),
  available_rooms.id,
  recent_appointments.id,
  recent_appointments.appointment_date,
  recent_appointments.start_time,
  recent_appointments.end_time,
  'confirmed',
  now(),
  now()
FROM recent_appointments
CROSS JOIN available_rooms
ON CONFLICT DO NOTHING;

-- Final verification queries
SELECT 'Locations created:' as info, count(*) as count FROM locations WHERE is_active = true;
SELECT 'Treatments created:' as info, count(*) as count FROM treatments WHERE is_active = true;
SELECT 'Rooms created:' as info, count(*) as count FROM rooms WHERE is_active = true;
SELECT 'Equipment created:' as info, count(*) as count FROM equipment WHERE is_active = true;
SELECT 'Clients created:' as info, count(*) as count FROM client_profiles WHERE is_active = true;
SELECT 'Room types created:' as info, count(*) as count FROM room_types WHERE is_active = true;
SELECT 'Treatment categories created:' as info, count(*) as count FROM treatment_categories WHERE is_active = true;

-- Success message
SELECT 'Sample data population completed successfully!' as status;
