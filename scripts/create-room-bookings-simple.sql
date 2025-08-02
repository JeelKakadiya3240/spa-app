-- Create room_bookings table without foreign keys initially
-- This avoids dependency issues

-- Drop existing table if it exists
DROP TABLE IF EXISTS room_bookings CASCADE;

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS get_room_bookings(uuid, date, date);
DROP FUNCTION IF EXISTS check_room_availability(uuid, timestamp with time zone, timestamp with time zone, uuid);

-- Create the room_bookings table
CREATE TABLE room_bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id uuid,
    client_id uuid,
    staff_id uuid,
    title varchar(255) NOT NULL,
    description text,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    booking_type varchar(50) DEFAULT 'appointment',
    status varchar(50) DEFAULT 'scheduled',
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    created_by uuid,
    
    -- Basic constraints
    CONSTRAINT chk_booking_times CHECK (end_time > start_time),
    CONSTRAINT chk_booking_type CHECK (booking_type IN ('appointment', 'maintenance', 'blocked', 'event')),
    CONSTRAINT chk_booking_status CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'))
);

-- Create indexes for better performance
CREATE INDEX idx_room_bookings_room_id ON room_bookings(room_id);
CREATE INDEX idx_room_bookings_client_id ON room_bookings(client_id);
CREATE INDEX idx_room_bookings_staff_id ON room_bookings(staff_id);
CREATE INDEX idx_room_bookings_start_time ON room_bookings(start_time);
CREATE INDEX idx_room_bookings_end_time ON room_bookings(end_time);
CREATE INDEX idx_room_bookings_status ON room_bookings(status);
CREATE INDEX idx_room_bookings_date_range ON room_bookings(start_time, end_time);

-- Create utility functions
CREATE OR REPLACE FUNCTION check_room_availability(
    p_room_id uuid,
    p_start_time timestamp with time zone,
    p_end_time timestamp with time zone,
    p_exclude_booking_id uuid DEFAULT NULL
) RETURNS boolean AS $$
BEGIN
    -- Check if room is available during the specified time period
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

CREATE OR REPLACE FUNCTION get_room_bookings(
    p_room_id uuid DEFAULT NULL,
    p_start_date date DEFAULT CURRENT_DATE,
    p_end_date date DEFAULT CURRENT_DATE + INTERVAL '7 days'
) RETURNS TABLE (
    id uuid,
    room_id uuid,
    client_id uuid,
    staff_id uuid,
    title varchar(255),
    description text,
    start_time timestamp with time zone,
    end_time timestamp with time zone,
    booking_type varchar(50),
    status varchar(50),
    notes text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    created_by uuid
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        rb.id,
        rb.room_id,
        rb.client_id,
        rb.staff_id,
        rb.title,
        rb.description,
        rb.start_time,
        rb.end_time,
        rb.booking_type,
        rb.status,
        rb.notes,
        rb.created_at,
        rb.updated_at,
        rb.created_by
    FROM room_bookings rb
    WHERE (p_room_id IS NULL OR rb.room_id = p_room_id)
    AND rb.start_time::date >= p_start_date
    AND rb.start_time::date <= p_end_date
    ORDER BY rb.start_time;
END;
$$ LANGUAGE plpgsql;

-- Create sample data
-- First ensure we have a test client
INSERT INTO client_profiles (
    id,
    email,
    phone,
    first_name,
    last_name,
    full_name
) VALUES (
    'aa0e8400-e29b-41d4-a716-446655440001'::uuid,
    'test.client@email.com',
    '555-0002',
    'Test',
    'Client',
    'Test Client'
) ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    updated_at = now();

-- Create some sample room bookings
INSERT INTO room_bookings (
    id,
    room_id,
    client_id,
    title,
    description,
    start_time,
    end_time,
    booking_type,
    status
) VALUES 
(
    'bb0e8400-e29b-41d4-a716-446655440001'::uuid,
    'cc0e8400-e29b-41d4-a716-446655440001'::uuid,
    'aa0e8400-e29b-41d4-a716-446655440001'::uuid,
    'Massage Therapy Session',
    'Deep tissue massage for client relaxation',
    NOW() + INTERVAL '1 hour',
    NOW() + INTERVAL '2 hours',
    'appointment',
    'confirmed'
),
(
    'bb0e8400-e29b-41d4-a716-446655440002'::uuid,
    'cc0e8400-e29b-41d4-a716-446655440001'::uuid,
    'aa0e8400-e29b-41d4-a716-446655440001'::uuid,
    'Facial Treatment',
    'Anti-aging facial treatment',
    NOW() + INTERVAL '3 hours',
    NOW() + INTERVAL '4 hours',
    'appointment',
    'scheduled'
),
(
    'bb0e8400-e29b-41d4-a716-446655440003'::uuid,
    'cc0e8400-e29b-41d4-a716-446655440002'::uuid,
    'aa0e8400-e29b-41d4-a716-446655440001'::uuid,
    'Room Maintenance',
    'Weekly deep cleaning and equipment check',
    NOW() + INTERVAL '5 hours',
    NOW() + INTERVAL '6 hours',
    'maintenance',
    'scheduled'
) ON CONFLICT (id) DO NOTHING;

-- Show what was created
SELECT 'Room bookings table created successfully!' as status;
SELECT COUNT(*) as total_bookings FROM room_bookings;
