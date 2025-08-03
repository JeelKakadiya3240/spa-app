-- Complete Sample Data Population Script
-- This script creates tables with consistent UUID primary keys and populates them with sample data

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create tables with consistent UUID primary keys
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    phone TEXT,
    email TEXT,
    timezone TEXT DEFAULT 'America/New_York',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS treatment_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#3B82F6',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#10B981',
    icon TEXT DEFAULT 'door-open',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT,
    description TEXT,
    is_portable BOOLEAN DEFAULT false,
    requires_booking BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    room_type_id UUID REFERENCES room_types(id),
    capacity INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_equipment (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    equipment_id UUID REFERENCES equipment(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(room_id, equipment_id)
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    full_name TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'therapist', 'receptionist')),
    location_id UUID REFERENCES locations(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS treatments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    duration INTEGER, -- in minutes
    base_price DECIMAL(10,2),
    category_id UUID REFERENCES treatment_categories(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10,2),
    category_id UUID REFERENCES product_categories(id),
    stock_quantity INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    full_name TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    email TEXT UNIQUE,
    phone TEXT,
    date_of_birth DATE,
    preferred_location_id UUID REFERENCES locations(id),
    membership_type TEXT DEFAULT 'standard' CHECK (membership_type IN ('standard', 'premium', 'vip')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS packages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10,2),
    sessions_included INTEGER DEFAULT 1,
    validity_days INTEGER DEFAULT 365,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id),
    treatment_id UUID REFERENCES treatments(id),
    staff_id UUID REFERENCES users(id),
    location_id UUID REFERENCES locations(id),
    room_id UUID REFERENCES rooms(id),
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
    notes TEXT,
    total_price DECIMAL(10,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES rooms(id),
    booked_by_user_id UUID REFERENCES users(id),
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    purpose TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Clear existing data safely
DO $$ 
DECLARE
    tbl_name TEXT;
    tables_to_clear TEXT[] := ARRAY[
        'room_bookings',
        'appointments',
        'room_equipment',
        'products',
        'product_categories',
        'packages',
        'clients',
        'treatments',
        'treatment_categories',
        'rooms',
        'equipment',
        'room_types',
        'users',
        'locations'
    ];
BEGIN
    FOREACH tbl_name IN ARRAY tables_to_clear
    LOOP
        IF EXISTS (SELECT FROM information_schema.tables WHERE information_schema.tables.table_name = tbl_name AND information_schema.tables.table_schema = 'public') THEN
            EXECUTE 'DELETE FROM ' || tbl_name;
            RAISE NOTICE 'Cleared table: %', tbl_name;
        ELSE
            RAISE NOTICE 'Table does not exist, skipping: %', tbl_name;
        END IF;
    END LOOP;
END $$;

-- Insert Treatment Categories with specific UUIDs for consistency
INSERT INTO treatment_categories (id, name, description, color, created_at) VALUES
('11111111-1111-1111-1111-111111111111', 'Facial Treatments', 'Rejuvenating facial services', '#F59E0B', NOW()),
('22222222-2222-2222-2222-222222222222', 'Body Treatments', 'Full body wellness treatments', '#10B981', NOW()),
('33333333-3333-3333-3333-333333333333', 'Massage Therapy', 'Therapeutic massage services', '#8B5CF6', NOW()),
('44444444-4444-4444-4444-444444444444', 'Wellness Services', 'Holistic wellness treatments', '#06B6D4', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    color = EXCLUDED.color,
    updated_at = NOW();

-- Insert Locations with specific UUIDs
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, created_at) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Downtown Spa', 'downtown-spa', '123 Main Street', 'New York', 'NY', '10001', '(555) 123-4567', 'downtown@spa.com', NOW()),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Uptown Wellness', 'uptown-wellness', '456 Park Avenue', 'New York', 'NY', '10002', '(555) 234-5678', 'uptown@spa.com', NOW()),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Seaside Retreat', 'seaside-retreat', '789 Ocean Drive', 'Miami', 'FL', '33101', '(555) 345-6789', 'seaside@spa.com', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    address = EXCLUDED.address,
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    zip_code = EXCLUDED.zip_code,
    phone = EXCLUDED.phone,
    email = EXCLUDED.email,
    updated_at = NOW();

-- Insert Room Types with specific UUIDs
INSERT INTO room_types (id, name, description, color, icon, created_at) VALUES
('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Treatment Room', 'Standard treatment room for individual services', '#3B82F6', 'bed', NOW()),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Couples Suite', 'Spacious room for couples treatments', '#EC4899', 'heart', NOW()),
('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Relaxation Lounge', 'Quiet space for pre/post treatment relaxation', '#10B981', 'armchair', NOW()),
('gggggggg-gggg-gggg-gggg-gggggggggggg', 'Consultation Room', 'Private room for client consultations', '#F59E0B', 'user-check', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    color = EXCLUDED.color,
    icon = EXCLUDED.icon,
    updated_at = NOW();

-- Insert Equipment with specific UUIDs
INSERT INTO equipment (id, name, category, description, is_portable, requires_booking, created_at) VALUES
('hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', 'Massage Table', 'Furniture', 'Professional massage table', false, false, NOW()),
('iiiiiiii-iiii-iiii-iiii-iiiiiiiiiiii', 'Facial Steamer', 'Skincare', 'Professional facial steaming equipment', true, false, NOW()),
('jjjjjjjj-jjjj-jjjj-jjjj-jjjjjjjjjjjj', 'Hot Stone Warmer', 'Massage', 'Equipment for hot stone treatments', true, true, NOW()),
('kkkkkkkk-kkkk-kkkk-kkkk-kkkkkkkkkkkk', 'Aromatherapy Diffuser', 'Ambiance', 'Essential oil diffusion system', true, false, NOW()),
('llllllll-llll-llll-llll-llllllllllll', 'Sound System', 'Ambiance', 'Relaxing music and sound system', false, false, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    description = EXCLUDED.description,
    is_portable = EXCLUDED.is_portable,
    requires_booking = EXCLUDED.requires_booking,
    updated_at = NOW();

-- Insert Rooms with specific UUIDs
INSERT INTO rooms (id, name, location_id, room_type_id, capacity, is_active, created_at) VALUES
('mmmmmmmm-mmmm-mmmm-mmmm-mmmmmmmmmmmm', 'Serenity Suite 1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 1, true, NOW()),
('nnnnnnnn-nnnn-nnnn-nnnn-nnnnnnnnnnnn', 'Serenity Suite 2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 1, true, NOW()),
('oooooooo-oooo-oooo-oooo-oooooooooooo', 'Couples Paradise', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 2, true, NOW()),
('pppppppp-pppp-pppp-pppp-pppppppppppp', 'Ocean View 1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 1, true, NOW()),
('qqqqqqqq-qqqq-qqqq-qqqq-qqqqqqqqqqqq', 'Ocean View 2', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 1, true, NOW()),
('rrrrrrrr-rrrr-rrrr-rrrr-rrrrrrrrrrrr', 'Relaxation Lounge', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 6, true, NOW()),
('ssssssss-ssss-ssss-ssss-ssssssssssss', 'Beachside Suite', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 2, true, NOW()),
('tttttttt-tttt-tttt-tttt-tttttttttttt', 'Consultation Room', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'gggggggg-gggg-gggg-gggg-gggggggggggg', 2, true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    location_id = EXCLUDED.location_id,
    room_type_id = EXCLUDED.room_type_id,
    capacity = EXCLUDED.capacity,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Room Equipment Associations
INSERT INTO room_equipment (room_id, equipment_id, quantity, created_at) VALUES
('mmmmmmmm-mmmm-mmmm-mmmm-mmmmmmmmmmmm', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', 1, NOW()),
('mmmmmmmm-mmmm-mmmm-mmmm-mmmmmmmmmmmm', 'kkkkkkkk-kkkk-kkkk-kkkk-kkkkkkkkkkkk', 1, NOW()),
('mmmmmmmm-mmmm-mmmm-mmmm-mmmmmmmmmmmm', 'llllllll-llll-llll-llll-llllllllllll', 1, NOW()),
('nnnnnnnn-nnnn-nnnn-nnnn-nnnnnnnnnnnn', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', 1, NOW()),
('nnnnnnnn-nnnn-nnnn-nnnn-nnnnnnnnnnnn', 'iiiiiiii-iiii-iiii-iiii-iiiiiiiiiiii', 1, NOW()),
('nnnnnnnn-nnnn-nnnn-nnnn-nnnnnnnnnnnn', 'kkkkkkkk-kkkk-kkkk-kkkk-kkkkkkkkkkkk', 1, NOW()),
('oooooooo-oooo-oooo-oooo-oooooooooooo', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', 2, NOW()),
('oooooooo-oooo-oooo-oooo-oooooooooooo', 'jjjjjjjj-jjjj-jjjj-jjjj-jjjjjjjjjjjj', 1, NOW()),
('oooooooo-oooo-oooo-oooo-oooooooooooo', 'kkkkkkkk-kkkk-kkkk-kkkk-kkkkkkkkkkkk', 1, NOW()),
('pppppppp-pppp-pppp-pppp-pppppppppppp', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', 1, NOW()),
('pppppppp-pppp-pppp-pppp-pppppppppppp', 'llllllll-llll-llll-llll-llllllllllll', 1, NOW()),
('qqqqqqqq-qqqq-qqqq-qqqq-qqqqqqqqqqqq', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', 1, NOW()),
('qqqqqqqq-qqqq-qqqq-qqqq-qqqqqqqqqqqq', 'iiiiiiii-iiii-iiii-iiii-iiiiiiiiiiii', 1, NOW()),
('rrrrrrrr-rrrr-rrrr-rrrr-rrrrrrrrrrrr', 'kkkkkkkk-kkkk-kkkk-kkkk-kkkkkkkkkkkk', 2, NOW()),
('rrrrrrrr-rrrr-rrrr-rrrr-rrrrrrrrrrrr', 'llllllll-llll-llll-llll-llllllllllll', 1, NOW()),
('ssssssss-ssss-ssss-ssss-ssssssssssss', 'hhhhhhhh-hhhh-hhhh-hhhh-hhhhhhhhhhhh', 2, NOW()),
('ssssssss-ssss-ssss-ssss-ssssssssssss', 'jjjjjjjj-jjjj-jjjj-jjjj-jjjjjjjjjjjj', 1, NOW()),
('tttttttt-tttt-tttt-tttt-tttttttttttt', 'kkkkkkkk-kkkk-kkkk-kkkk-kkkkkkkkkkkk', 1, NOW())
ON CONFLICT (room_id, equipment_id) DO UPDATE SET
    quantity = EXCLUDED.quantity,
    updated_at = NOW();

-- Insert Users with specific UUIDs
INSERT INTO users (id, email, first_name, last_name, role, location_id, is_active, created_at) VALUES
('uuuuuuuu-uuuu-uuuu-uuuu-uuuuuuuuuuuu', 'admin@spa.com', 'Sarah', 'Johnson', 'admin', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true, NOW()),
('vvvvvvvv-vvvv-vvvv-vvvv-vvvvvvvvvvvv', 'manager@spa.com', 'Michael', 'Chen', 'manager', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true, NOW()),
('wwwwwwww-wwww-wwww-wwww-wwwwwwwwwwww', 'therapist1@spa.com', 'Emma', 'Williams', 'therapist', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true, NOW()),
('xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', 'therapist2@spa.com', 'David', 'Brown', 'therapist', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true, NOW()),
('yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy', 'receptionist@spa.com', 'Lisa', 'Davis', 'receptionist', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true, NOW()),
('zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz', 'therapist3@spa.com', 'Maria', 'Garcia', 'therapist', 'cccccccc-cccc-cccc-cccc-cccccccccccc', true, NOW())
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    role = EXCLUDED.role,
    location_id = EXCLUDED.location_id,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Treatments with specific UUIDs
INSERT INTO treatments (id, name, description, duration, base_price, category_id, is_active, created_at) VALUES
('11111111-aaaa-bbbb-cccc-111111111111', 'Signature Facial', 'Customized facial treatment for all skin types', 60, 120.00, '11111111-1111-1111-1111-111111111111', true, NOW()),
('22222222-aaaa-bbbb-cccc-222222222222', 'Deep Tissue Massage', 'Therapeutic massage targeting muscle tension', 90, 150.00, '33333333-3333-3333-3333-333333333333', true, NOW()),
('33333333-aaaa-bbbb-cccc-333333333333', 'Hot Stone Massage', 'Relaxing massage with heated stones', 75, 140.00, '33333333-3333-3333-3333-333333333333', true, NOW()),
('44444444-aaaa-bbbb-cccc-444444444444', 'Body Wrap Treatment', 'Detoxifying full body treatment', 90, 180.00, '22222222-2222-2222-2222-222222222222', true, NOW()),
('55555555-aaaa-bbbb-cccc-555555555555', 'Couples Massage', 'Side-by-side massage for two people', 60, 280.00, '33333333-3333-3333-3333-333333333333', true, NOW()),
('66666666-aaaa-bbbb-cccc-666666666666', 'Anti-Aging Facial', 'Advanced facial targeting signs of aging', 75, 160.00, '11111111-1111-1111-1111-111111111111', true, NOW()),
('77777777-aaaa-bbbb-cccc-777777777777', 'Aromatherapy Massage', 'Relaxing massage with essential oils', 60, 130.00, '33333333-3333-3333-3333-333333333333', true, NOW()),
('88888888-aaaa-bbbb-cccc-888888888888', 'Express Facial', 'Quick refreshing facial treatment', 30, 80.00, '11111111-1111-1111-1111-111111111111', true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    duration = EXCLUDED.duration,
    base_price = EXCLUDED.base_price,
    category_id = EXCLUDED.category_id,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Product Categories with specific UUIDs
INSERT INTO product_categories (id, name, description, created_at) VALUES
('aaaaaaaa-1111-2222-3333-aaaaaaaaaaaa', 'Skincare', 'Professional skincare products', NOW()),
('bbbbbbbb-1111-2222-3333-bbbbbbbbbbbb', 'Aromatherapy', 'Essential oils and aromatherapy products', NOW()),
('cccccccc-1111-2222-3333-cccccccccccc', 'Wellness', 'Health and wellness supplements', NOW()),
('dddddddd-1111-2222-3333-dddddddddddd', 'Gift Items', 'Spa gift items and accessories', NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Insert Products with specific UUIDs
INSERT INTO products (id, name, description, price, category_id, stock_quantity, is_active, created_at) VALUES
('11111111-2222-3333-4444-111111111111', 'Hydrating Face Serum', 'Professional grade hydrating serum', 45.00, 'aaaaaaaa-1111-2222-3333-aaaaaaaaaaaa', 25, true, NOW()),
('22222222-2222-3333-4444-222222222222', 'Lavender Essential Oil', 'Pure lavender essential oil', 28.00, 'bbbbbbbb-1111-2222-3333-bbbbbbbbbbbb', 15, true, NOW()),
('33333333-2222-3333-4444-333333333333', 'Vitamin C Moisturizer', 'Anti-aging moisturizer with Vitamin C', 38.00, 'aaaaaaaa-1111-2222-3333-aaaaaaaaaaaa', 20, true, NOW()),
('44444444-2222-3333-4444-444444444444', 'Relaxation Tea Blend', 'Herbal tea for relaxation', 18.00, 'cccccccc-1111-2222-3333-cccccccccccc', 30, true, NOW()),
('55555555-2222-3333-4444-555555555555', 'Spa Gift Certificate', 'Gift certificate for spa services', 100.00, 'dddddddd-1111-2222-3333-dddddddddddd', 100, true, NOW()),
('66666666-2222-3333-4444-666666666666', 'Exfoliating Body Scrub', 'Natural body exfoliant', 32.00, 'aaaaaaaa-1111-2222-3333-aaaaaaaaaaaa', 18, true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    category_id = EXCLUDED.category_id,
    stock_quantity = EXCLUDED.stock_quantity,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Clients with specific UUIDs
INSERT INTO clients (id, first_name, last_name, email, phone, date_of_birth, preferred_location_id, membership_type, created_at) VALUES
('aaaaaaaa-bbbb-cccc-dddd-111111111111', 'Jennifer', 'Smith', 'jennifer.smith@email.com', '(555) 111-2222', '1985-03-15', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'premium', NOW()),
('bbbbbbbb-bbbb-cccc-dddd-222222222222', 'Robert', 'Johnson', 'robert.johnson@email.com', '(555) 222-3333', '1978-07-22', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'standard', NOW()),
('cccccccc-bbbb-cccc-dddd-333333333333', 'Amanda', 'Wilson', 'amanda.wilson@email.com', '(555) 333-4444', '1992-11-08', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'premium', NOW()),
('dddddddd-bbbb-cccc-dddd-444444444444', 'Christopher', 'Lee', 'chris.lee@email.com', '(555) 444-5555', '1980-05-12', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'standard', NOW()),
('eeeeeeee-bbbb-cccc-dddd-555555555555', 'Michelle', 'Taylor', 'michelle.taylor@email.com', '(555) 555-6666', '1987-09-30', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'premium', NOW()),
('ffffffff-bbbb-cccc-dddd-666666666666', 'Daniel', 'Anderson', 'daniel.anderson@email.com', '(555) 666-7777', '1975-12-03', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'standard', NOW())
ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    date_of_birth = EXCLUDED.date_of_birth,
    preferred_location_id = EXCLUDED.preferred_location_id,
    membership_type = EXCLUDED.membership_type,
    updated_at = NOW();

-- Insert Packages with specific UUIDs
INSERT INTO packages (id, name, description, price, sessions_included, validity_days, is_active, created_at) VALUES
('aaaaaaaa-cccc-dddd-eeee-111111111111', 'Wellness Package', '3 massage sessions + 2 facials', 450.00, 5, 180, true, NOW()),
('bbbbbbbb-cccc-dddd-eeee-222222222222', 'Couples Retreat', '2 couples massages + spa access', 600.00, 2, 90, true, NOW()),
('cccccccc-cccc-dddd-eeee-333333333333', 'Monthly Maintenance', '4 treatments of your choice', 400.00, 4, 30, true, NOW()),
('dddddddd-cccc-dddd-eeee-444444444444', 'Ultimate Relaxation', '6 premium treatments', 800.00, 6, 365, true, NOW())
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    sessions_included = EXCLUDED.sessions_included,
    validity_days = EXCLUDED.validity_days,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Insert Sample Appointments with specific UUIDs
INSERT INTO appointments (id, client_id, treatment_id, staff_id, location_id, room_id, appointment_date, start_time, end_time, status, total_price, created_at) VALUES
('aaaaaaaa-dddd-eeee-ffff-111111111111', 'aaaaaaaa-bbbb-cccc-dddd-111111111111', '11111111-aaaa-bbbb-cccc-111111111111', 'wwwwwwww-wwww-wwww-wwww-wwwwwwwwwwww', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'mmmmmmmm-mmmm-mmmm-mmmm-mmmmmmmmmmmm', CURRENT_DATE + INTERVAL '1 day', '10:00:00', '11:00:00', 'confirmed', 120.00, NOW()),
('bbbbbbbb-dddd-eeee-ffff-222222222222', 'bbbbbbbb-bbbb-cccc-dddd-222222222222', '22222222-aaaa-bbbb-cccc-222222222222', 'wwwwwwww-wwww-wwww-wwww-wwwwwwwwwwww', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'nnnnnnnn-nnnn-nnnn-nnnn-nnnnnnnnnnnn', CURRENT_DATE + INTERVAL '1 day', '14:00:00', '15:30:00', 'confirmed', 150.00, NOW()),
('cccccccc-dddd-eeee-ffff-333333333333', 'cccccccc-bbbb-cccc-dddd-333333333333', '33333333-aaaa-bbbb-cccc-333333333333', 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'pppppppp-pppp-pppp-pppp-pppppppppppp', CURRENT_DATE + INTERVAL '2 days', '11:00:00', '12:15:00', 'confirmed', 140.00, NOW()),
('dddddddd-dddd-eeee-ffff-444444444444', 'dddddddd-bbbb-cccc-dddd-444444444444', '11111111-aaaa-bbbb-cccc-111111111111', 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'qqqqqqqq-qqqq-qqqq-qqqq-qqqqqqqqqqqq', CURRENT_DATE + INTERVAL '3 days', '15:00:00', '16:00:00', 'pending', 120.00, NOW()),
('eeeeeeee-dddd-eeee-ffff-555555555555', 'eeeeeeee-bbbb-cccc-dddd-555555555555', '55555555-aaaa-bbbb-cccc-555555555555', 'zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'ssssssss-ssss-ssss-ssss-ssssssssssss', CURRENT_DATE + INTERVAL '4 days', '13:00:00', '14:00:00', 'confirmed', 280.00, NOW()),
('ffffffff-dddd-eeee-ffff-666666666666', 'ffffffff-bbbb-cccc-dddd-666666666666', '44444444-aaaa-bbbb-cccc-444444444444', 'wwwwwwww-wwww-wwww-wwww-wwwwwwwwwwww', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'mmmmmmmm-mmmm-mmmm-mmmm-mmmmmmmmmmmm', CURRENT_DATE + INTERVAL '5 days', '16:00:00', '17:30:00', 'confirmed', 180.00, NOW())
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
    total_price = EXCLUDED.total_price,
    updated_at = NOW();

-- Insert Sample Room Bookings with specific UUIDs
INSERT INTO room_bookings (id, room_id, booked_by_user_id, booking_date, start_time, end_time, purpose, status, created_at) VALUES
('aaaaaaaa-eeee-ffff-gggg-111111111111', 'rrrrrrrr-rrrr-rrrr-rrrr-rrrrrrrrrrrr', 'vvvvvvvv-vvvv-vvvv-vvvv-vvvvvvvvvvvv', CURRENT_DATE + INTERVAL '1 day', '09:00:00', '17:00:00', 'Staff training session', 'confirmed', NOW()),
('bbbbbbbb-eeee-ffff-gggg-222222222222', 'tttttttt-tttt-tttt-tttt-tttttttttttt', 'uuuuuuuu-uuuu-uuuu-uuuu-uuuuuuuuuuuu', CURRENT_DATE + INTERVAL '2 days', '10:00:00', '12:00:00', 'Client consultation', 'confirmed', NOW()),
('cccccccc-eeee-ffff-gggg-333333333333', 'oooooooo-oooo-oooo-oooo-oooooooooooo', 'wwwwwwww-wwww-wwww-wwww-wwwwwwwwwwww', CURRENT_DATE + INTERVAL '3 days', '18:00:00', '20:00:00', 'Special event setup', 'pending', NOW())
ON CONFLICT (id) DO UPDATE SET
    room_id = EXCLUDED.room_id,
    booked_by_user_id = EXCLUDED.booked_by_user_id,
    booking_date = EXCLUDED.booking_date,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    purpose = EXCLUDED.purpose,
    status = EXCLUDED.status,
    updated_at = NOW();

-- Final verification
DO $$
DECLARE
    tbl_name TEXT;
    record_count INTEGER;
    tables_to_check TEXT[] := ARRAY['users', 'locations', 'treatments', 'rooms', 'clients', 'appointments', 'room_bookings', 'packages', 'products'];
BEGIN
    RAISE NOTICE '=== DATA INSERTION VERIFICATION ===';
    FOREACH tbl_name IN ARRAY tables_to_check
    LOOP
        EXECUTE 'SELECT COUNT(*) FROM ' || tbl_name INTO record_count;
        RAISE NOTICE '% table: % records', tbl_name, record_count;
    END LOOP;
    RAISE NOTICE '=== VERIFICATION COMPLETE ===';
    RAISE NOTICE 'Sample data population completed successfully!';
    RAISE NOTICE 'All tables created with UUID primary keys and consistent foreign key relationships.';
END $$;
