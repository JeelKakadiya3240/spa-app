-- Complete Sample Data Population Script
-- Run this script to populate your spa management system with sample data

-- First, let's clear any existing data in proper dependency order
DO $$ 
BEGIN
    -- Clear data in reverse dependency order to avoid foreign key violations
    DELETE FROM stock_adjustments;
    DELETE FROM product_transactions;
    DELETE FROM appointment_treatments;
    DELETE FROM package_sessions;
    DELETE FROM client_packages;
    DELETE FROM room_bookings;
    DELETE FROM appointments;
    DELETE FROM room_equipment;
    DELETE FROM treatment_equipment_requirements;
    DELETE FROM treatment_location_settings;
    DELETE FROM treatment_addon_associations;
    DELETE FROM products;
    DELETE FROM product_categories;
    DELETE FROM packages;
    DELETE FROM package_treatments;
    DELETE FROM clients;
    DELETE FROM client_profiles;
    DELETE FROM treatments;
    DELETE FROM treatment_categories;
    DELETE FROM rooms;
    DELETE FROM equipment;
    DELETE FROM room_types;
    DELETE FROM users;
    DELETE FROM locations;
    DELETE FROM promotions;
END $$;

-- Insert Treatment Categories
INSERT INTO treatment_categories (id, name, description, created_at) VALUES
('cat-1', 'Facial Treatments', 'Rejuvenating facial services', NOW()),
('cat-2', 'Body Treatments', 'Full body wellness treatments', NOW()),
('cat-3', 'Massage Therapy', 'Therapeutic massage services', NOW()),
('cat-4', 'Wellness Services', 'Holistic wellness treatments', NOW());

-- Insert Locations
INSERT INTO locations (id, name, address, city, state, zip_code, phone, email, created_at) VALUES
('loc-1', 'Downtown Spa', '123 Main Street', 'New York', 'NY', '10001', '(555) 123-4567', 'downtown@spa.com', NOW()),
('loc-2', 'Uptown Wellness', '456 Park Avenue', 'New York', 'NY', '10002', '(555) 234-5678', 'uptown@spa.com', NOW()),
('loc-3', 'Seaside Retreat', '789 Ocean Drive', 'Miami', 'FL', '33101', '(555) 345-6789', 'seaside@spa.com', NOW());

-- Insert Room Types
INSERT INTO room_types (id, name, description, created_at) VALUES
('rt-1', 'Treatment Room', 'Standard treatment room for individual services', NOW()),
('rt-2', 'Couples Suite', 'Spacious room for couples treatments', NOW()),
('rt-3', 'Relaxation Lounge', 'Quiet space for pre/post treatment relaxation', NOW()),
('rt-4', 'Consultation Room', 'Private room for client consultations', NOW());

-- Insert Equipment
INSERT INTO equipment (id, name, category, description, created_at) VALUES
('eq-1', 'Massage Table', 'Furniture', 'Professional massage table', NOW()),
('eq-2', 'Facial Steamer', 'Skincare', 'Professional facial steaming equipment', NOW()),
('eq-3', 'Hot Stone Warmer', 'Massage', 'Equipment for hot stone treatments', NOW()),
('eq-4', 'Aromatherapy Diffuser', 'Ambiance', 'Essential oil diffusion system', NOW()),
('eq-5', 'Sound System', 'Ambiance', 'Relaxing music and sound system', NOW());

-- Insert Rooms
INSERT INTO rooms (id, name, location_id, room_type_id, capacity, is_active, created_at) VALUES
('room-1', 'Serenity Suite 1', 'loc-1', 'rt-1', 1, true, NOW()),
('room-2', 'Serenity Suite 2', 'loc-1', 'rt-1', 1, true, NOW()),
('room-3', 'Couples Paradise', 'loc-1', 'rt-2', 2, true, NOW()),
('room-4', 'Ocean View 1', 'loc-2', 'rt-1', 1, true, NOW()),
('room-5', 'Ocean View 2', 'loc-2', 'rt-1', 1, true, NOW()),
('room-6', 'Relaxation Lounge', 'loc-2', 'rt-3', 6, true, NOW()),
('room-7', 'Beachside Suite', 'loc-3', 'rt-2', 2, true, NOW()),
('room-8', 'Consultation Room', 'loc-3', 'rt-4', 2, true, NOW());

-- Insert Room Equipment Associations
INSERT INTO room_equipment (room_id, equipment_id, quantity, created_at) VALUES
('room-1', 'eq-1', 1, NOW()),
('room-1', 'eq-4', 1, NOW()),
('room-1', 'eq-5', 1, NOW()),
('room-2', 'eq-1', 1, NOW()),
('room-2', 'eq-2', 1, NOW()),
('room-2', 'eq-4', 1, NOW()),
('room-3', 'eq-1', 2, NOW()),
('room-3', 'eq-3', 1, NOW()),
('room-3', 'eq-4', 1, NOW()),
('room-4', 'eq-1', 1, NOW()),
('room-4', 'eq-5', 1, NOW()),
('room-5', 'eq-1', 1, NOW()),
('room-5', 'eq-2', 1, NOW()),
('room-6', 'eq-4', 2, NOW()),
('room-6', 'eq-5', 1, NOW()),
('room-7', 'eq-1', 2, NOW()),
('room-7', 'eq-3', 1, NOW()),
('room-8', 'eq-4', 1, NOW());

-- Insert Users
INSERT INTO users (id, email, first_name, last_name, role, location_id, is_active, created_at) VALUES
('user-1', 'admin@spa.com', 'Sarah', 'Johnson', 'admin', 'loc-1', true, NOW()),
('user-2', 'manager@spa.com', 'Michael', 'Chen', 'manager', 'loc-1', true, NOW()),
('user-3', 'therapist1@spa.com', 'Emma', 'Williams', 'therapist', 'loc-1', true, NOW()),
('user-4', 'therapist2@spa.com', 'David', 'Brown', 'therapist', 'loc-2', true, NOW()),
('user-5', 'receptionist@spa.com', 'Lisa', 'Davis', 'receptionist', 'loc-2', true, NOW()),
('user-6', 'therapist3@spa.com', 'Maria', 'Garcia', 'therapist', 'loc-3', true, NOW());

-- Insert Treatments
INSERT INTO treatments (id, name, description, duration, price, category_id, is_active, created_at) VALUES
('treat-1', 'Signature Facial', 'Customized facial treatment for all skin types', 60, 120.00, 'cat-1', true, NOW()),
('treat-2', 'Deep Tissue Massage', 'Therapeutic massage targeting muscle tension', 90, 150.00, 'cat-3', true, NOW()),
('treat-3', 'Hot Stone Massage', 'Relaxing massage with heated stones', 75, 140.00, 'cat-3', true, NOW()),
('treat-4', 'Body Wrap Treatment', 'Detoxifying full body treatment', 90, 180.00, 'cat-2', true, NOW()),
('treat-5', 'Couples Massage', 'Side-by-side massage for two people', 60, 280.00, 'cat-3', true, NOW()),
('treat-6', 'Anti-Aging Facial', 'Advanced facial targeting signs of aging', 75, 160.00, 'cat-1', true, NOW()),
('treat-7', 'Aromatherapy Massage', 'Relaxing massage with essential oils', 60, 130.00, 'cat-3', true, NOW()),
('treat-8', 'Express Facial', 'Quick refreshing facial treatment', 30, 80.00, 'cat-1', true, NOW());

-- Insert Product Categories
INSERT INTO product_categories (id, name, description, created_at) VALUES
('pcat-1', 'Skincare', 'Professional skincare products', NOW()),
('pcat-2', 'Aromatherapy', 'Essential oils and aromatherapy products', NOW()),
('pcat-3', 'Wellness', 'Health and wellness supplements', NOW()),
('pcat-4', 'Gift Items', 'Spa gift items and accessories', NOW());

-- Insert Products
INSERT INTO products (id, name, description, price, category_id, stock_quantity, is_active, created_at) VALUES
('prod-1', 'Hydrating Face Serum', 'Professional grade hydrating serum', 45.00, 'pcat-1', 25, true, NOW()),
('prod-2', 'Lavender Essential Oil', 'Pure lavender essential oil', 28.00, 'pcat-2', 15, true, NOW()),
('prod-3', 'Vitamin C Moisturizer', 'Anti-aging moisturizer with Vitamin C', 38.00, 'pcat-1', 20, true, NOW()),
('prod-4', 'Relaxation Tea Blend', 'Herbal tea for relaxation', 18.00, 'pcat-3', 30, true, NOW()),
('prod-5', 'Spa Gift Certificate', 'Gift certificate for spa services', 100.00, 'pcat-4', 100, true, NOW()),
('prod-6', 'Exfoliating Body Scrub', 'Natural body exfoliant', 32.00, 'pcat-1', 18, true, NOW());

-- Insert Clients
INSERT INTO clients (id, first_name, last_name, email, phone, date_of_birth, preferred_location_id, membership_type, created_at) VALUES
('client-1', 'Jennifer', 'Smith', 'jennifer.smith@email.com', '(555) 111-2222', '1985-03-15', 'loc-1', 'premium', NOW()),
('client-2', 'Robert', 'Johnson', 'robert.johnson@email.com', '(555) 222-3333', '1978-07-22', 'loc-1', 'standard', NOW()),
('client-3', 'Amanda', 'Wilson', 'amanda.wilson@email.com', '(555) 333-4444', '1992-11-08', 'loc-2', 'premium', NOW()),
('client-4', 'Christopher', 'Lee', 'chris.lee@email.com', '(555) 444-5555', '1980-05-12', 'loc-2', 'standard', NOW()),
('client-5', 'Michelle', 'Taylor', 'michelle.taylor@email.com', '(555) 555-6666', '1987-09-30', 'loc-3', 'premium', NOW()),
('client-6', 'Daniel', 'Anderson', 'daniel.anderson@email.com', '(555) 666-7777', '1975-12-03', 'loc-1', 'standard', NOW());

-- Insert Packages
INSERT INTO packages (id, name, description, price, sessions_included, validity_days, is_active, created_at) VALUES
('pkg-1', 'Wellness Package', '3 massage sessions + 2 facials', 450.00, 5, 180, true, NOW()),
('pkg-2', 'Couples Retreat', '2 couples massages + spa access', 600.00, 2, 90, true, NOW()),
('pkg-3', 'Monthly Maintenance', '4 treatments of your choice', 400.00, 4, 30, true, NOW()),
('pkg-4', 'Ultimate Relaxation', '6 premium treatments', 800.00, 6, 365, true, NOW());

-- Insert Sample Appointments (for the next 30 days)
INSERT INTO appointments (id, client_id, treatment_id, staff_id, location_id, room_id, appointment_date, start_time, end_time, status, created_at) VALUES
('appt-1', 'client-1', 'treat-1', 'user-3', 'loc-1', 'room-1', CURRENT_DATE + INTERVAL '1 day', '10:00:00', '11:00:00', 'confirmed', NOW()),
('appt-2', 'client-2', 'treat-2', 'user-3', 'loc-1', 'room-2', CURRENT_DATE + INTERVAL '1 day', '14:00:00', '15:30:00', 'confirmed', NOW()),
('appt-3', 'client-3', 'treat-3', 'user-4', 'loc-2', 'room-4', CURRENT_DATE + INTERVAL '2 days', '11:00:00', '12:15:00', 'confirmed', NOW()),
('appt-4', 'client-4', 'treat-1', 'user-4', 'loc-2', 'room-5', CURRENT_DATE + INTERVAL '3 days', '15:00:00', '16:00:00', 'pending', NOW()),
('appt-5', 'client-5', 'treat-5', 'user-6', 'loc-3', 'room-7', CURRENT_DATE + INTERVAL '4 days', '13:00:00', '14:00:00', 'confirmed', NOW()),
('appt-6', 'client-6', 'treat-4', 'user-3', 'loc-1', 'room-1', CURRENT_DATE + INTERVAL '5 days', '16:00:00', '17:30:00', 'confirmed', NOW());

-- Insert Sample Room Bookings
INSERT INTO room_bookings (id, room_id, booked_by_user_id, booking_date, start_time, end_time, purpose, status, created_at) VALUES
('booking-1', 'room-6', 'user-2', CURRENT_DATE + INTERVAL '1 day', '09:00:00', '17:00:00', 'Staff training session', 'confirmed', NOW()),
('booking-2', 'room-8', 'user-1', CURRENT_DATE + INTERVAL '2 days', '10:00:00', '12:00:00', 'Client consultation', 'confirmed', NOW()),
('booking-3', 'room-3', 'user-3', CURRENT_DATE + INTERVAL '3 days', '18:00:00', '20:00:00', 'Special event setup', 'pending', NOW());

-- Verify data insertion
SELECT 
  'users' as table_name, COUNT(*) as record_count FROM users
UNION ALL
SELECT 'locations', COUNT(*) FROM locations
UNION ALL
SELECT 'treatments', COUNT(*) FROM treatments
UNION ALL
SELECT 'rooms', COUNT(*) FROM rooms
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'appointments', COUNT(*) FROM appointments
UNION ALL
SELECT 'room_bookings', COUNT(*) FROM room_bookings
UNION ALL
SELECT 'packages', COUNT(*) FROM packages
UNION ALL
SELECT 'products', COUNT(*) FROM products;
