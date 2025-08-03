-- Complete Database Schema Fix with Proper Foreign Key Handling - Version 6
-- This script ensures all tables match the actual schema and populates with non-duplicate sample data
-- Creates missing treatment_categories table and fixes all foreign key relationships

-- Disable foreign key checks temporarily to allow clean deletion
SET session_replication_role = replica;

-- First, let's clean up any existing data in the correct order (child tables first)
-- Only delete from tables that exist based on your schema
DELETE FROM room_bookings WHERE id IS NOT NULL;
DELETE FROM appointments WHERE id IS NOT NULL;
DELETE FROM client_profiles WHERE id IS NOT NULL;
DELETE FROM rooms WHERE id IS NOT NULL;
DELETE FROM room_types WHERE id IS NOT NULL;
DELETE FROM equipment WHERE id IS NOT NULL;
DELETE FROM treatments WHERE id IS NOT NULL;
DELETE FROM treatment_categories WHERE id IS NOT NULL;
DELETE FROM locations WHERE id IS NOT NULL;

-- Re-enable foreign key checks
SET session_replication_role = DEFAULT;

-- Create treatment_categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    icon VARCHAR(50) DEFAULT 'sparkles',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert Treatment Categories first (required for treatments foreign key)
INSERT INTO treatment_categories (id, name, description, color, icon, is_active, created_at, updated_at) VALUES
('950e8400-e29b-41d4-a716-446655440001', 'Massage', 'Therapeutic and relaxation massage treatments', '#10B981', 'hand', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440002', 'Facial', 'Skincare and facial treatments', '#F59E0B', 'sparkles', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440003', 'Skincare', 'Advanced skincare treatments', '#8B5CF6', 'zap', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440004', 'Body', 'Full body treatments and wraps', '#EF4444', 'user', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440005', 'Hair Removal', 'Waxing and hair removal services', '#06B6D4', 'scissors', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440006', 'Nail Care', 'Manicure and pedicure services', '#EC4899', 'palette', true, now(), now());

-- Insert Locations (with required timezone field)
INSERT INTO locations (id, name, address, city, state, zip_code, phone, email, timezone, slug, description, is_active, created_at, updated_at) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa', '123 Main Street', 'New York', 'NY', '10001', '(212) 555-0101', 'downtown@jsospa.com', 'America/New_York', 'downtown-spa', 'Our flagship location in the heart of Manhattan', true, now(), now()),
('550e8400-e29b-41d4-a716-446655440002', 'Uptown Wellness', '456 Park Avenue', 'New York', 'NY', '10021', '(212) 555-0102', 'uptown@jsospa.com', 'America/New_York', 'uptown-wellness', 'Luxury wellness center on the Upper East Side', true, now(), now()),
('550e8400-e29b-41d4-a716-446655440003', 'Brooklyn Heights', '789 Brooklyn Heights Promenade', 'Brooklyn', 'NY', '11201', '(718) 555-0103', 'brooklyn@jsospa.com', 'America/New_York', 'brooklyn-heights', 'Scenic spa with Manhattan skyline views', true, now(), now()),
('550e8400-e29b-41d4-a716-446655440004', 'Queens Garden', '321 Northern Boulevard', 'Queens', 'NY', '11354', '(718) 555-0104', 'queens@jsospa.com', 'America/New_York', 'queens-garden', 'Tranquil garden spa in Queens', true, now(), now()),
('550e8400-e29b-41d4-a716-446655440005', 'Westchester Retreat', '654 Central Avenue', 'White Plains', 'NY', '10601', '(914) 555-0105', 'westchester@jsospa.com', 'America/New_York', 'westchester-retreat', 'Peaceful retreat in Westchester County', true, now(), now());

-- Insert Room Types
INSERT INTO room_types (id, name, description, color, icon, allows_multiple_rooms, is_active, created_at, updated_at) VALUES
('650e8400-e29b-41d4-a716-446655440001', 'Treatment Room', 'Private rooms for individual treatments', '#3B82F6', 'bed', false, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440002', 'Massage Room', 'Specialized rooms for massage therapy', '#10B981', 'hand', false, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440003', 'Facial Room', 'Dedicated rooms for facial treatments', '#F59E0B', 'sparkles', false, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440004', 'Consultation Room', 'Private rooms for client consultations', '#8B5CF6', 'user-check', false, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440005', 'Group Room', 'Large rooms for group sessions', '#EF4444', 'users', true, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440006', 'Relaxation Lounge', 'Common areas for relaxation', '#06B6D4', 'coffee', true, true, now(), now());

-- Insert Equipment
INSERT INTO equipment (id, name, description, category, is_portable, is_active, created_at, updated_at) VALUES
('750e8400-e29b-41d4-a716-446655440001', 'Massage Table', 'Professional adjustable massage table', 'Furniture', false, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440002', 'Facial Steamer', 'Professional facial steaming equipment', 'Skincare', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440003', 'Hot Stone Warmer', 'Electric warmer for hot stone therapy', 'Massage', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440004', 'LED Light Therapy', 'Professional LED light therapy device', 'Technology', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440005', 'Ultrasonic Cleaner', 'Ultrasonic cleaning device for tools', 'Cleaning', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440006', 'Aromatherapy Diffuser', 'Essential oil diffusion system', 'Aromatherapy', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440007', 'Heated Towel Cabinet', 'Cabinet for warming towels', 'Furniture', false, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440008', 'Microdermabrasion Machine', 'Professional microdermabrasion equipment', 'Skincare', false, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440009', 'Sound System', 'Bluetooth-enabled sound system', 'Audio', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440010', 'Air Purifier', 'HEPA air filtration system', 'Environmental', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440011', 'Reflexology Chair', 'Specialized chair for foot treatments', 'Furniture', false, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440012', 'Wax Warmer', 'Professional wax heating system', 'Hair Removal', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440013', 'Paraffin Bath', 'Heated paraffin wax bath', 'Hand Care', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440014', 'Magnifying Lamp', 'LED magnifying lamp for detailed work', 'Lighting', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440015', 'Treatment Cart', 'Mobile cart for treatment supplies', 'Storage', true, true, now(), now());

-- Insert Treatments (now with valid treatment_categories foreign keys)
INSERT INTO treatments (id, name, description, duration, base_price, category, treatment_categories, consent_required, consent_text, is_active, created_at, updated_at) VALUES
('850e8400-e29b-41d4-a716-446655440001', 'Swedish Massage', 'Classic relaxation massage with long, flowing strokes', 60, 120.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440002', 'Deep Tissue Massage', 'Therapeutic massage targeting deep muscle layers', 90, 160.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', true, 'This treatment may cause temporary discomfort. Please inform your therapist of any pain or discomfort.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440003', 'Hot Stone Massage', 'Relaxing massage using heated volcanic stones', 75, 145.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440004', 'Prenatal Massage', 'Gentle massage designed for expecting mothers', 60, 130.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', true, 'This treatment is designed for pregnant clients. Please confirm pregnancy stage and any complications.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440005', 'European Facial', 'Classic facial with cleansing, exfoliation, and moisturizing', 60, 95.00, 'Facial', '950e8400-e29b-41d4-a716-446655440002', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440006', 'Anti-Aging Facial', 'Advanced facial targeting signs of aging', 75, 125.00, 'Facial', '950e8400-e29b-41d4-a716-446655440002', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440007', 'Acne Treatment Facial', 'Specialized facial for acne-prone skin', 60, 110.00, 'Facial', '950e8400-e29b-41d4-a716-446655440002', true, 'This treatment may cause temporary redness or sensitivity. Please inform us of any skin allergies.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440008', 'Hydrating Facial', 'Intensive moisturizing facial for dry skin', 60, 100.00, 'Facial', '950e8400-e29b-41d4-a716-446655440002', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440009', 'Microdermabrasion', 'Exfoliating treatment for skin renewal', 45, 85.00, 'Skincare', '950e8400-e29b-41d4-a716-446655440003', true, 'This treatment involves skin exfoliation. Please inform us of any skin sensitivities or recent sun exposure.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440010', 'Chemical Peel', 'Professional chemical exfoliation treatment', 30, 75.00, 'Skincare', '950e8400-e29b-41d4-a716-446655440003', true, 'This treatment may cause peeling and sensitivity. Please follow all aftercare instructions.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440011', 'Body Wrap', 'Detoxifying and moisturizing full-body treatment', 90, 140.00, 'Body', '950e8400-e29b-41d4-a716-446655440004', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440012', 'Salt Scrub', 'Exfoliating body treatment with sea salt', 45, 80.00, 'Body', '950e8400-e29b-41d4-a716-446655440004', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440013', 'Reflexology', 'Therapeutic foot massage targeting pressure points', 45, 70.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440014', 'Aromatherapy Massage', 'Relaxing massage with essential oils', 60, 125.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', true, 'Please inform us of any allergies to essential oils or fragrances.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440015', 'Couples Massage', 'Side-by-side massage for two people', 60, 240.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440016', 'Express Facial', 'Quick refreshing facial treatment', 30, 65.00, 'Facial', '950e8400-e29b-41d4-a716-446655440002', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440017', 'Eyebrow Shaping', 'Professional eyebrow waxing and shaping', 15, 35.00, 'Hair Removal', '950e8400-e29b-41d4-a716-446655440005', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440018', 'Full Leg Wax', 'Complete leg hair removal treatment', 45, 85.00, 'Hair Removal', '950e8400-e29b-41d4-a716-446655440005', true, 'Please ensure hair is at least 1/4 inch long. Avoid sun exposure before and after treatment.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440019', 'Manicure', 'Complete nail care and polish application', 30, 45.00, 'Nail Care', '950e8400-e29b-41d4-a716-446655440006', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440020', 'Pedicure', 'Complete foot and nail care treatment', 45, 55.00, 'Nail Care', '950e8400-e29b-41d4-a716-446655440006', false, null, true, now(), now());

-- Insert Client Profiles with unique data
INSERT INTO client_profiles (
    id, email, phone, first_name, last_name, full_name, membership_number, qr_code,
    date_of_birth, address, city, state, zip_code, emergency_contact_name, emergency_contact_phone,
    medical_conditions, allergies, medications, marketing_consent, notes, membership_type,
    total_spent, preferred_therapist, total_visits, is_active, created_at, updated_at
) VALUES
('450e8400-e29b-41d4-a716-446655440001', 'sarah.johnson@email.com', '(555) 101-1001', 'Sarah', 'Johnson', 'Sarah Johnson', 'SPA-001', 'QR-SPA-001', '1985-03-15', '123 Oak Street', 'New York', 'NY', '10001', 'Mike Johnson', '(555) 101-1002', null, 'Shellfish', null, true, 'Prefers morning appointments', 'premium', 450.00, 'Lisa', 3, true, now(), now()),
('450e8400-e29b-41d4-a716-446655440002', 'michael.chen@email.com', '(555) 102-1003', 'Michael', 'Chen', 'Michael Chen', 'SPA-002', 'QR-SPA-002', '1990-07-22', '456 Pine Avenue', 'Brooklyn', 'NY', '11201', 'Jenny Chen', '(555) 102-1004', 'Hypertension', null, 'Lisinopril', false, 'Prefers deep tissue massage', 'standard', 320.00, 'Maria', 2, true, now(), now()),
('450e8400-e29b-41d4-a716-446655440003', 'emily.davis@email.com', '(555) 103-1005', 'Emily', 'Davis', 'Emily Davis', 'SPA-003', 'QR-SPA-003', '1988-11-08', '789 Maple Drive', 'Queens', 'NY', '11354', 'John Davis', '(555) 103-1006', null, 'Latex, Fragrances', null, true, 'Sensitive skin, prefers gentle treatments', 'premium', 680.00, 'Anna', 5, true, now(), now()),
('450e8400-e29b-41d4-a716-446655440004', 'david.wilson@email.com', '(555) 104-1007', 'David', 'Wilson', 'David Wilson', 'SPA-004', 'QR-SPA-004', '1982-05-30', '321 Elm Street', 'White Plains', 'NY', '10601', 'Susan Wilson', '(555) 104-1008', 'Diabetes Type 2', null, 'Metformin', true, 'Regular client, books monthly', 'vip', 1250.00, 'Lisa', 8, true, now(), now()),
('450e8400-e29b-41d4-a716-446655440005', 'jessica.brown@email.com', '(555) 105-1009', 'Jessica', 'Brown', 'Jessica Brown', 'SPA-005', 'QR-SPA-005', '1993-09-12', '654 Cedar Lane', 'New York', 'NY', '10021', 'Mark Brown', '(555) 105-1010', null, null, null, false, 'First-time client', 'standard', 95.00, null, 1, true, now(), now());

-- Create rooms for each location
INSERT INTO rooms (id, location_id, room_type_id, name, description, capacity, is_active, created_at, updated_at) VALUES
-- Downtown Spa rooms
('350e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440001', 'Treatment Room 1', 'Private treatment room with adjustable lighting', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440001', 'Treatment Room 2', 'Spacious treatment room with garden view', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440002', 'Massage Room A', 'Quiet massage room with heated floors', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440002', 'Massage Room B', 'Premium massage room with sound system', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440003', 'Facial Suite', 'Dedicated facial room with specialized equipment', 1, true, now(), now()),

-- Uptown Wellness rooms
('350e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440001', 'Treatment Room 1', 'Private treatment room with adjustable lighting', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440001', 'Treatment Room 2', 'Spacious treatment room with garden view', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440002', 'Massage Room A', 'Quiet massage room with heated floors', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440009', '550e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440002', 'Massage Room B', 'Premium massage room with sound system', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440003', 'Facial Suite', 'Dedicated facial room with specialized equipment', 1, true, now(), now());

-- Create sample appointments
INSERT INTO appointments (
    id, client_id, location_id, appointment_date, appointment_time,
    status, total_amount, payment_method, payment_status, notes,
    created_at, updated_at
) VALUES
('250e8400-e29b-41d4-a716-446655440001', '450e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', CURRENT_DATE + 1, '09:00:00', 'scheduled', 120.00, 'card', 'pending', 'Swedish massage appointment', now(), now()),
('250e8400-e29b-41d4-a716-446655440002', '450e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', CURRENT_DATE + 1, '10:30:00', 'confirmed', 160.00, 'online', 'paid', 'Deep tissue massage', now(), now()),
('250e8400-e29b-41d4-a716-446655440003', '450e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', CURRENT_DATE + 2, '14:00:00', 'scheduled', 95.00, 'cash', 'pending', 'European facial', now(), now());

-- Create sample room bookings with CORRECT booking_type values
INSERT INTO room_bookings (
    id, room_id, client_id, title, description, start_time, end_time,
    booking_type, status, notes, created_at, updated_at
) VALUES
('150e8400-e29b-41d4-a716-446655440001', '350e8400-e29b-41d4-a716-446655440001', '450e8400-e29b-41d4-a716-446655440001', 'Swedish Massage Session', 'Relaxing Swedish massage', now() + interval '1 day 9 hours', now() + interval '1 day 10 hours', 'appointment', 'confirmed', 'Client prefers morning appointments', now(), now()),
('150e8400-e29b-41d4-a716-446655440002', '350e8400-e29b-41d4-a716-446655440008', '450e8400-e29b-41d4-a716-446655440002', 'Deep Tissue Massage', 'Therapeutic deep tissue work', now() + interval '1 day 10.5 hours', now() + interval '1 day 12 hours', 'appointment', 'confirmed', 'Client has hypertension', now(), now()),
('150e8400-e29b-41d4-a716-446655440003', '350e8400-e29b-41d4-a716-446655440010', '450e8400-e29b-41d4-a716-446655440003', 'European Facial', 'Classic facial treatment', now() + interval '2 days 14 hours', now() + interval '2 days 15 hours', 'appointment', 'confirmed', 'Sensitive skin client', now(), now());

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
CREATE INDEX IF NOT EXISTS idx_treatment_categories_name ON treatment_categories(name);

-- Verify the data was inserted correctly
DO $$
DECLARE
    location_count INTEGER;
    treatment_count INTEGER;
    treatment_category_count INTEGER;
    client_count INTEGER;
    room_count INTEGER;
    appointment_count INTEGER;
    booking_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations;
    SELECT COUNT(*) INTO treatment_count FROM treatments;
    SELECT COUNT(*) INTO treatment_category_count FROM treatment_categories;
    SELECT COUNT(*) INTO client_count FROM client_profiles;
    SELECT COUNT(*) INTO room_count FROM rooms;
    SELECT COUNT(*) INTO appointment_count FROM appointments;
    SELECT COUNT(*) INTO booking_count FROM room_bookings;
    
    RAISE NOTICE 'Database populated successfully:';
    RAISE NOTICE '- Locations: %', location_count;
    RAISE NOTICE '- Treatment Categories: %', treatment_category_count;
    RAISE NOTICE '- Treatments: %', treatment_count;
    RAISE NOTICE '- Clients: %', client_count;
    RAISE NOTICE '- Rooms: %', room_count;
    RAISE NOTICE '- Appointments: %', appointment_count;
    RAISE NOTICE '- Room Bookings: %', booking_count;
END $$;
