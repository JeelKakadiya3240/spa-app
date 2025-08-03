-- Complete Room Booking System - Final Fix v5
-- This script handles existing data and creates missing tables with proper constraints

-- Drop existing tables if they exist to start fresh
DROP TABLE IF EXISTS booking_conflicts CASCADE;
DROP TABLE IF EXISTS equipment_bookings CASCADE;
DROP TABLE IF EXISTS room_bookings CASCADE;
DROP TABLE IF EXISTS treatment_room_requirements CASCADE;
DROP TABLE IF EXISTS treatment_equipment_requirements CASCADE;
DROP TABLE IF EXISTS room_equipment CASCADE;
DROP TABLE IF EXISTS equipment CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS room_types CASCADE;

-- Create treatment_categories table first (this was missing!)
CREATE TABLE IF NOT EXISTS treatment_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    icon VARCHAR(50) DEFAULT 'tag',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create basic tables if they don't exist
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    phone VARCHAR(20),
    email VARCHAR(255),
    timezone VARCHAR(100) DEFAULT 'America/New_York',
    business_hours JSONB DEFAULT '{"monday": {"open": "09:00", "close": "18:00"}, "tuesday": {"open": "09:00", "close": "18:00"}, "wednesday": {"open": "09:00", "close": "18:00"}, "thursday": {"open": "09:00", "close": "18:00"}, "friday": {"open": "09:00", "close": "18:00"}, "saturday": {"open": "10:00", "close": "16:00"}, "sunday": {"closed": true}}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create room_types table
CREATE TABLE IF NOT EXISTS room_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    icon VARCHAR(50) DEFAULT 'home',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create rooms table
CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    room_number VARCHAR(50),
    capacity INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(location_id, room_number)
);

-- Create equipment table
CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_portable BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create room_equipment table
CREATE TABLE IF NOT EXISTS room_equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    is_built_in BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(room_id, equipment_id)
);

-- Update treatments table to use treatment_categories foreign key
DO $$
BEGIN
    -- Check if treatments table exists and has the old structure
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
        -- Drop the old foreign key constraint if it exists
        ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_treatment_categories_fkey;
        
        -- Add the new foreign key column if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'treatments' AND column_name = 'category_id') THEN
            ALTER TABLE treatments ADD COLUMN category_id UUID REFERENCES treatment_categories(id) ON DELETE SET NULL;
        END IF;
        
        -- Remove the old treatment_categories column if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'treatments' AND column_name = 'treatment_categories') THEN
            ALTER TABLE treatments DROP COLUMN treatment_categories;
        END IF;
    ELSE
        -- Create treatments table with proper structure
        CREATE TABLE treatments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            description TEXT,
            duration INTEGER NOT NULL DEFAULT 60,
            price DECIMAL(10,2) DEFAULT 0.00,
            category_id UUID REFERENCES treatment_categories(id) ON DELETE SET NULL,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
    END IF;
END $$;

-- Create client_profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS client_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    full_name VARCHAR(255) GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    membership_number VARCHAR(50) UNIQUE,
    membership_type VARCHAR(50) DEFAULT 'standard',
    qr_code VARCHAR(255),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    medical_conditions TEXT,
    allergies TEXT,
    preferences JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user_profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    full_name VARCHAR(255) GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) DEFAULT 'staff',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create appointments table if it doesn't exist
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE RESTRICT,
    staff_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    payment_status VARCHAR(50) DEFAULT 'pending',
    status VARCHAR(50) DEFAULT 'scheduled',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create the room booking system tables with CORRECT constraints
CREATE TABLE room_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    client_id UUID REFERENCES client_profiles(id) ON DELETE CASCADE,
    staff_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Booking Details
    booking_type VARCHAR(50) NOT NULL DEFAULT 'appointment',
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Time Slots
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'confirmed',
    notes TEXT,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Constraints with CORRECT values
    CONSTRAINT valid_time_range CHECK (end_time > start_time),
    CONSTRAINT chk_booking_type CHECK (booking_type IN ('appointment', 'maintenance', 'blocked')),
    CONSTRAINT chk_status CHECK (status IN ('confirmed', 'cancelled', 'completed', 'no_show'))
);

-- Create equipment_bookings table
CREATE TABLE equipment_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    room_booking_id UUID NOT NULL REFERENCES room_bookings(id) ON DELETE CASCADE,
    
    -- Booking Details
    quantity_reserved INTEGER NOT NULL DEFAULT 1,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'reserved',
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_quantity CHECK (quantity_reserved > 0),
    CONSTRAINT valid_equipment_status CHECK (status IN ('reserved', 'in_use', 'returned', 'cancelled')),
    CONSTRAINT valid_equipment_time_range CHECK (end_time > start_time)
);

-- Create treatment_room_requirements table
CREATE TABLE treatment_room_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
    
    -- Requirement Details
    is_required BOOLEAN NOT NULL DEFAULT true,
    is_preferred BOOLEAN NOT NULL DEFAULT false,
    priority INTEGER NOT NULL DEFAULT 1,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    UNIQUE(treatment_id, room_type_id),
    CONSTRAINT valid_priority CHECK (priority > 0)
);

-- Create treatment_equipment_requirements table
CREATE TABLE treatment_equipment_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    
    -- Requirement Details
    quantity_required INTEGER NOT NULL DEFAULT 1,
    is_required BOOLEAN NOT NULL DEFAULT true,
    is_preferred BOOLEAN NOT NULL DEFAULT false,
    priority INTEGER NOT NULL DEFAULT 1,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    UNIQUE(treatment_id, equipment_id),
    CONSTRAINT valid_equipment_quantity CHECK (quantity_required > 0),
    CONSTRAINT valid_equipment_priority CHECK (priority > 0)
);

-- Create booking_conflicts table
CREATE TABLE booking_conflicts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Conflict Details
    conflict_type VARCHAR(100) NOT NULL,
    severity VARCHAR(50) NOT NULL DEFAULT 'medium',
    
    -- Related Records
    room_booking_id UUID REFERENCES room_bookings(id) ON DELETE CASCADE,
    conflicting_booking_id UUID REFERENCES room_bookings(id) ON DELETE CASCADE,
    equipment_id UUID REFERENCES equipment(id) ON DELETE CASCADE,
    
    -- Conflict Description
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Resolution
    status VARCHAR(50) NOT NULL DEFAULT 'unresolved',
    resolution_notes TEXT,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_conflict_type CHECK (conflict_type IN ('room_double_booking', 'equipment_shortage', 'staff_unavailable', 'maintenance_conflict')),
    CONSTRAINT valid_severity CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    CONSTRAINT valid_conflict_status CHECK (status IN ('unresolved', 'resolved', 'ignored'))
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_room_bookings_room_time ON room_bookings(room_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_room_bookings_status ON room_bookings(status);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_equipment_time ON equipment_bookings(equipment_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_status ON equipment_bookings(status);

-- Create utility functions
CREATE OR REPLACE FUNCTION check_room_availability(
    p_room_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    conflict_count INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO conflict_count
    FROM room_bookings
    WHERE room_id = p_room_id
      AND status NOT IN ('cancelled')
      AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
      AND (
          (start_time <= p_start_time AND end_time > p_start_time) OR
          (start_time < p_end_time AND end_time >= p_end_time) OR
          (start_time >= p_start_time AND end_time <= p_end_time)
      );
    
    RETURN conflict_count = 0;
END;
$$ LANGUAGE plpgsql;

-- Create trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
DROP TRIGGER IF EXISTS update_room_bookings_updated_at ON room_bookings;
CREATE TRIGGER update_room_bookings_updated_at
    BEFORE UPDATE ON room_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_equipment_bookings_updated_at ON equipment_bookings;
CREATE TRIGGER update_equipment_bookings_updated_at
    BEFORE UPDATE ON equipment_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data
DO $$
BEGIN
    -- Insert treatment categories first
    INSERT INTO treatment_categories (id, name, description, color, icon) VALUES
    ('950e8400-e29b-41d4-a716-446655440001', 'Massage', 'Therapeutic and relaxation massage treatments', '#10B981', 'hand'),
    ('950e8400-e29b-41d4-a716-446655440002', 'Facial', 'Skincare and facial treatments', '#F59E0B', 'sparkles'),
    ('950e8400-e29b-41d4-a716-446655440003', 'Skincare', 'Advanced skincare treatments', '#8B5CF6', 'zap'),
    ('950e8400-e29b-41d4-a716-446655440004', 'Body', 'Full body treatments and wraps', '#EF4444', 'user'),
    ('950e8400-e29b-41d4-a716-446655440005', 'Hair Removal', 'Waxing and hair removal services', '#06B6D4', 'scissors'),
    ('950e8400-e29b-41d4-a716-446655440006', 'Nail Care', 'Manicure and pedicure services', '#EC4899', 'palette')
    ON CONFLICT (name) DO NOTHING;

    -- Insert sample locations
    INSERT INTO locations (id, name, slug, address, city, state, phone, email) VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa', 'downtown-spa', '123 Main St', 'New York', 'NY', '(555) 123-4567', 'downtown@spa.com'),
    ('550e8400-e29b-41d4-a716-446655440002', 'Uptown Wellness', 'uptown-wellness', '456 Oak Ave', 'New York', 'NY', '(555) 987-6543', 'uptown@spa.com')
    ON CONFLICT (slug) DO NOTHING;

    -- Insert sample room types
    INSERT INTO room_types (id, name, description, color, icon) VALUES
    ('660e8400-e29b-41d4-a716-446655440001', 'Massage Room', 'Private rooms for massage treatments', '#10B981', 'bed'),
    ('660e8400-e29b-41d4-a716-446655440002', 'Facial Room', 'Specialized rooms for facial treatments', '#3B82F6', 'sparkles'),
    ('660e8400-e29b-41d4-a716-446655440003', 'Treatment Room', 'Multi-purpose treatment rooms', '#8B5CF6', 'home')
    ON CONFLICT (name) DO NOTHING;

    -- Insert sample rooms
    INSERT INTO rooms (id, location_id, room_type_id, name, room_number, capacity) VALUES
    ('770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', 'Serenity Room', 'R101', 1),
    ('770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440002', 'Glow Room', 'R102', 1),
    ('770e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440003', 'Harmony Room', 'R201', 1)
    ON CONFLICT (location_id, room_number) DO NOTHING;

    -- Insert sample equipment
    INSERT INTO equipment (id, name, description, is_portable) VALUES
    ('880e8400-e29b-41d4-a716-446655440001', 'Massage Table', 'Professional massage table', false),
    ('880e8400-e29b-41d4-a716-446655440002', 'Facial Steamer', 'Portable facial steamer', true),
    ('880e8400-e29b-41d4-a716-446655440003', 'Hot Stone Warmer', 'Electric hot stone warmer', true),
    ('880e8400-e29b-41d4-a716-446655440004', 'LED Light Therapy', 'Portable LED therapy device', true);

    -- Insert room equipment
    INSERT INTO room_equipment (room_id, equipment_id, quantity, is_built_in) VALUES
    ('770e8400-e29b-41d4-a716-446655440001', '880e8400-e29b-41d4-a716-446655440001', 1, true),
    ('770e8400-e29b-41d4-a716-446655440002', '880e8400-e29b-41d4-a716-446655440002', 1, false),
    ('770e8400-e29b-41d4-a716-446655440003', '880e8400-e29b-41d4-a716-446655440004', 1, false)
    ON CONFLICT (room_id, equipment_id) DO NOTHING;

    -- Insert sample treatments with proper category references
    INSERT INTO treatments (id, name, description, duration, price, category_id) VALUES
    ('990e8400-e29b-41d4-a716-446655440001', 'Swedish Massage', 'Relaxing full-body massage', 60, 120.00, '950e8400-e29b-41d4-a716-446655440001'),
    ('990e8400-e29b-41d4-a716-446655440002', 'Deep Tissue Massage', 'Therapeutic deep tissue massage', 90, 150.00, '950e8400-e29b-41d4-a716-446655440001'),
    ('990e8400-e29b-41d4-a716-446655440003', 'Hydrating Facial', 'Moisturizing facial treatment', 75, 100.00, '950e8400-e29b-41d4-a716-446655440002'),
    ('990e8400-e29b-41d4-a716-446655440004', 'Anti-Aging Facial', 'Advanced anti-aging treatment', 90, 180.00, '950e8400-e29b-41d4-a716-446655440002'),
    ('990e8400-e29b-41d4-a716-446655440005', 'Microdermabrasion', 'Exfoliating skin treatment', 60, 130.00, '950e8400-e29b-41d4-a716-446655440003'),
    ('990e8400-e29b-41d4-a716-446655440006', 'Body Wrap', 'Detoxifying body treatment', 90, 160.00, '950e8400-e29b-41d4-a716-446655440004'),
    ('990e8400-e29b-41d4-a716-446655440007', 'Eyebrow Shaping', 'Professional eyebrow waxing', 30, 45.00, '950e8400-e29b-41d4-a716-446655440005'),
    ('990e8400-e29b-41d4-a716-446655440008', 'Manicure', 'Classic nail care treatment', 45, 55.00, '950e8400-e29b-41d4-a716-446655440006');

    -- Insert sample clients
    INSERT INTO client_profiles (id, first_name, last_name, email, phone, membership_number, membership_type, medical_conditions, allergies, preferences) VALUES
    ('aa0e8400-e29b-41d4-a716-446655440001', 'Sarah', 'Johnson', 'sarah.johnson@email.com', '(555) 111-2222', 'MEM001', 'premium', 'Lower back pain', 'Latex', '{"preferred_pressure": "medium", "music_preference": "classical"}'),
    ('aa0e8400-e29b-41d4-a716-446655440002', 'Michael', 'Brown', 'michael.brown@email.com', '(555) 333-4444', 'MEM002', 'standard', 'None', 'None', '{"preferred_pressure": "firm", "temperature_preference": "warm"}'),
    ('aa0e8400-e29b-41d4-a716-446655440003', 'Emily', 'Davis', 'emily.davis@email.com', '(555) 555-6666', 'MEM003', 'vip', 'Sensitive skin', 'Fragrance', '{"skin_type": "sensitive", "preferred_products": "organic"}');

    -- Insert sample staff
    INSERT INTO user_profiles (id, first_name, last_name, email, role) VALUES
    ('bb0e8400-e29b-41d4-a716-446655440001', 'Jessica', 'Wilson', 'jessica.wilson@spa.com', 'therapist'),
    ('bb0e8400-e29b-41d4-a716-446655440002', 'David', 'Miller', 'david.miller@spa.com', 'therapist'),
    ('bb0e8400-e29b-41d4-a716-446655440003', 'Lisa', 'Anderson', 'lisa.anderson@spa.com', 'manager');

    -- Insert sample appointments
    INSERT INTO appointments (id, client_id, treatment_id, staff_id, appointment_date, start_time, end_time, total_amount, payment_status, status) VALUES
    ('450e8400-e29b-41d4-a716-446655440001', 'aa0e8400-e29b-41d4-a716-446655440001', '990e8400-e29b-41d4-a716-446655440001', 'bb0e8400-e29b-41d4-a716-446655440001', '2025-08-04', '10:00:00', '11:00:00', 120.00, 'paid', 'scheduled'),
    ('450e8400-e29b-41d4-a716-446655440002', 'aa0e8400-e29b-41d4-a716-446655440002', '990e8400-e29b-41d4-a716-446655440003', 'bb0e8400-e29b-41d4-a716-446655440002', '2025-08-04', '14:00:00', '15:15:00', 100.00, 'pending', 'scheduled');

    -- Insert sample room bookings with CORRECT booking_type values
    INSERT INTO room_bookings (id, room_id, appointment_id, client_id, title, description, start_time, end_time, booking_type, status, notes) VALUES
    ('150e8400-e29b-41d4-a716-446655440001', '770e8400-e29b-41d4-a716-446655440001', '450e8400-e29b-41d4-a716-446655440001', 'aa0e8400-e29b-41d4-a716-446655440001', 'Swedish Massage Session', 'Relaxing Swedish massage', '2025-08-04 10:00:00+00', '2025-08-04 11:00:00+00', 'appointment', 'confirmed', 'Client prefers morning appointments'),
    ('150e8400-e29b-41d4-a716-446655440002', '770e8400-e29b-41d4-a716-446655440002', '450e8400-e29b-41d4-a716-446655440002', 'aa0e8400-e29b-41d4-a716-446655440002', 'Hydrating Facial', 'Moisturizing facial treatment', '2025-08-04 14:00:00+00', '2025-08-04 15:15:00+00', 'appointment', 'confirmed', 'First-time client'),
    ('150e8400-e29b-41d4-a716-446655440003', '770e8400-e29b-41d4-a716-446655440003', null, null, 'Room Maintenance', 'Deep cleaning and equipment check', '2025-08-05 08:00:00+00', '2025-08-05 09:00:00+00', 'maintenance', 'confirmed', 'Monthly maintenance schedule');

    -- Insert treatment room requirements
    INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required, priority) VALUES
    ('990e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', true, 1),
    ('990e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440001', true, 1),
    ('990e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440002', true, 1),
    ('990e8400-e29b-41d4-a716-446655440004', '660e8400-e29b-41d4-a716-446655440002', true, 1)
    ON CONFLICT (treatment_id, room_type_id) DO NOTHING;

    -- Insert treatment equipment requirements
    INSERT INTO treatment_equipment_requirements (treatment_id, equipment_id, quantity_required, is_required, priority) VALUES
    ('990e8400-e29b-41d4-a716-446655440001', '880e8400-e29b-41d4-a716-446655440001', 1, true, 1),
    ('990e8400-e29b-41d4-a716-446655440002', '880e8400-e29b-41d4-a716-446655440001', 1, true, 1),
    ('990e8400-e29b-41d4-a716-446655440003', '880e8400-e29b-41d4-a716-446655440002', 1, true, 1),
    ('990e8400-e29b-41d4-a716-446655440004', '880e8400-e29b-41d4-a716-446655440004', 1, false, 2)
    ON CONFLICT (treatment_id, equipment_id) DO NOTHING;

END $$;

-- Final verification
SELECT 'Database setup completed successfully!' as status;
SELECT 'Treatment Categories: ' || COUNT(*) as treatment_categories_count FROM treatment_categories;
SELECT 'Locations: ' || COUNT(*) as locations_count FROM locations;
SELECT 'Room Types: ' || COUNT(*) as room_types_count FROM room_types;
SELECT 'Rooms: ' || COUNT(*) as rooms_count FROM rooms;
SELECT 'Equipment: ' || COUNT(*) as equipment_count FROM equipment;
SELECT 'Treatments: ' || COUNT(*) as treatments_count FROM treatments;
SELECT 'Clients: ' || COUNT(*) as clients_count FROM client_profiles;
SELECT 'Staff: ' || COUNT(*) as staff_count FROM user_profiles;
SELECT 'Appointments: ' || COUNT(*) as appointments_count FROM appointments;
SELECT 'Room Bookings: ' || COUNT(*) as room_bookings_count FROM room_bookings;
