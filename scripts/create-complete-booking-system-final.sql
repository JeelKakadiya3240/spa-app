-- Complete Room Booking System with All Required Tables
-- This creates all necessary tables for the booking system

-- First, ensure we have the basic tables (locations, rooms, etc.)
-- Create locations table if it doesn't exist
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    phone VARCHAR(20),
    email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create room_types table if it doesn't exist
CREATE TABLE IF NOT EXISTS room_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    icon VARCHAR(50) DEFAULT 'home',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create rooms table if it doesn't exist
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

-- Create equipment table if it doesn't exist
CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_portable BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create room_equipment table if it doesn't exist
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

-- Create treatments table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL DEFAULT 60, -- minutes
    price DECIMAL(10,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create client_profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS client_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user_profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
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

-- Drop existing tables if they exist (to recreate with proper structure)
DROP TABLE IF EXISTS booking_conflicts CASCADE;
DROP TABLE IF EXISTS equipment_bookings CASCADE;
DROP TABLE IF EXISTS room_bookings CASCADE;
DROP TABLE IF EXISTS treatment_room_requirements CASCADE;

-- Room Bookings Table
CREATE TABLE room_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    client_id UUID REFERENCES client_profiles(id) ON DELETE CASCADE,
    staff_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Booking Details
    booking_type VARCHAR(50) NOT NULL DEFAULT 'appointment', -- 'appointment', 'maintenance', 'blocked'
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Time Slots
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'cancelled', 'completed', 'no_show'
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Constraints
    CONSTRAINT valid_time_range CHECK (end_time > start_time),
    CONSTRAINT valid_booking_type CHECK (booking_type IN ('appointment', 'maintenance', 'blocked')),
    CONSTRAINT valid_status CHECK (status IN ('confirmed', 'cancelled', 'completed', 'no_show'))
);

-- Equipment Bookings Table (for portable equipment)
CREATE TABLE equipment_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    room_booking_id UUID NOT NULL REFERENCES room_bookings(id) ON DELETE CASCADE,
    
    -- Booking Details
    quantity_reserved INTEGER NOT NULL DEFAULT 1,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'reserved', -- 'reserved', 'in_use', 'returned', 'cancelled'
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_quantity CHECK (quantity_reserved > 0),
    CONSTRAINT valid_equipment_status CHECK (status IN ('reserved', 'in_use', 'returned', 'cancelled')),
    CONSTRAINT valid_equipment_time_range CHECK (end_time > start_time)
);

-- Treatment Room Requirements (which treatments need which room types)
CREATE TABLE treatment_room_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
    
    -- Requirement Details
    is_required BOOLEAN NOT NULL DEFAULT true,
    is_preferred BOOLEAN NOT NULL DEFAULT false,
    priority INTEGER NOT NULL DEFAULT 1, -- 1 = highest priority
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    UNIQUE(treatment_id, room_type_id),
    CONSTRAINT valid_priority CHECK (priority > 0)
);

-- Booking Conflicts Log (for tracking and resolving conflicts)
CREATE TABLE booking_conflicts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Conflict Details
    conflict_type VARCHAR(100) NOT NULL, -- 'room_double_booking', 'equipment_shortage', 'staff_unavailable'
    severity VARCHAR(50) NOT NULL DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
    
    -- Related Records
    room_booking_id UUID REFERENCES room_bookings(id) ON DELETE CASCADE,
    conflicting_booking_id UUID REFERENCES room_bookings(id) ON DELETE CASCADE,
    equipment_id UUID REFERENCES equipment(id) ON DELETE CASCADE,
    
    -- Conflict Description
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Resolution
    status VARCHAR(50) NOT NULL DEFAULT 'unresolved', -- 'unresolved', 'resolved', 'ignored'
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

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_room_bookings_room_time ON room_bookings(room_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_room_bookings_status ON room_bookings(status);
CREATE INDEX IF NOT EXISTS idx_room_bookings_appointment ON room_bookings(appointment_id);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_equipment_time ON equipment_bookings(equipment_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_status ON equipment_bookings(status);
CREATE INDEX IF NOT EXISTS idx_booking_conflicts_status ON booking_conflicts(status);
CREATE INDEX IF NOT EXISTS idx_booking_conflicts_severity ON booking_conflicts(severity);

-- Functions for Conflict Detection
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

CREATE OR REPLACE FUNCTION check_equipment_availability(
    p_equipment_id UUID,
    p_quantity_needed INTEGER,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    total_quantity INTEGER;
    reserved_quantity INTEGER;
    available_quantity INTEGER;
    is_portable BOOLEAN;
BEGIN
    -- Check if equipment is portable
    SELECT e.is_portable
    INTO is_portable
    FROM equipment e
    WHERE e.id = p_equipment_id;
    
    -- If equipment is built-in (not portable), it's always available with its room
    IF NOT is_portable THEN
        RETURN true;
    END IF;
    
    -- Get total quantity of portable equipment (from room_equipment table)
    SELECT COALESCE(SUM(quantity), 0)
    INTO total_quantity
    FROM room_equipment
    WHERE equipment_id = p_equipment_id
      AND is_active = true;
    
    -- For portable equipment, check reservations
    SELECT COALESCE(SUM(quantity_reserved), 0)
    INTO reserved_quantity
    FROM equipment_bookings eb
    JOIN room_bookings rb ON eb.room_booking_id = rb.id
    WHERE eb.equipment_id = p_equipment_id
      AND eb.status NOT IN ('cancelled', 'returned')
      AND rb.status NOT IN ('cancelled')
      AND (p_exclude_booking_id IS NULL OR rb.id != p_exclude_booking_id)
      AND (
          (eb.start_time <= p_start_time AND eb.end_time > p_start_time) OR
          (eb.start_time < p_end_time AND eb.end_time >= p_end_time) OR
          (eb.start_time >= p_start_time AND eb.end_time <= p_end_time)
      );
    
    available_quantity := total_quantity - reserved_quantity;
    
    RETURN available_quantity >= p_quantity_needed;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_room_bookings_updated_at ON room_bookings;
DROP TRIGGER IF EXISTS update_equipment_bookings_updated_at ON equipment_bookings;
DROP TRIGGER IF EXISTS update_booking_conflicts_updated_at ON booking_conflicts;

-- Create triggers
CREATE TRIGGER update_room_bookings_updated_at
    BEFORE UPDATE ON room_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_equipment_bookings_updated_at
    BEFORE UPDATE ON equipment_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_booking_conflicts_updated_at
    BEFORE UPDATE ON booking_conflicts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing
-- Sample locations
INSERT INTO locations (id, name, address, city, state, phone, email) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa', '123 Main St', 'New York', 'NY', '(555) 123-4567', 'downtown@spa.com'),
('550e8400-e29b-41d4-a716-446655440002', 'Uptown Wellness', '456 Oak Ave', 'New York', 'NY', '(555) 987-6543', 'uptown@spa.com')
ON CONFLICT (id) DO NOTHING;

-- Sample room types
INSERT INTO room_types (id, name, description, color, icon) VALUES
('660e8400-e29b-41d4-a716-446655440001', 'Massage Room', 'Private rooms for massage treatments', '#10B981', 'bed'),
('660e8400-e29b-41d4-a716-446655440002', 'Facial Room', 'Specialized rooms for facial treatments', '#3B82F6', 'sparkles'),
('660e8400-e29b-41d4-a716-446655440003', 'Treatment Room', 'Multi-purpose treatment rooms', '#8B5CF6', 'home')
ON CONFLICT (id) DO NOTHING;

-- Sample rooms
INSERT INTO rooms (id, location_id, room_type_id, name, room_number, capacity) VALUES
('770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', 'Serenity Suite', '101', 1),
('770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440002', 'Glow Room', '102', 1),
('770e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440001', 'Tranquil Space', '201', 1)
ON CONFLICT (id) DO NOTHING;

-- Sample equipment
INSERT INTO equipment (id, name, description, is_portable) VALUES
('880e8400-e29b-41d4-a716-446655440001', 'Massage Table', 'Professional massage table', false),
('880e8400-e29b-41d4-a716-446655440002', 'Facial Steamer', 'Portable facial steamer', true),
('880e8400-e29b-41d4-a716-446655440003', 'Hot Stone Warmer', 'Electric hot stone warmer', true),
('880e8400-e29b-41d4-a716-446655440004', 'LED Light Therapy', 'Portable LED therapy device', true)
ON CONFLICT (id) DO NOTHING;

-- Sample room equipment
INSERT INTO room_equipment (room_id, equipment_id, quantity, is_built_in) VALUES
('770e8400-e29b-41d4-a716-446655440001', '880e8400-e29b-41d4-a716-446655440001', 1, true),
('770e8400-e29b-41d4-a716-446655440001', '880e8400-e29b-41d4-a716-446655440003', 2, false),
('770e8400-e29b-41d4-a716-446655440002', '880e8400-e29b-41d4-a716-446655440002', 1, false),
('770e8400-e29b-41d4-a716-446655440002', '880e8400-e29b-41d4-a716-446655440004', 1, false)
ON CONFLICT (room_id, equipment_id) DO NOTHING;

-- Sample treatments
INSERT INTO treatments (id, name, description, duration, price) VALUES
('990e8400-e29b-41d4-a716-446655440001', 'Swedish Massage', 'Relaxing full-body massage', 60, 120.00),
('990e8400-e29b-41d4-a716-446655440002', 'Deep Tissue Massage', 'Therapeutic deep tissue massage', 90, 150.00),
('990e8400-e29b-41d4-a716-446655440003', 'Hydrating Facial', 'Moisturizing facial treatment', 75, 100.00),
('990e8400-e29b-41d4-a716-446655440004', 'Anti-Aging Facial', 'Advanced anti-aging treatment', 90, 180.00)
ON CONFLICT (id) DO NOTHING;

-- Sample clients
INSERT INTO client_profiles (id, first_name, last_name, email, phone) VALUES
('aa0e8400-e29b-41d4-a716-446655440001', 'Sarah', 'Johnson', 'sarah.johnson@email.com', '(555) 111-2222'),
('aa0e8400-e29b-41d4-a716-446655440002', 'Michael', 'Brown', 'michael.brown@email.com', '(555) 333-4444'),
('aa0e8400-e29b-41d4-a716-446655440003', 'Emily', 'Davis', 'emily.davis@email.com', '(555) 555-6666')
ON CONFLICT (id) DO NOTHING;

-- Sample staff
INSERT INTO user_profiles (id, first_name, last_name, email, role) VALUES
('bb0e8400-e29b-41d4-a716-446655440001', 'Jessica', 'Wilson', 'jessica.wilson@spa.com', 'therapist'),
('bb0e8400-e29b-41d4-a716-446655440002', 'David', 'Miller', 'david.miller@spa.com', 'therapist'),
('bb0e8400-e29b-41d4-a716-446655440003', 'Lisa', 'Anderson', 'lisa.anderson@spa.com', 'manager')
ON CONFLICT (id) DO NOTHING;

-- Sample treatment room requirements
INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required, is_preferred, priority) VALUES
('990e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', true, true, 1),
('990e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440001', true, true, 1),
('990e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440002', true, true, 1),
('990e8400-e29b-41d4-a716-446655440004', '660e8400-e29b-41d4-a716-446655440002', true, true, 1)
ON CONFLICT (treatment_id, room_type_id) DO NOTHING;

COMMENT ON TABLE room_bookings IS 'Tracks all room reservations including appointments, maintenance, and blocked time';
COMMENT ON TABLE equipment_bookings IS 'Tracks portable equipment reservations linked to room bookings';
COMMENT ON TABLE treatment_room_requirements IS 'Defines which room types are required/preferred for each treatment';
COMMENT ON TABLE booking_conflicts IS 'Logs and tracks booking conflicts for resolution';
