-- Complete Sample Data Population Script
-- Run this script to populate your spa management system with sample data

-- First, let's clear any existing data safely (only if tables exist)
DO $$ 
DECLARE
    tbl_name TEXT;
    tables_to_clear TEXT[] := ARRAY[
        'stock_adjustments',
        'product_transactions', 
        'appointment_treatments',
        'package_sessions',
        'client_packages',
        'room_bookings',
        'appointments',
        'room_equipment',
        'treatment_equipment_requirements',
        'treatment_location_settings',
        'treatment_addon_associations',
        'products',
        'product_categories',
        'packages',
        'package_treatments',
        'clients',
        'client_profiles',
        'treatments',
        'treatment_categories',
        'rooms',
        'equipment',
        'room_types',
        'users',
        'locations',
        'promotions'
    ];
BEGIN
    FOREACH tbl_name IN ARRAY tables_to_clear
    LOOP
        IF EXISTS (SELECT FROM information_schema.tables WHERE information_schema.tables.table_name = tbl_name) THEN
            EXECUTE 'DELETE FROM ' || tbl_name;
            RAISE NOTICE 'Cleared table: %', tbl_name;
        ELSE
            RAISE NOTICE 'Table does not exist, skipping: %', tbl_name;
        END IF;
    END LOOP;
END $$;

-- Insert Treatment Categories
INSERT INTO treatment_categories (id, name, description, created_at) VALUES
('cat-1', 'Facial Treatments', 'Rejuvenating facial services', NOW()),
('cat-2', 'Body Treatments', 'Full body wellness treatments', NOW()),
('cat-3', 'Massage Therapy', 'Therapeutic massage services', NOW()),
('cat-4', 'Wellness Services', 'Holistic wellness treatments', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Insert Locations
INSERT INTO locations (id, name, address, city, state, zip_code, phone, email, created_at) VALUES
('loc-1', 'Downtown Spa', '123 Main Street', 'New York', 'NY', '10001', '(555) 123-4567', 'downtown@spa.com', NOW()),
('loc-2', 'Uptown Wellness', '456 Park Avenue', 'New York', 'NY', '10002', '(555) 234-5678', 'uptown@spa.com', NOW()),
('loc-3', 'Seaside Retreat', '789 Ocean Drive', 'Miami', 'FL', '33101', '(555) 345-6789', 'seaside@spa.com', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    address = EXCLUDED.address,
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    zip_code = EXCLUDED.zip_code,
    phone = EXCLUDED.phone,
    email = EXCLUDED.email,
    updated_at = NOW();

-- Insert Room Types
INSERT INTO room_types (id, name, description, created_at) VALUES
('rt-1', 'Treatment Room', 'Standard treatment room for individual services', NOW()),
('rt-2', 'Couples Suite', 'Spacious room for couples treatments', NOW()),
('rt-3', 'Relaxation Lounge', 'Quiet space for pre/post treatment relaxation', NOW()),
('rt-4', 'Consultation Room', 'Private room for client consultations', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Insert Equipment
INSERT INTO equipment (id, name, category, description, created_at) VALUES
('eq-1', 'Massage Table', 'Furniture', 'Professional massage table', NOW()),
('eq-2', 'Facial Steamer', 'Skincare', 'Professional facial steaming equipment', NOW()),
('eq-3', 'Hot Stone Warmer', 'Massage', 'Equipment for hot stone treatments', NOW()),
('eq-4', 'Aromatherapy Diffuser', 'Ambiance', 'Essential oil diffusion system', NOW()),
('eq-5', 'Sound System', 'Ambiance', 'Relaxing music and sound system', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Insert Rooms
INSERT INTO rooms (id, name, location_id, room_type_id, capacity, is_active, created_at) VALUES
('room-1', 'Serenity Suite 1', 'loc-1', 'rt-1', 1, true, NOW()),
('room-2', 'Serenity Suite 2', 'loc-1', 'rt-1', 1, true, NOW()),
('room-3', 'Couples Paradise', 'loc-1', 'rt-2', 2, true, NOW()),
('room-4', 'Ocean View 1', 'loc-2', 'rt-1', 1, true, NOW()),
('room-5', 'Ocean View 2', 'loc-2', 'rt-1', 1, true, NOW()),
('room-6', 'Relaxation Lounge', 'loc-2', 'rt-3', 6, true, NOW()),
('room-7', 'Beachside Suite', 'loc-3', 'rt-2', 2, true, NOW()),
('room-8', 'Consultation Room', 'loc-3', 'rt-4', 2, true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    location_id = EXCLUDED.location_id,
    room_type_id = EXCLUDED.room_type_id,
    capacity = EXCLUDED.capacity,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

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
('room-8', 'eq-4', 1, NOW())
ON CONFLICT (room_id, equipment_id) DO UPDATE SET
    quantity = EXCLUDED.quantity,
    updated_at = NOW();

-- Insert Users
INSERT INTO users (id, email, first_name, last_name, role, location_id, is_active, created_at) VALUES
('user-1', 'admin@spa.com', 'Sarah', 'Johnson', 'admin', 'loc-1', true, NOW()),
('user-2', 'manager@spa.com', 'Michael', 'Chen', 'manager', 'loc-1', true, NOW()),
('user-3', 'therapist1@spa.com', 'Emma', 'Williams', 'therapist', 'loc-1', true, NOW()),
('user-4', 'therapist2@spa.com', 'David', 'Brown', 'therapist', 'loc-2', true, NOW()),
('user-5', 'receptionist@spa.com', 'Lisa', 'Davis', 'receptionist', 'loc-2', true, NOW()),
('user-6', 'therapist3@spa.com', 'Maria', 'Garcia', 'therapist', 'loc-3', true, NOW())
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    role = EXCLUDED.role,
    location_id = EXCLUDED.location_id,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Treatments
INSERT INTO treatments (id, name, description, duration, price, category_id, is_active, created_at) VALUES
('treat-1', 'Signature Facial', 'Customized facial treatment for all skin types', 60, 120.00, 'cat-1', true, NOW()),
('treat-2', 'Deep Tissue Massage', 'Therapeutic massage targeting muscle tension', 90, 150.00, 'cat-3', true, NOW()),
('treat-3', 'Hot Stone Massage', 'Relaxing massage with heated stones', 75, 140.00, 'cat-3', true, NOW()),
('treat-4', 'Body Wrap Treatment', 'Detoxifying full body treatment', 90, 180.00, 'cat-2', true, NOW()),
('treat-5', 'Couples Massage', 'Side-by-side massage for two people', 60, 280.00, 'cat-3', true, NOW()),
('treat-6', 'Anti-Aging Facial', 'Advanced facial targeting signs of aging', 75, 160.00, 'cat-1', true, NOW()),
('treat-7', 'Aromatherapy Massage', 'Relaxing massage with essential oils', 60, 130.00, 'cat-3', true, NOW()),
('treat-8', 'Express Facial', 'Quick refreshing facial treatment', 30, 80.00, 'cat-1', true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    duration = EXCLUDED.duration,
    price = EXCLUDED.price,
    category_id = EXCLUDED.category_id,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Product Categories
INSERT INTO product_categories (id, name, description, created_at) VALUES
('pcat-1', 'Skincare', 'Professional skincare products', NOW()),
('pcat-2', 'Aromatherapy', 'Essential oils and aromatherapy products', NOW()),
('pcat-3', 'Wellness', 'Health and wellness supplements', NOW()),
('pcat-4', 'Gift Items', 'Spa gift items and accessories', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Insert Products
INSERT INTO products (id, name, description, price, category_id, stock_quantity, is_active, created_at) VALUES
('prod-1', 'Hydrating Face Serum', 'Professional grade hydrating serum', 45.00, 'pcat-1', 25, true, NOW()),
('prod-2', 'Lavender Essential Oil', 'Pure lavender essential oil', 28.00, 'pcat-2', 15, true, NOW()),
('prod-3', 'Vitamin C Moisturizer', 'Anti-aging moisturizer with Vitamin C', 38.00, 'pcat-1', 20, true, NOW()),
('prod-4', 'Relaxation Tea Blend', 'Herbal tea for relaxation', 18.00, 'pcat-3', 30, true, NOW()),
('prod-5', 'Spa Gift Certificate', 'Gift certificate for spa services', 100.00, 'pcat-4', 100, true, NOW()),
('prod-6', 'Exfoliating Body Scrub', 'Natural body exfoliant', 32.00, 'pcat-1', 18, true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    category_id = EXCLUDED.category_id,
    stock_quantity = EXCLUDED.stock_quantity,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Clients (only if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE information_schema.tables.table_name = 'clients') THEN
        INSERT INTO clients (id, first_name, last_name, email, phone, date_of_birth, preferred_location_id, membership_type, created_at) VALUES
        ('client-1', 'Jennifer', 'Smith', 'jennifer.smith@email.com', '(555) 111-2222', '1985-03-15', 'loc-1', 'premium', NOW()),
        ('client-2', 'Robert', 'Johnson', 'robert.johnson@email.com', '(555) 222-3333', '1978-07-22', 'loc-1', 'standard', NOW()),
        ('client-3', 'Amanda', 'Wilson', 'amanda.wilson@email.com', '(555) 333-4444', '1992-11-08', 'loc-2', 'premium', NOW()),
        ('client-4', 'Christopher', 'Lee', 'chris.lee@email.com', '(555) 444-5555', '1980-05-12', 'loc-2', 'standard', NOW()),
        ('client-5', 'Michelle', 'Taylor', 'michelle.taylor@email.com', '(555) 555-6666', '1987-09-30', 'loc-3', 'premium', NOW()),
        ('client-6', 'Daniel', 'Anderson', 'daniel.anderson@email.com', '(555) 666-7777', '1975-12-03', 'loc-1', 'standard', NOW())
        ON CONFLICT (id) DO UPDATE SET
            first_name = EXCLUDED.first_name,
            last_name = EXCLUDED.last_name,
            email = EXCLUDED.email,
            phone = EXCLUDED.phone,
            date_of_birth = EXCLUDED.date_of_birth,
            preferred_location_id = EXCLUDED.preferred_location_id,
            membership_type = EXCLUDED.membership_type,
            updated_at = NOW();
        RAISE NOTICE 'Inserted clients data';
    ELSE
        RAISE NOTICE 'Clients table does not exist, skipping client data insertion';
    END IF;
END $$;

-- Insert Packages
INSERT INTO packages (id, name, description, price, sessions_included, validity_days, is_active, created_at) VALUES
('pkg-1', 'Wellness Package', '3 massage sessions + 2 facials', 450.00, 5, 180, true, NOW()),
('pkg-2', 'Couples Retreat', '2 couples massages + spa access', 600.00, 2, 90, true, NOW()),
('pkg-3', 'Monthly Maintenance', '4 treatments of your choice', 400.00, 4, 30, true, NOW()),
('pkg-4', 'Ultimate Relaxation', '6 premium treatments', 800.00, 6, 365, true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    sessions_included = EXCLUDED.sessions_included,
    validity_days = EXCLUDED.validity_days,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Sample Appointments (only if both clients and appointments tables exist)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE information_schema.tables.table_name = 'appointments') 
       AND EXISTS (SELECT FROM information_schema.tables WHERE information_schema.tables.table_name = 'clients') THEN
        INSERT INTO appointments (id, client_id, treatment_id, staff_id, location_id, room_id, appointment_date, start_time, end_time, status, created_at) VALUES
        ('appt-1', 'client-1', 'treat-1', 'user-3', 'loc-1', 'room-1', CURRENT_DATE + INTERVAL '1 day', '10:00:00', '11:00:00', 'confirmed', NOW()),
        ('appt-2', 'client-2', 'treat-2', 'user-3', 'loc-1', 'room-2', CURRENT_DATE + INTERVAL '1 day', '14:00:00', '15:30:00', 'confirmed', NOW()),
        ('appt-3', 'client-3', 'treat-3', 'user-4', 'loc-2', 'room-4', CURRENT_DATE + INTERVAL '2 days', '11:00:00', '12:15:00', 'confirmed', NOW()),
        ('appt-4', 'client-4', 'treat-1', 'user-4', 'loc-2', 'room-5', CURRENT_DATE + INTERVAL '3 days', '15:00:00', '16:00:00', 'pending', NOW()),
        ('appt-5', 'client-5', 'treat-5', 'user-6', 'loc-3', 'room-7', CURRENT_DATE + INTERVAL '4 days', '13:00:00', '14:00:00', 'confirmed', NOW()),
        ('appt-6', 'client-6', 'treat-4', 'user-3', 'loc-1', 'room-1', CURRENT_DATE + INTERVAL '5 days', '16:00:00', '17:30:00', 'confirmed', NOW())
        ON CONFLICT (id) DO UPDATE SET
            client_id = EXCLUDED.client_id,
            treatment_id = EXCLUDED.treatment_id,
            staff_id = EXCLUDED.staff_id,
            location_id = EXCLUDED.location_id,
            room_id = EXCLUDED.room_id,
            appointment_date = EXCLUDED.appointment_date,
            start_time = EXCLUDED.start_time,
            end_time = EXCLUDED.end_time,
            status = EXCLUDED.status,
            updated_at = NOW();
        RAISE NOTICE 'Inserted appointments data';
    ELSE
        RAISE NOTICE 'Appointments or clients table does not exist, skipping appointments data insertion';
    END IF;
END $$;

-- Insert Sample Room Bookings
INSERT INTO room_bookings (id, room_id, booked_by_user_id, booking_date, start_time, end_time, purpose, status, created_at) VALUES
('booking-1', 'room-6', 'user-2', CURRENT_DATE + INTERVAL '1 day', '09:00:00', '17:00:00', 'Staff training session', 'confirmed', NOW()),
('booking-2', 'room-8', 'user-1', CURRENT_DATE + INTERVAL '2 days', '10:00:00', '12:00:00', 'Client consultation', 'confirmed', NOW()),
('booking-3', 'room-3', 'user-3', CURRENT_DATE + INTERVAL '3 days', '18:00:00', '20:00:00', 'Special event setup', 'pending', NOW())
ON CONFLICT (id) DO UPDATE SET
    room_id = EXCLUDED.room_id,
    booked_by_user_id = EXCLUDED.booked_by_user_id,
    booking_date = EXCLUDED.booking_date,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    purpose = EXCLUDED.purpose,
    status = EXCLUDED.status,
    updated_at = NOW();

-- Verify data insertion with safe table checking
DO $$
DECLARE
    tbl_name TEXT;
    record_count INTEGER;
    tables_to_check TEXT[] := ARRAY['users', 'locations', 'treatments', 'rooms', 'clients', 'appointments', 'room_bookings', 'packages', 'products'];
BEGIN
    RAISE NOTICE '=== DATA INSERTION VERIFICATION ===';
    FOREACH tbl_name IN ARRAY tables_to_check
    LOOP
        IF EXISTS (SELECT FROM information_schema.tables WHERE information_schema.tables.table_name = tbl_name) THEN
            EXECUTE 'SELECT COUNT(*) FROM ' || tbl_name INTO record_count;
            RAISE NOTICE '% table: % records', tbl_name, record_count;
        ELSE
            RAISE NOTICE '% table: does not exist', tbl_name;
        END IF;
    END LOOP;
    RAISE NOTICE '=== VERIFICATION COMPLETE ===';
END $$;
