-- Fix room_bookings table relationships and constraints
-- This script addresses the foreign key relationship issues

-- First, drop the existing room_bookings table if it exists
DROP TABLE IF EXISTS room_bookings CASCADE;

-- Recreate the room_bookings table with proper relationships
CREATE TABLE room_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    client_id UUID REFERENCES client_profiles(id) ON DELETE SET NULL,
    staff_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    booking_type VARCHAR(20) NOT NULL DEFAULT 'appointment' CHECK (booking_type IN ('appointment', 'maintenance', 'blocked')),
    status VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure end time is after start time
    CONSTRAINT chk_booking_time_order CHECK (end_time > start_time)
);

-- Create indexes for better performance
CREATE INDEX idx_room_bookings_room_id ON room_bookings(room_id);
CREATE INDEX idx_room_bookings_client_id ON room_bookings(client_id);
CREATE INDEX idx_room_bookings_staff_id ON room_bookings(staff_id);
CREATE INDEX idx_room_bookings_appointment_id ON room_bookings(appointment_id);
CREATE INDEX idx_room_bookings_start_time ON room_bookings(start_time);
CREATE INDEX idx_room_bookings_end_time ON room_bookings(end_time);
CREATE INDEX idx_room_bookings_status ON room_bookings(status);
CREATE INDEX idx_room_bookings_booking_type ON room_bookings(booking_type);

-- Create a function to check room availability
CREATE OR REPLACE FUNCTION check_room_availability(
    p_room_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
BEGIN
    -- Check if there are any conflicting bookings
    RETURN NOT EXISTS (
        SELECT 1 
        FROM room_bookings 
        WHERE room_id = p_room_id
        AND status NOT IN ('cancelled', 'no_show')
        AND (
            (start_time <= p_start_time AND end_time > p_start_time) OR
            (start_time < p_end_time AND end_time >= p_end_time) OR
            (start_time >= p_start_time AND end_time <= p_end_time)
        )
        AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
    );
END;
$$ LANGUAGE plpgsql;

-- Insert sample room bookings data
INSERT INTO room_bookings (id, room_id, client_id, title, description, start_time, end_time, booking_type, status, notes) VALUES
-- Appointment bookings
('150e8400-e29b-41d4-a716-446655440001', 
 '350e8400-e29b-41d4-a716-446655440001', 
 '450e8400-e29b-41d4-a716-446655440001', 
 'Swedish Massage Session', 
 'Relaxing Swedish massage appointment', 
 NOW() + INTERVAL '1 day', 
 NOW() + INTERVAL '1 day 1 hour', 
 'appointment', 
 'confirmed', 
 'Client prefers morning appointments'),

('150e8400-e29b-41d4-a716-446655440002', 
 '350e8400-e29b-41d4-a716-446655440002', 
 '450e8400-e29b-41d4-a716-446655440002', 
 'Hydrating Facial Treatment', 
 'Deep cleansing and hydrating facial', 
 NOW() + INTERVAL '2 days', 
 NOW() + INTERVAL '2 days 1 hour 30 minutes', 
 'appointment', 
 'scheduled', 
 'First-time client'),

('150e8400-e29b-41d4-a716-446655440003', 
 '350e8400-e29b-41d4-a716-446655440003', 
 '450e8400-e29b-41d4-a716-446655440003', 
 'Deep Tissue Massage', 
 'Therapeutic deep tissue massage', 
 NOW() + INTERVAL '3 days', 
 NOW() + INTERVAL '3 days 1 hour 15 minutes', 
 'appointment', 
 'confirmed', 
 'Regular client - knows preferences'),

-- Maintenance booking
('150e8400-e29b-41d4-a716-446655440004', 
 '350e8400-e29b-41d4-a716-446655440001', 
 NULL, 
 'Equipment Maintenance', 
 'Monthly maintenance of massage equipment', 
 NOW() + INTERVAL '5 days', 
 NOW() + INTERVAL '5 days 2 hours', 
 'maintenance', 
 'scheduled', 
 'Scheduled maintenance window'),

-- Blocked room
('150e8400-e29b-41d4-a716-446655440005', 
 '350e8400-e29b-41d4-a716-446655440002', 
 NULL, 
 'Room Renovation', 
 'Room blocked for renovation work', 
 NOW() + INTERVAL '7 days', 
 NOW() + INTERVAL '10 days', 
 'blocked', 
 'confirmed', 
 'Full room renovation - 3 days');

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_room_bookings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_room_bookings_updated_at
    BEFORE UPDATE ON room_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_room_bookings_updated_at();

-- Verify the table was created successfully
DO $$
DECLARE
    booking_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO booking_count FROM room_bookings;
    RAISE NOTICE 'Room bookings table created successfully with % records', booking_count;
END $$;
