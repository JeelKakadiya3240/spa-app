-- Create staff room schedule system
-- Staff are assigned to rooms on a weekly basis

-- Create staff room schedules table
CREATE TABLE IF NOT EXISTS staff_room_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    
    -- Schedule details
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0 = Sunday, 6 = Saturday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    
    -- Week range (optional - for specific week assignments)
    week_start_date DATE, -- If null, applies to all weeks
    week_end_date DATE,   -- If null, applies indefinitely
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES user_profiles(id),
    
    -- Constraints
    CONSTRAINT valid_time_range CHECK (start_time < end_time),
    CONSTRAINT valid_week_range CHECK (week_end_date IS NULL OR week_start_date IS NULL OR week_start_date <= week_end_date),
    
    -- Unique constraint to prevent double booking
    UNIQUE(room_id, day_of_week, start_time, end_time, week_start_date, week_end_date)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_staff_room_schedules_staff_id ON staff_room_schedules(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_room_schedules_room_id ON staff_room_schedules(room_id);
CREATE INDEX IF NOT EXISTS idx_staff_room_schedules_location_id ON staff_room_schedules(location_id);
CREATE INDEX IF NOT EXISTS idx_staff_room_schedules_day_time ON staff_room_schedules(day_of_week, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_staff_room_schedules_week_range ON staff_room_schedules(week_start_date, week_end_date);
CREATE INDEX IF NOT EXISTS idx_staff_room_schedules_active ON staff_room_schedules(is_active) WHERE is_active = true;

-- Function to get staff assigned to a room for a specific date and time
CREATE OR REPLACE FUNCTION get_room_staff_for_datetime(
    p_room_id UUID,
    p_appointment_datetime TIMESTAMP WITH TIME ZONE
)
RETURNS TABLE (
    staff_id UUID,
    staff_name TEXT,
    staff_email TEXT,
    schedule_id UUID
) AS $$
DECLARE
    appointment_date DATE;
    appointment_time TIME;
    appointment_day_of_week INTEGER;
BEGIN
    -- Extract date components
    appointment_date := p_appointment_datetime::DATE;
    appointment_time := p_appointment_datetime::TIME;
    appointment_day_of_week := EXTRACT(DOW FROM p_appointment_datetime)::INTEGER;
    
    RETURN QUERY
    SELECT 
        srs.staff_id,
        up.full_name as staff_name,
        up.email as staff_email,
        srs.id as schedule_id
    FROM staff_room_schedules srs
    JOIN user_profiles up ON srs.staff_id = up.id
    WHERE srs.room_id = p_room_id
        AND srs.is_active = true
        AND srs.day_of_week = appointment_day_of_week
        AND srs.start_time <= appointment_time
        AND srs.end_time >= appointment_time
        AND (
            -- Either no specific week range (applies to all weeks)
            (srs.week_start_date IS NULL AND srs.week_end_date IS NULL)
            OR
            -- Or appointment date falls within the specified week range
            (srs.week_start_date IS NOT NULL AND srs.week_end_date IS NOT NULL 
             AND appointment_date >= srs.week_start_date AND appointment_date <= srs.week_end_date)
            OR
            -- Or only start date specified (ongoing from that date)
            (srs.week_start_date IS NOT NULL AND srs.week_end_date IS NULL 
             AND appointment_date >= srs.week_start_date)
        )
    ORDER BY 
        -- Prioritize specific week assignments over general ones
        CASE WHEN srs.week_start_date IS NOT NULL THEN 1 ELSE 2 END,
        srs.created_at DESC
    LIMIT 1; -- Return only the most relevant staff member
END;
$$ LANGUAGE plpgsql;

-- Function to check if staff member is available for a room at specific time
CREATE OR REPLACE FUNCTION check_staff_room_availability(
    p_staff_id UUID,
    p_room_id UUID,
    p_appointment_datetime TIMESTAMP WITH TIME ZONE
)
RETURNS BOOLEAN AS $$
DECLARE
    appointment_date DATE;
    appointment_time TIME;
    appointment_day_of_week INTEGER;
    schedule_count INTEGER;
BEGIN
    -- Extract date components
    appointment_date := p_appointment_datetime::DATE;
    appointment_time := p_appointment_datetime::TIME;
    appointment_day_of_week := EXTRACT(DOW FROM p_appointment_datetime)::INTEGER;
    
    -- Check if staff is scheduled for this room at this time
    SELECT COUNT(*)
    INTO schedule_count
    FROM staff_room_schedules srs
    WHERE srs.staff_id = p_staff_id
        AND srs.room_id = p_room_id
        AND srs.is_active = true
        AND srs.day_of_week = appointment_day_of_week
        AND srs.start_time <= appointment_time
        AND srs.end_time >= appointment_time
        AND (
            (srs.week_start_date IS NULL AND srs.week_end_date IS NULL)
            OR
            (srs.week_start_date IS NOT NULL AND srs.week_end_date IS NOT NULL 
             AND appointment_date >= srs.week_start_date AND appointment_date <= srs.week_end_date)
            OR
            (srs.week_start_date IS NOT NULL AND srs.week_end_date IS NULL 
             AND appointment_date >= srs.week_start_date)
        );
    
    RETURN schedule_count > 0;
END;
$$ LANGUAGE plpgsql;

-- Add staff_id to room_bookings table (will be auto-populated based on room schedule)
ALTER TABLE room_bookings 
ADD COLUMN IF NOT EXISTS assigned_staff_id UUID REFERENCES user_profiles(id);

-- Create index for the new column
CREATE INDEX IF NOT EXISTS idx_room_bookings_assigned_staff ON room_bookings(assigned_staff_id);

-- Trigger to automatically assign staff to room bookings based on room schedule
CREATE OR REPLACE FUNCTION auto_assign_staff_to_booking()
RETURNS TRIGGER AS $$
DECLARE
    assigned_staff_record RECORD;
BEGIN
    -- Only auto-assign for appointment bookings
    IF NEW.booking_type = 'appointment' AND NEW.room_id IS NOT NULL THEN
        -- Get the staff assigned to this room for the appointment time
        SELECT staff_id, staff_name, staff_email, schedule_id
        INTO assigned_staff_record
        FROM get_room_staff_for_datetime(NEW.room_id, NEW.start_time);
        
        -- If staff found, assign them to the booking
        IF assigned_staff_record.staff_id IS NOT NULL THEN
            NEW.assigned_staff_id := assigned_staff_record.staff_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-assignment
DROP TRIGGER IF EXISTS trigger_auto_assign_staff ON room_bookings;
CREATE TRIGGER trigger_auto_assign_staff
    BEFORE INSERT OR UPDATE ON room_bookings
    FOR EACH ROW
    EXECUTE FUNCTION auto_assign_staff_to_booking();

-- Sample data for testing
INSERT INTO staff_room_schedules (staff_id, room_id, location_id, day_of_week, start_time, end_time, created_by) 
SELECT 
    up.id as staff_id,
    r.id as room_id,
    r.location_id,
    generate_series(1, 5) as day_of_week, -- Monday to Friday
    '09:00'::TIME as start_time,
    '17:00'::TIME as end_time,
    up.id as created_by
FROM user_profiles up
CROSS JOIN rooms r
WHERE up.role = 'staff' 
    AND up.is_active = true
    AND r.is_active = true
LIMIT 10 -- Limit to prevent too much sample data
ON CONFLICT (room_id, day_of_week, start_time, end_time, week_start_date, week_end_date) DO NOTHING;

-- Add some weekend schedules for specific staff
INSERT INTO staff_room_schedules (staff_id, room_id, location_id, day_of_week, start_time, end_time, created_by) 
SELECT 
    up.id as staff_id,
    r.id as room_id,
    r.location_id,
    0 as day_of_week, -- Sunday
    '10:00'::TIME as start_time,
    '16:00'::TIME as end_time,
    up.id as created_by
FROM user_profiles up
CROSS JOIN rooms r
WHERE up.role = 'staff' 
    AND up.is_active = true
    AND r.is_active = true
LIMIT 5
ON CONFLICT (room_id, day_of_week, start_time, end_time, week_start_date, week_end_date) DO NOTHING;

-- Create view for easy staff schedule overview
CREATE OR REPLACE VIEW staff_schedule_overview AS
SELECT 
    srs.id,
    srs.staff_id,
    up.full_name as staff_name,
    up.email as staff_email,
    srs.room_id,
    r.name as room_name,
    rt.name as room_type,
    srs.location_id,
    l.name as location_name,
    srs.day_of_week,
    CASE srs.day_of_week
        WHEN 0 THEN 'Sunday'
        WHEN 1 THEN 'Monday'
        WHEN 2 THEN 'Tuesday'
        WHEN 3 THEN 'Wednesday'
        WHEN 4 THEN 'Thursday'
        WHEN 5 THEN 'Friday'
        WHEN 6 THEN 'Saturday'
    END as day_name,
    srs.start_time,
    srs.end_time,
    srs.week_start_date,
    srs.week_end_date,
    srs.is_active,
    srs.created_at,
    srs.updated_at
FROM staff_room_schedules srs
JOIN user_profiles up ON srs.staff_id = up.id
JOIN rooms r ON srs.room_id = r.id
JOIN room_types rt ON r.room_type_id = rt.id
JOIN locations l ON srs.location_id = l.id
WHERE srs.is_active = true
ORDER BY l.name, r.name, srs.day_of_week, srs.start_time;

COMMENT ON TABLE staff_room_schedules IS 'Weekly staff assignments to rooms - staff automatically assigned to appointments based on room and time';
COMMENT ON FUNCTION get_room_staff_for_datetime IS 'Returns the staff member assigned to a specific room at a given date/time';
COMMENT ON FUNCTION check_staff_room_availability IS 'Checks if a staff member is available for a specific room at a given time';
COMMENT ON VIEW staff_schedule_overview IS 'Easy-to-read view of all staff room schedules';
