-- Clear existing data (in correct order to avoid foreign key constraints)
DELETE FROM room_bookings;
DELETE FROM treatment_equipment_requirements;
DELETE FROM room_equipment;
DELETE FROM equipment;
DELETE FROM rooms;
DELETE FROM room_types;
DELETE FROM treatment_location_settings;
DELETE FROM treatments;
DELETE FROM treatment_categories;
DELETE FROM client_profiles;
DELETE FROM locations;

-- Insert Locations with proper UUIDs
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Downtown Wellness Center', 'downtown-wellness', '123 Main St', 'New York', 'NY', '10001', '(555) 123-4567', 'downtown@wellness.com', true),
('550e8400-e29b-41d4-a716-446655440002', 'Uptown Spa & Wellness', 'uptown-spa', '456 Park Ave', 'New York', 'NY', '10002', '(555) 234-5678', 'uptown@wellness.com', true),
('550e8400-e29b-41d4-a716-446655440003', 'Brooklyn Heights Clinic', 'brooklyn-heights', '789 Heights Blvd', 'Brooklyn', 'NY', '11201', '(555) 345-6789', 'brooklyn@wellness.com', true);

-- Insert Treatment Categories with proper UUIDs
INSERT INTO treatment_categories (id, name, description, color, is_active) VALUES
('650e8400-e29b-41d4-a716-446655440001', 'Facial Treatments', 'All facial and skincare treatments', '#10B981', true),
('650e8400-e29b-41d4-a716-446655440002', 'Body Treatments', 'Full body wellness and therapeutic treatments', '#3B82F6', true),
('650e8400-e29b-41d4-a716-446655440003', 'Massage Therapy', 'Various massage and relaxation treatments', '#8B5CF6', true),
('650e8400-e29b-41d4-a716-446655440004', 'Wellness Consultations', 'Health and wellness consultation services', '#F59E0B', true);

-- Insert Treatments with proper UUIDs
INSERT INTO treatments (id, name, description, category_id, base_price, duration, consent_required, consent_text, is_active) VALUES
('750e8400-e29b-41d4-a716-446655440001', 'Deep Cleansing Facial', 'A thorough facial treatment that cleanses, exfoliates, and hydrates the skin', '650e8400-e29b-41d4-a716-446655440001', 120.00, 60, false, null, true),
('750e8400-e29b-41d4-a716-446655440002', 'Anti-Aging Facial', 'Advanced facial treatment targeting signs of aging with specialized serums', '650e8400-e29b-41d4-a716-446655440001', 180.00, 90, true, 'This treatment may cause temporary redness and requires 24-hour sun protection', true),
('750e8400-e29b-41d4-a716-446655440003', 'Swedish Massage', 'Relaxing full-body massage using long, flowing strokes', '650e8400-e29b-41d4-a716-446655440003', 150.00, 60, false, null, true),
('750e8400-e29b-41d4-a716-446655440004', 'Deep Tissue Massage', 'Therapeutic massage targeting deep muscle tension and knots', '650e8400-e29b-41d4-a716-446655440003', 180.00, 90, true, 'This treatment may cause temporary soreness and is not suitable for certain medical conditions', true),
('750e8400-e29b-41d4-a716-446655440005', 'Body Wrap Treatment', 'Detoxifying body wrap with natural ingredients', '650e8400-e29b-41d4-a716-446655440002', 200.00, 120, true, 'Please inform us of any allergies or skin sensitivities', true),
('750e8400-e29b-41d4-a716-446655440006', 'Wellness Consultation', 'Comprehensive health and wellness assessment', '650e8400-e29b-41d4-a716-446655440004', 100.00, 45, false, null, true);

-- Insert Treatment Location Settings
INSERT INTO treatment_location_settings (id, treatment_id, location_id, custom_price, is_available) VALUES
('850e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', null, true),
('850e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 130.00, true),
('850e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', null, true),
('850e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', null, true),
('850e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440002', null, true),
('850e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440002', null, true),
('850e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440003', null, true),
('850e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440001', null, true),
('850e8400-e29b-41d4-a716-446655440009', '750e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440002', null, true),
('850e8400-e29b-41d4-a716-446655440010', '750e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440003', null, true);

-- Insert Client Profiles
INSERT INTO client_profiles (id, first_name, last_name, email, phone, date_of_birth, emergency_contact_name, emergency_contact_phone, membership_number, is_active) VALUES
('950e8400-e29b-41d4-a716-446655440001', 'Sarah', 'Johnson', 'sarah.johnson@email.com', '(555) 111-2222', '1985-03-15', 'John Johnson', '(555) 111-3333', 'MEM001', true),
('950e8400-e29b-41d4-a716-446655440002', 'Michael', 'Chen', 'michael.chen@email.com', '(555) 222-3333', '1990-07-22', 'Lisa Chen', '(555) 222-4444', 'MEM002', true),
('950e8400-e29b-41d4-a716-446655440003', 'Emily', 'Davis', 'emily.davis@email.com', '(555) 333-4444', '1988-11-08', 'Robert Davis', '(555) 333-5555', null, true),
('950e8400-e29b-41d4-a716-446655440004', 'David', 'Wilson', 'david.wilson@email.com', '(555) 444-5555', '1982-05-30', 'Jennifer Wilson', '(555) 444-6666', 'MEM003', true),
('950e8400-e29b-41d4-a716-446655440005', 'Jessica', 'Brown', 'jessica.brown@email.com', '(555) 555-6666', '1993-09-12', 'Mark Brown', '(555) 555-7777', null, true);

-- Insert Room Types
INSERT INTO room_types (id, name, description, color, capacity_min, capacity_max) VALUES
('a50e8400-e29b-41d4-a716-446655440001', 'Treatment Room', 'Standard individual treatment room', '#E5E7EB', 1, 1),
('a50e8400-e29b-41d4-a716-446655440002', 'Massage Room', 'Specialized room for massage therapy', '#DBEAFE', 1, 1),
('a50e8400-e29b-41d4-a716-446655440003', 'Consultation Room', 'Private room for consultations', '#FEF3C7', 1, 2),
('a50e8400-e29b-41d4-a716-446655440004', 'Multi-Purpose Room', 'Flexible room for various treatments', '#D1FAE5', 1, 4);

-- Insert Rooms
INSERT INTO rooms (id, location_id, name, description, room_type_id, capacity, is_active) VALUES
('b50e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'Room A1', 'Facial treatment room with natural lighting', 'a50e8400-e29b-41d4-a716-446655440001', 1, true),
('b50e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'Room A2', 'Massage therapy room with sound dampening', 'a50e8400-e29b-41d4-a716-446655440002', 1, true),
('b50e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 'Room A3', 'Consultation room with comfortable seating', 'a50e8400-e29b-41d4-a716-446655440003', 2, true),
('b50e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440002', 'Room B1', 'Premium treatment room with advanced equipment', 'a50e8400-e29b-41d4-a716-446655440001', 1, true),
('b50e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', 'Room B2', 'Massage room with heated table', 'a50e8400-e29b-41d4-a716-446655440002', 1, true),
('b50e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440003', 'Room C1', 'Multi-purpose treatment room', 'a50e8400-e29b-41d4-a716-446655440004', 2, true);

-- Insert Equipment
INSERT INTO equipment (id, name, description, category, is_active) VALUES
('c50e8400-e29b-41d4-a716-446655440001', 'Facial Steamer', 'Professional facial steaming equipment', 'Facial Equipment', true),
('c50e8400-e29b-41d4-a716-446655440002', 'Massage Table', 'Adjustable massage table with heating', 'Massage Equipment', true),
('c50e8400-e29b-41d4-a716-446655440003', 'LED Light Therapy', 'Advanced LED light therapy device', 'Facial Equipment', true),
('c50e8400-e29b-41d4-a716-446655440004', 'Hot Stone Warmer', 'Professional hot stone heating unit', 'Massage Equipment', true),
('c50e8400-e29b-41d4-a716-446655440005', 'Consultation Desk', 'Professional consultation furniture', 'Furniture', true),
('c50e8400-e29b-41d4-a716-446655440006', 'Body Wrap Station', 'Specialized equipment for body treatments', 'Body Treatment Equipment', true);

-- Insert Room Equipment
INSERT INTO room_equipment (id, room_id, equipment_id, quantity, is_functional) VALUES
('d50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440001', 'c50e8400-e29b-41d4-a716-446655440001', 1, true),
('d50e8400-e29b-41d4-a716-446655440002', 'b50e8400-e29b-41d4-a716-446655440001', 'c50e8400-e29b-41d4-a716-446655440003', 1, true),
('d50e8400-e29b-41d4-a716-446655440003', 'b50e8400-e29b-41d4-a716-446655440002', 'c50e8400-e29b-41d4-a716-446655440002', 1, true),
('d50e8400-e29b-41d4-a716-446655440004', 'b50e8400-e29b-41d4-a716-446655440002', 'c50e8400-e29b-41d4-a716-446655440004', 1, true),
('d50e8400-e29b-41d4-a716-446655440005', 'b50e8400-e29b-41d4-a716-446655440003', 'c50e8400-e29b-41d4-a716-446655440005', 1, true),
('d50e8400-e29b-41d4-a716-446655440006', 'b50e8400-e29b-41d4-a716-446655440004', 'c50e8400-e29b-41d4-a716-446655440001', 1, true),
('d50e8400-e29b-41d4-a716-446655440007', 'b50e8400-e29b-41d4-a716-446655440004', 'c50e8400-e29b-41d4-a716-446655440003', 1, true),
('d50e8400-e29b-41d4-a716-446655440008', 'b50e8400-e29b-41d4-a716-446655440005', 'c50e8400-e29b-41d4-a716-446655440002', 1, true),
('d50e8400-e29b-41d4-a716-446655440009', 'b50e8400-e29b-41d4-a716-446655440006', 'c50e8400-e29b-41d4-a716-446655440006', 1, true);

-- Insert Treatment Equipment Requirements
INSERT INTO treatment_equipment_requirements (id, treatment_id, equipment_id, is_required) VALUES
('e50e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', 'c50e8400-e29b-41d4-a716-446655440001', true),
('e50e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440002', 'c50e8400-e29b-41d4-a716-446655440001', true),
('e50e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440002', 'c50e8400-e29b-41d4-a716-446655440003', true),
('e50e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440003', 'c50e8400-e29b-41d4-a716-446655440002', true),
('e50e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440004', 'c50e8400-e29b-41d4-a716-446655440002', true),
('e50e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440004', 'c50e8400-e29b-41d4-a716-446655440004', false),
('e50e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440005', 'c50e8400-e29b-41d4-a716-446655440006', true),
('e50e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440006', 'c50e8400-e29b-41d4-a716-446655440005', true);

-- Insert Sample Room Bookings
INSERT INTO room_bookings (id, location_id, treatment_id, client_id, room_id, booking_date, start_time, end_time, status, notes, consent_given, created_by) VALUES
('f50e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440001', '2024-02-15', '10:00:00', '11:00:00', 'confirmed', 'First-time client', null, 'system'),
('f50e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440003', '950e8400-e29b-41d4-a716-446655440002', 'b50e8400-e29b-41d4-a716-446655440002', '2024-02-15', '14:00:00', '15:00:00', 'confirmed', 'Regular client - prefers medium pressure', null, 'system'),
('f50e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440002', '950e8400-e29b-41d4-a716-446655440003', 'b50e8400-e29b-41d4-a716-446655440004', '2024-02-16', '11:00:00', '12:30:00', 'confirmed', 'Anti-aging treatment', true, 'system');

-- Verify the data was inserted correctly
SELECT 'Locations' as table_name, COUNT(*) as count FROM locations
UNION ALL
SELECT 'Treatment Categories', COUNT(*) FROM treatment_categories
UNION ALL
SELECT 'Treatments', COUNT(*) FROM treatments
UNION ALL
SELECT 'Client Profiles', COUNT(*) FROM client_profiles
UNION ALL
SELECT 'Room Types', COUNT(*) FROM room_types
UNION ALL
SELECT 'Rooms', COUNT(*) FROM rooms
UNION ALL
SELECT 'Equipment', COUNT(*) FROM equipment
UNION ALL
SELECT 'Room Equipment', COUNT(*) FROM room_equipment
UNION ALL
SELECT 'Treatment Equipment Requirements', COUNT(*) FROM treatment_equipment_requirements
UNION ALL
SELECT 'Room Bookings', COUNT(*) FROM room_bookings;
