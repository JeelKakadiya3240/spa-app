-- Complete Database Schema Fix - Version 15
-- This script fixes the room_equipment column mismatch and other issues

-- Enable UUID extension first
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Function to safely delete from table if it exists
CREATE OR REPLACE FUNCTION safe_delete_from_table(tbl_name TEXT) RETURNS VOID AS $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND information_schema.tables.table_name = tbl_name) THEN
        EXECUTE format('DELETE FROM %I WHERE id IS NOT NULL', tbl_name);
        RAISE NOTICE 'Cleared data from table: %', tbl_name;
    ELSE
        RAISE NOTICE 'Table % does not exist, skipping deletion', tbl_name;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to safely drop table if it exists
CREATE OR REPLACE FUNCTION safe_drop_table(tbl_name TEXT) RETURNS VOID AS $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND information_schema.tables.table_name = tbl_name) THEN
        EXECUTE format('DROP TABLE %I CASCADE', tbl_name);
        RAISE NOTICE 'Dropped table: %', tbl_name;
    ELSE
        RAISE NOTICE 'Table % does not exist, skipping drop', tbl_name;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Safely clean up existing data in correct order (child tables first, respecting all foreign keys)
SELECT safe_delete_from_table('stock_adjustments');
SELECT safe_delete_from_table('product_transactions');
SELECT safe_delete_from_table('room_bookings');
SELECT safe_delete_from_table('appointments');
SELECT safe_delete_from_table('room_equipment');
SELECT safe_delete_from_table('treatment_equipment_requirements');
SELECT safe_delete_from_table('treatment_addon_associations');
SELECT safe_delete_from_table('package_session_usage');
SELECT safe_delete_from_table('package_sessions');
SELECT safe_delete_from_table('package_treatments');
SELECT safe_delete_from_table('package_products');
SELECT safe_delete_from_table('package_locations');
SELECT safe_delete_from_table('client_packages');
SELECT safe_delete_from_table('client_profiles');
SELECT safe_delete_from_table('rooms');
SELECT safe_delete_from_table('room_types');
SELECT safe_delete_from_table('equipment');
SELECT safe_delete_from_table('treatments');
SELECT safe_delete_from_table('treatment_categories');
SELECT safe_delete_from_table('product_inventory');
SELECT safe_delete_from_table('products');
SELECT safe_delete_from_table('product_categories');
SELECT safe_delete_from_table('packages');
SELECT safe_delete_from_table('users');
SELECT safe_delete_from_table('locations');

-- Drop problematic tables to recreate them properly
SELECT safe_drop_table('room_equipment');
SELECT safe_drop_table('treatment_equipment_requirements');
SELECT safe_drop_table('treatment_addon_associations');
SELECT safe_drop_table('client_profiles');
SELECT safe_drop_table('users');
SELECT safe_drop_table('packages');
SELECT safe_drop_table('package_sessions');
SELECT safe_drop_table('package_treatments');
SELECT safe_drop_table('package_products');
SELECT safe_drop_table('package_locations');
SELECT safe_drop_table('package_session_usage');
SELECT safe_drop_table('products');

-- Drop the helper functions
DROP FUNCTION safe_delete_from_table(TEXT);
DROP FUNCTION safe_drop_table(TEXT);

-- Create all tables with proper structure and relationships

-- Locations table (parent table - no foreign keys)
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    phone VARCHAR(20),
    email VARCHAR(255),
    timezone VARCHAR(50) NOT NULL DEFAULT 'America/New_York',
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Users table (references locations) - Fixed full_name handling
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'manager', 'staff', 'therapist', 'receptionist')),
    location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Treatment Categories table (parent table)
CREATE TABLE IF NOT EXISTS treatment_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    icon VARCHAR(50) DEFAULT 'sparkles',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Treatments table (references treatment_categories)
CREATE TABLE IF NOT EXISTS treatments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL DEFAULT 60,
    base_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    category VARCHAR(100),
    treatment_categories UUID REFERENCES treatment_categories(id) ON DELETE SET NULL,
    consent_required BOOLEAN DEFAULT false,
    consent_text TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Room Types table (parent table)
CREATE TABLE IF NOT EXISTS room_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    icon VARCHAR(50) DEFAULT 'bed',
    allows_multiple_rooms BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Equipment table (parent table)
CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    is_portable BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Rooms table (references locations and room_types)
CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    capacity INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Client Profiles table (parent table for bookings) - Fixed full_name handling
CREATE TABLE IF NOT EXISTS client_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    membership_number VARCHAR(50) UNIQUE,
    qr_code VARCHAR(100) UNIQUE,
    date_of_birth DATE,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    medical_conditions TEXT,
    allergies TEXT,
    medications TEXT,
    marketing_consent BOOLEAN DEFAULT false,
    notes TEXT,
    membership_type VARCHAR(50) DEFAULT 'standard' CHECK (membership_type IN ('standard', 'premium', 'vip')),
    total_spent DECIMAL(10,2) DEFAULT 0.00,
    preferred_therapist VARCHAR(255),
    total_visits INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Product Categories table (parent table)
CREATE TABLE IF NOT EXISTS product_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Products table (references product_categories) - REMOVED requires_prescription column
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    brand VARCHAR(255),
    category_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
    base_retail_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    description TEXT,
    sku VARCHAR(100) UNIQUE,
    size_volume VARCHAR(50),
    unit VARCHAR(20) DEFAULT 'each',
    is_taxable BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Packages table (corrected structure to match comprehensive-packages.ts)
CREATE TABLE IF NOT EXISTS packages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    total_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    expires_months INTEGER NOT NULL DEFAULT 6,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Package Products table (references packages and products)
CREATE TABLE IF NOT EXISTS package_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(package_id, product_id)
);

-- Package Locations table (references packages and locations)
CREATE TABLE IF NOT EXISTS package_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    custom_price DECIMAL(10,2) NULL,
    assigned_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(package_id, location_id)
);

-- Package Treatments table (references packages and treatments)
CREATE TABLE IF NOT EXISTS package_treatments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(package_id, treatment_id)
);

-- Package Sessions table (references clients and packages)
CREATE TABLE IF NOT EXISTS package_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    total_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
    sessions_remaining INTEGER NOT NULL DEFAULT 0,
    total_sessions INTEGER NOT NULL DEFAULT 0,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'completed')),
    payment_method VARCHAR(50),
    payment_reference VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Package Session Usage table (references package_sessions and treatments)
CREATE TABLE IF NOT EXISTS package_session_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    package_session_id UUID NOT NULL REFERENCES package_sessions(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Appointments table (references clients and locations)
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    payment_method VARCHAR(50) CHECK (payment_method IN ('cash', 'card', 'online', 'package')),
    payment_status VARCHAR(50) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Room Bookings table (references rooms and clients)
CREATE TABLE IF NOT EXISTS room_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    client_id UUID REFERENCES client_profiles(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    booking_type VARCHAR(50) DEFAULT 'appointment' CHECK (booking_type IN ('appointment', 'maintenance', 'blocked', 'event')),
    status VARCHAR(50) DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Product Inventory table (references products and locations)
CREATE TABLE IF NOT EXISTS product_inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    current_stock INTEGER DEFAULT 0,
    reorder_level INTEGER DEFAULT 5,
    unit_cost DECIMAL(10,2) DEFAULT 0.00,
    location_price DECIMAL(10,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(product_id, location_id)
);

-- Product Transactions table (references products and locations)
CREATE TABLE IF NOT EXISTS product_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('sale', 'purchase', 'adjustment', 'return', 'transfer')),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    reference_id UUID,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Stock Adjustments table (references products and locations)
CREATE TABLE IF NOT EXISTS stock_adjustments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    adjustment_type VARCHAR(50) NOT NULL CHECK (adjustment_type IN ('increase', 'decrease', 'correction')),
    quantity_change INTEGER NOT NULL,
    reason VARCHAR(255),
    notes TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Room Equipment table - FIXED to match existing structure (using is_built_in instead of is_permanent)
CREATE TABLE IF NOT EXISTS room_equipment (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1,
    is_built_in BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(room_id, equipment_id)
);

-- Treatment Equipment Requirements table
CREATE TABLE IF NOT EXISTS treatment_equipment_requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    is_required BOOLEAN DEFAULT true,
    quantity_needed INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(treatment_id, equipment_id)
);

-- Treatment Addon Associations table
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    is_recommended BOOLEAN DEFAULT false,
    discount_percentage DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(treatment_id, addon_treatment_id)
);

-- Insert sample data with proper UUIDs

-- Insert Locations first (no foreign key dependencies)
INSERT INTO locations (id, name, address, city, state, zip_code, phone, email, timezone, slug, description, is_active, created_at, updated_at) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa', '123 Main Street', 'New York', 'NY', '10001', '(212) 555-0101', 'downtown@jsospa.com', 'America/New_York', 'downtown-spa', 'Our flagship location in the heart of Manhattan', true, now(), now()),
('550e8400-e29b-41d4-a716-446655440002', 'Uptown Wellness', '456 Park Avenue', 'New York', 'NY', '10021', '(212) 555-0102', 'uptown@jsospa.com', 'America/New_York', 'uptown-wellness', 'Luxury wellness center on the Upper East Side', true, now(), now()),
('550e8400-e29b-41d4-a716-446655440003', 'Brooklyn Heights', '789 Brooklyn Heights Promenade', 'Brooklyn', 'NY', '11201', '(718) 555-0103', 'brooklyn@jsospa.com', 'America/New_York', 'brooklyn-heights', 'Scenic spa with Manhattan skyline views', true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Users (references locations)
INSERT INTO users (id, email, first_name, last_name, full_name, phone, role, location_id, is_active, created_at, updated_at) VALUES
('450e8400-e29b-41d4-a716-446655440001', 'admin@jsospa.com', 'John', 'Admin', 'John Admin', '(555) 000-0001', 'admin', '550e8400-e29b-41d4-a716-446655440001', true, now(), now()),
('450e8400-e29b-41d4-a716-446655440002', 'manager.downtown@jsospa.com', 'Sarah', 'Manager', 'Sarah Manager', '(555) 000-0002', 'manager', '550e8400-e29b-41d4-a716-446655440001', true, now(), now()),
('450e8400-e29b-41d4-a716-446655440003', 'therapist.lisa@jsospa.com', 'Lisa', 'Thompson', 'Lisa Thompson', '(555) 000-0003', 'therapist', '550e8400-e29b-41d4-a716-446655440001', true, now(), now()),
('450e8400-e29b-41d4-a716-446655440004', 'therapist.maria@jsospa.com', 'Maria', 'Rodriguez', 'Maria Rodriguez', '(555) 000-0004', 'therapist', '550e8400-e29b-41d4-a716-446655440002', true, now(), now()),
('450e8400-e29b-41d4-a716-446655440005', 'staff.anna@jsospa.com', 'Anna', 'Johnson', 'Anna Johnson', '(555) 000-0005', 'staff', '550e8400-e29b-41d4-a716-446655440002', true, now(), now()),
('450e8400-e29b-41d4-a716-446655440006', 'receptionist@jsospa.com', 'Emily', 'Davis', 'Emily Davis', '(555) 000-0006', 'receptionist', '550e8400-e29b-41d4-a716-446655440003', true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Treatment Categories
INSERT INTO treatment_categories (id, name, description, color, icon, is_active, created_at, updated_at) VALUES
('950e8400-e29b-41d4-a716-446655440001', 'Massage', 'Therapeutic and relaxation massage treatments', '#10B981', 'hand', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440002', 'Facial', 'Skincare and facial treatments', '#F59E0B', 'sparkles', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440003', 'Skincare', 'Advanced skincare treatments', '#8B5CF6', 'zap', true, now(), now()),
('950e8400-e29b-41d4-a716-446655440004', 'Body', 'Full body treatments and wraps', '#EF4444', 'user', true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Treatments (references treatment_categories)
INSERT INTO treatments (id, name, description, duration, base_price, category, treatment_categories, consent_required, consent_text, is_active, created_at, updated_at) VALUES
('850e8400-e29b-41d4-a716-446655440001', 'Swedish Massage', 'Classic relaxation massage with long, flowing strokes', 60, 120.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440002', 'Deep Tissue Massage', 'Therapeutic massage targeting deep muscle layers', 90, 160.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', true, 'This treatment may cause temporary discomfort. Please inform your therapist of any pain or discomfort.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440003', 'European Facial', 'Classic facial with cleansing, exfoliation, and moisturizing', 60, 95.00, 'Facial', '950e8400-e29b-41d4-a716-446655440002', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440004', 'Anti-Aging Facial', 'Advanced facial targeting signs of aging', 75, 125.00, 'Facial', '950e8400-e29b-41d4-a716-446655440002', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440005', 'Hot Stone Massage', 'Relaxing massage using heated volcanic stones', 75, 145.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440006', 'Microdermabrasion', 'Exfoliating treatment for skin renewal', 45, 85.00, 'Skincare', '950e8400-e29b-41d4-a716-446655440003', true, 'This treatment involves skin exfoliation. Please inform us of any skin sensitivities.', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440007', 'Body Wrap', 'Detoxifying and moisturizing full-body treatment', 90, 140.00, 'Body', '950e8400-e29b-41d4-a716-446655440004', false, null, true, now(), now()),
('850e8400-e29b-41d4-a716-446655440008', 'Reflexology', 'Therapeutic foot massage targeting pressure points', 45, 70.00, 'Massage', '950e8400-e29b-41d4-a716-446655440001', false, null, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Room Types
INSERT INTO room_types (id, name, description, color, icon, allows_multiple_rooms, is_active, created_at, updated_at) VALUES
('650e8400-e29b-41d4-a716-446655440001', 'Treatment Room', 'Private rooms for individual treatments', '#3B82F6', 'bed', false, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440002', 'Massage Room', 'Specialized rooms for massage therapy', '#10B981', 'hand', false, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440003', 'Facial Room', 'Dedicated rooms for facial treatments', '#F59E0B', 'sparkles', false, true, now(), now()),
('650e8400-e29b-41d4-a716-446655440004', 'Consultation Room', 'Private rooms for client consultations', '#8B5CF6', 'user-check', false, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Equipment
INSERT INTO equipment (id, name, description, category, is_portable, is_active, created_at, updated_at) VALUES
('750e8400-e29b-41d4-a716-446655440001', 'Massage Table', 'Professional adjustable massage table', 'Furniture', false, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440002', 'Facial Steamer', 'Professional facial steaming equipment', 'Skincare', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440003', 'Hot Stone Warmer', 'Electric warmer for hot stone therapy', 'Massage', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440004', 'LED Light Therapy', 'Professional LED light therapy device', 'Technology', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440005', 'Sound System', 'Bluetooth-enabled sound system', 'Audio', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440006', 'Air Purifier', 'HEPA air filtration system', 'Environmental', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440007', 'Heated Towel Cabinet', 'Cabinet for warming towels', 'Furniture', false, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440008', 'Aromatherapy Diffuser', 'Essential oil diffusion system', 'Aromatherapy', true, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Rooms (references locations and room_types)
INSERT INTO rooms (id, location_id, room_type_id, name, description, capacity, is_active, created_at, updated_at) VALUES
('350e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440001', 'Treatment Room 1', 'Private treatment room with adjustable lighting', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440002', 'Massage Room A', 'Quiet massage room with heated floors', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440003', 'Facial Suite', 'Dedicated facial room with specialized equipment', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440001', 'Treatment Room 1', 'Private treatment room with garden view', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440002', 'Massage Room B', 'Premium massage room with sound system', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440003', '650e8400-e29b-41d4-a716-446655440001', 'Treatment Room 1', 'Scenic treatment room with skyline view', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440003', '650e8400-e29b-41d4-a716-446655440004', 'Consultation Room', 'Private consultation space', 1, true, now(), now()),
('350e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440003', '650e8400-e29b-41d4-a716-446655440003', 'Facial Room', 'Specialized facial treatment room', 1, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Client Profiles
INSERT INTO client_profiles (
    id, email, phone, first_name, last_name, full_name, membership_number, qr_code,
    date_of_birth, address, city, state, zip_code, emergency_contact_name, emergency_contact_phone,
    medical_conditions, allergies, medications, marketing_consent, notes, membership_type,
    total_spent, preferred_therapist, total_visits, is_active, created_at, updated_at
) VALUES
('150e8400-e29b-41d4-a716-446655440001', 'sarah.johnson@email.com', '(555) 101-1001', 'Sarah', 'Johnson', 'Sarah Johnson', 'SPA-001', 'QR-SPA-001', '1985-03-15', '123 Oak Street', 'New York', 'NY', '10001', 'Mike Johnson', '(555) 101-1002', null, 'Shellfish', null, true, 'Prefers morning appointments', 'premium', 450.00, 'Lisa Thompson', 3, true, now(), now()),
('150e8400-e29b-41d4-a716-446655440002', 'michael.chen@email.com', '(555) 102-1003', 'Michael', 'Chen', 'Michael Chen', 'SPA-002', 'QR-SPA-002', '1990-07-22', '456 Pine Avenue', 'Brooklyn', 'NY', '11201', 'Jenny Chen', '(555) 102-1004', 'Hypertension', null, 'Lisinopril', false, 'Prefers deep tissue massage', 'standard', 320.00, 'Maria Rodriguez', 2, true, now(), now()),
('150e8400-e29b-41d4-a716-446655440003', 'emily.davis@email.com', '(555) 103-1005', 'Emily', 'Davis', 'Emily Davis', 'SPA-003', 'QR-SPA-003', '1988-11-08', '789 Maple Drive', 'Queens', 'NY', '11354', 'John Davis', '(555) 103-1006', null, 'Latex, Fragrances', null, true, 'Sensitive skin, prefers gentle treatments', 'premium', 680.00, 'Anna Johnson', 5, true, now(), now()),
('150e8400-e29b-41d4-a716-446655440004', 'david.wilson@email.com', '(555) 104-1007', 'David', 'Wilson', 'David Wilson', 'SPA-004', 'QR-SPA-004', '1982-05-30', '321 Elm Street', 'White Plains', 'NY', '10601', 'Susan Wilson', '(555) 104-1008', 'Diabetes Type 2', null, 'Metformin', true, 'Regular client, books monthly', 'vip', 1250.00, 'Lisa Thompson', 8, true, now(), now()),
('150e8400-e29b-41d4-a716-446655440005', 'jessica.brown@email.com', '(555) 105-1009', 'Jessica', 'Brown', 'Jessica Brown', 'SPA-005', 'QR-SPA-005', '1993-09-12', '654 Cedar Lane', 'New York', 'NY', '10021', 'Mark Brown', '(555) 105-1010', null, null, null, false, 'First-time client', 'standard', 95.00, null, 1, true, now(), now()),
('150e8400-e29b-41d4-a716-446655440006', 'robert.taylor@email.com', '(555) 106-1011', 'Robert', 'Taylor', 'Robert Taylor', 'SPA-006', 'QR-SPA-006', '1975-12-03', '987 Birch Road', 'Brooklyn', 'NY', '11201', 'Linda Taylor', '(555) 106-1012', 'Arthritis', 'Aspirin', 'Ibuprofen', true, 'Prefers therapeutic treatments', 'premium', 890.00, 'Maria Rodriguez', 6, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Product Categories
INSERT INTO product_categories (id, name, description, color, is_active, created_at, updated_at) VALUES
('850e8400-e29b-41d4-a716-446655440001', 'Skincare', 'Professional skincare products', '#F59E0B', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440002', 'Massage Oils', 'Therapeutic and aromatherapy oils', '#10B981', true, now(), now()),
('850e8400-e29b-41d4-a716-446655440003', 'Supplements', 'Health and wellness supplements', '#8B5CF6', true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Products (references product_categories) - REMOVED requires_prescription column
INSERT INTO products (id, name, brand, category_id, base_retail_price, description, sku, size_volume, unit, is_taxable, is_active, created_at, updated_at) VALUES
('750e8400-e29b-41d4-a716-446655440001', 'Vitamin C Serum', 'SkinLux', '850e8400-e29b-41d4-a716-446655440001', 45.00, 'Brightening vitamin C serum', 'SKL-VCS-30', '30ml', 'bottle', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440002', 'Lavender Massage Oil', 'AromaTherapy Pro', '850e8400-e29b-41d4-a716-446655440002', 25.00, 'Relaxing lavender massage oil', 'ATP-LMO-250', '250ml', 'bottle', true, true, now(), now()),
('750e8400-e29b-41d4-a716-446655440003', 'Collagen Supplement', 'WellnessPlus', '850e8400-e29b-41d4-a716-446655440003', 35.00, 'Marine collagen powder', 'WP-COL-300', '300g', 'container', true, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Packages
INSERT INTO packages (id, name, description, total_price, expires_months, is_active, created_at, updated_at) VALUES
('950e8400-e29b-41d4-a716-446655440001', 'Relaxation Package', '3 Swedish massages for ultimate relaxation', 320.00, 6, true, now(), now()),
('950e8400-e29b-41d4-a716-446655440002', 'Skincare Bundle', '4 facial treatments for glowing skin', 350.00, 4, true, now(), now()),
('950e8400-e29b-41d4-a716-446655440003', 'Complete Wellness', 'Comprehensive spa package with treatments and products', 750.00, 12, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Package Treatments (references packages and treatments)
INSERT INTO package_treatments (id, package_id, treatment_id, quantity, created_at, updated_at) VALUES
('a10e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440001', '850e8400-e29b-41d4-a716-446655440001', 3, now(), now()),
('a10e8400-e29b-41d4-a716-446655440002', '950e8400-e29b-41d4-a716-446655440002', '850e8400-e29b-41d4-a716-446655440003', 2, now(), now()),
('a10e8400-e29b-41d4-a716-446655440003', '950e8400-e29b-41d4-a716-446655440002', '850e8400-e29b-41d4-a716-446655440004', 2, now(), now()),
('a10e8400-e29b-41d4-a716-446655440004', '950e8400-e29b-41d4-a716-446655440003', '850e8400-e29b-41d4-a716-446655440001', 2, now(), now()),
('a10e8400-e29b-41d4-a716-446655440005', '950e8400-e29b-41d4-a716-446655440003', '850e8400-e29b-41d4-a716-446655440005', 1, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Package Products (references packages and products)
INSERT INTO package_products (id, package_id, product_id, quantity, created_at, updated_at) VALUES
('b10e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', 1, now(), now()),
('b10e8400-e29b-41d4-a716-446655440002', '950e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440001', 1, now(), now()),
('b10e8400-e29b-41d4-a716-446655440003', '950e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440002', 1, now(), now()),
('b10e8400-e29b-41d4-a716-446655440004', '950e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440003', 1, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Package Locations (references packages and locations)
INSERT INTO package_locations (id, package_id, location_id, is_active, custom_price, assigned_by, created_at, updated_at) VALUES
('c10e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', true, null, '450e8400-e29b-41d4-a716-446655440001', now(), now()),
('c10e8400-e29b-41d4-a716-446655440002', '950e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', true, 300.00, '450e8400-e29b-41d4-a716-446655440001', now(), now()),
('c10e8400-e29b-41d4-a716-446655440003', '950e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', true, null, '450e8400-e29b-41d4-a716-446655440001', now(), now()),
('c10e8400-e29b-41d4-a716-446655440004', '950e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', true, 700.00, '450e8400-e29b-41d4-a716-446655440001', now(), now()),
('c10e8400-e29b-41d4-a716-446655440005', '950e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', true, null, '450e8400-e29b-41d4-a716-446655440001', now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Package Sessions (references clients, packages, and locations)
INSERT INTO package_sessions (
    id, client_id, package_id, location_id, total_paid, sessions_remaining, total_sessions,
    purchased_at, expires_at, status, payment_method, payment_reference, notes, created_at, updated_at
) VALUES
('d10e8400-e29b-41d4-a716-446655440001', '150e8400-e29b-41d4-a716-446655440001', '950e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 320.00, 2, 3, now() - interval '30 days', now() + interval '150 days', 'active', 'card', 'PAY-001', 'Premium client package', now(), now()),
('d10e8400-e29b-41d4-a716-446655440002', '150e8400-e29b-41d4-a716-446655440003', '950e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', 350.00, 3, 4, now() - interval '15 days', now() + interval '105 days', 'active', 'online', 'PAY-002', 'Skincare focused package', now(), now()),
('d10e8400-e29b-41d4-a716-446655440003', '150e8400-e29b-41d4-a716-446655440004', '950e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 700.00, 4, 5, now() - interval '10 days', now() + interval '355 days', 'active', 'card', 'PAY-003', 'VIP complete wellness package', now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Appointments (references clients and locations)
INSERT INTO appointments (
    id, client_id, location_id, appointment_date, appointment_time,
    status, total_amount, payment_method, payment_status, notes,
    created_at, updated_at
) VALUES
('250e8400-e29b-41d4-a716-446655440001', '150e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', CURRENT_DATE + 1, '09:00:00', 'confirmed', 120.00, 'card', 'paid', 'Swedish massage appointment', now(), now()),
('250e8400-e29b-41d4-a716-446655440002', '150e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', CURRENT_DATE + 1, '10:30:00', 'confirmed', 160.00, 'online', 'paid', 'Deep tissue massage', now(), now()),
('250e8400-e29b-41d4-a716-446655440003', '150e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', CURRENT_DATE + 2, '14:00:00', 'scheduled', 95.00, 'cash', 'pending', 'European facial', now(), now()),
('250e8400-e29b-41d4-a716-446655440004', '150e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', CURRENT_DATE + 3, '11:00:00', 'confirmed', 145.00, 'card', 'paid', 'Hot stone massage', now(), now()),
('250e8400-e29b-41d4-a716-446655440005', '150e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', CURRENT_DATE + 4, '15:30:00', 'scheduled', 125.00, 'online', 'pending', 'Anti-aging facial', now(), now()),
('250e8400-e29b-41d4-a716-446655440006', '150e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440003', CURRENT_DATE + 5, '13:00:00', 'confirmed', 70.00, 'cash', 'paid', 'Reflexology session', now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Room Bookings (references rooms and clients)
INSERT INTO room_bookings (
    id, room_id, client_id, title, description, start_time, end_time,
    booking_type, status, notes, created_at, updated_at
) VALUES
('050e8400-e29b-41d4-a716-446655440001', '350e8400-e29b-41d4-a716-446655440001', '150e8400-e29b-41d4-a716-446655440001', 'Swedish Massage Session', 'Relaxing Swedish massage', now() + interval '1 day 9 hours', now() + interval '1 day 10 hours', 'appointment', 'confirmed', 'Client prefers morning appointments', now(), now()),
('050e8400-e29b-41d4-a716-446655440002', '350e8400-e29b-41d4-a716-446655440005', '150e8400-e29b-41d4-a716-446655440002', 'Deep Tissue Massage', 'Therapeutic deep tissue work', now() + interval '1 day 10.5 hours', now() + interval '1 day 12 hours', 'appointment', 'confirmed', 'Client has hypertension', now(), now()),
('050e8400-e29b-41d4-a716-446655440003', '350e8400-e29b-41d4-a716-446655440008', '150e8400-e29b-41d4-a716-446655440003', 'European Facial', 'Classic facial treatment', now() + interval '2 days 14 hours', now() + interval '2 days 15 hours', 'appointment', 'confirmed', 'Sensitive skin client', now(), now()),
('050e8400-e29b-41d4-a716-446655440004', '350e8400-e29b-41d4-a716-446655440002', '150e8400-e29b-41d4-a716-446655440004', 'Hot Stone Massage', 'Relaxing hot stone therapy', now() + interval '3 days 11 hours', now() + interval '3 days 12.25 hours', 'appointment', 'confirmed', 'Regular VIP client', now(), now()),
('050e8400-e29b-41d4-a716-446655440005', '350e8400-e29b-41d4-a716-446655440004', '150e8400-e29b-41d4-a716-446655440005', 'Anti-Aging Facial', 'Advanced anti-aging treatment', now() + interval '4 days 15.5 hours', now() + interval '4 days 16.75 hours', 'appointment', 'confirmed', 'First-time client', now(), now()),
('050e8400-e29b-41d4-a716-446655440006', '350e8400-e29b-41d4-a716-446655440006', '150e8400-e29b-41d4-a716-446655440006', 'Reflexology Session', 'Therapeutic foot massage', now() + interval '5 days 13 hours', now() + interval '5 days 13.75 hours', 'appointment', 'confirmed', 'Client has arthritis', now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert Product Inventory (references products and locations)
INSERT INTO product_inventory (id, product_id, location_id, current_stock, reorder_level, unit_cost, location_price, created_at, updated_at) VALUES
('650e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 15, 5, 30.00, 45.00, now(), now()),
('650e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 8, 3, 18.00, 25.00, now(), now()),
('650e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440002', 12, 4, 25.00, 35.00, now(), now()),
('650e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 20, 5, 30.00, 45.00, now(), now()),
('650e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 6, 3, 18.00, 25.00, now(), now()),
('650e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', 10, 4, 25.00, 35.00, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert relationship data - FIXED to use is_built_in instead of is_permanent
INSERT INTO room_equipment (id, room_id, equipment_id, quantity, is_built_in, is_active, created_at) VALUES
('a50e8400-e29b-41d4-a716-446655440001', '350e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', 1, true, true, now()),
('a50e8400-e29b-41d4-a716-446655440002', '350e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', 1, true, true, now()),
('a50e8400-e29b-41d4-a716-446655440003', '350e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440002', 1, true, true, now()),
('a50e8400-e29b-41d4-a716-446655440004', '350e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440001', 1, true, true, now()),
('a50e8400-e29b-41d4-a716-446655440005', '350e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440001', 1, true, true, now()),
('a50e8400-e29b-41d4-a716-446655440006', '350e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440001', 1, true, true, now()),
('a50e8400-e29b-41d4-a716-446655440007', '350e8400-e29b-41d4-a716-446655440007', '750e8400-e29b-41d4-a716-446655440005', 1, true, true, now()),
('a50e8400-e29b-41d4-a716-446655440008', '350e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440002', 1, true, true, now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO treatment_equipment_requirements (id, treatment_id, equipment_id, is_required, quantity_needed, created_at) VALUES
('b50e8400-e29b-41d4-a716-446655440001', '850e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', true, 1, now()),
('b50e8400-e29b-41d4-a716-446655440002', '850e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', true, 1, now()),
('b50e8400-e29b-41d4-a716-446655440003', '850e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440002', true, 1, now()),
('b50e8400-e29b-41d4-a716-446655440004', '850e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440002', true, 1, now()),
('b50e8400-e29b-41d4-a716-446655440005', '850e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440001', true, 1, now()),
('b50e8400-e29b-41d4-a716-446655440006', '850e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440003', true, 1, now()),
('b50e8400-e29b-41d4-a716-446655440007', '850e8400-e29b-41d4-a716-446655440006', '750e8400-e29b-41d4-a716-446655440002', true, 1, now()),
('b50e8400-e29b-41d4-a716-446655440008', '850e8400-e29b-41d4-a716-446655440008', '750e8400-e29b-41d4-a716-446655440001', true, 1, now())
ON CONFLICT (id) DO NOTHING;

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
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_product_inventory_product_location ON product_inventory(product_id, location_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_client_id ON package_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_package_id ON package_sessions(package_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_location_id ON package_sessions(location_id);
CREATE INDEX IF NOT EXISTS idx_package_treatments_package_id ON package_treatments(package_id);
CREATE INDEX IF NOT EXISTS idx_package_treatments_treatment_id ON package_treatments(treatment_id);
CREATE INDEX IF NOT EXISTS idx_package_products_package_id ON package_products(package_id);
CREATE INDEX IF NOT EXISTS idx_package_products_product_id ON package_products(product_id);
CREATE INDEX IF NOT EXISTS idx_package_locations_package_id ON package_locations(package_id);
CREATE INDEX IF NOT EXISTS idx_package_locations_location_id ON package_locations(location_id);
CREATE INDEX IF NOT EXISTS idx_room_equipment_room_id ON room_equipment(room_id);
CREATE INDEX IF NOT EXISTS idx_room_equipment_equipment_id ON room_equipment(equipment_id);

-- Verify the data was inserted correctly
DO $$
DECLARE
    location_count INTEGER;
    user_count INTEGER;
    treatment_count INTEGER;
    treatment_category_count INTEGER;
    client_count INTEGER;
    room_count INTEGER;
    appointment_count INTEGER;
    booking_count INTEGER;
    product_count INTEGER;
    package_count INTEGER;
    package_session_count INTEGER;
    package_treatment_count INTEGER;
    package_product_count INTEGER;
    package_location_count INTEGER;
    product_inventory_count INTEGER;
    room_equipment_count INTEGER;
    treatment_equipment_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations;
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO treatment_count FROM treatments;
    SELECT COUNT(*) INTO treatment_category_count FROM treatment_categories;
    SELECT COUNT(*) INTO client_count FROM client_profiles;
    SELECT COUNT(*) INTO room_count FROM rooms;
    SELECT COUNT(*) INTO appointment_count FROM appointments;
    SELECT COUNT(*) INTO booking_count FROM room_bookings;
    SELECT COUNT(*) INTO product_count FROM products;
    SELECT COUNT(*) INTO package_count FROM packages;
    SELECT COUNT(*) INTO package_session_count FROM package_sessions;
    SELECT COUNT(*) INTO package_treatment_count FROM package_treatments;
    SELECT COUNT(*) INTO package_product_count FROM package_products;
    SELECT COUNT(*) INTO package_location_count FROM package_locations;
    SELECT COUNT(*) INTO product_inventory_count FROM product_inventory;
    SELECT COUNT(*) INTO room_equipment_count FROM room_equipment;
    SELECT COUNT(*) INTO treatment_equipment_count FROM treatment_equipment_requirements;
    
    RAISE NOTICE 'Database populated successfully:';
    RAISE NOTICE '- Locations: %', location_count;
    RAISE NOTICE '- Users: %', user_count;
    RAISE NOTICE '- Treatment Categories: %', treatment_category_count;
    RAISE NOTICE '- Treatments: %', treatment_count;
    RAISE NOTICE '- Clients: %', client_count;
    RAISE NOTICE '- Rooms: %', room_count;
    RAISE NOTICE '- Appointments: %', appointment_count;
    RAISE NOTICE '- Room Bookings: %', booking_count;
    RAISE NOTICE '- Products: %', product_count;
    RAISE NOTICE '- Packages: %', package_count;
    RAISE NOTICE '- Package Sessions: %', package_session_count;
    RAISE NOTICE '- Package Treatments: %', package_treatment_count;
    RAISE NOTICE '- Package Products: %', package_product_count;
    RAISE NOTICE '- Package Locations: %', package_location_count;
    RAISE NOTICE '- Product Inventory: %', product_inventory_count;
    RAISE NOTICE '- Room Equipment: %', room_equipment_count;
    RAISE NOTICE '- Treatment Equipment Requirements: %', treatment_equipment_count;
END $$;
