-- Create staff_schedules table for managing staff room assignments
CREATE TABLE IF NOT EXISTS staff_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0 = Sunday, 6 = Saturday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    start_date DATE, -- Optional: when this schedule starts
    end_date DATE,   -- Optional: when this schedule ends
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure staff can't be double-booked
    CONSTRAINT unique_staff_schedule UNIQUE (staff_id, day_of_week, start_time, end_time, location_id),
    
    -- Ensure end time is after start time
    CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_staff_schedules_location ON staff_schedules(location_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_staff ON staff_schedules(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_room ON staff_schedules(room_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_day ON staff_schedules(day_of_week);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_active ON staff_schedules(is_active);

-- Add some sample data
INSERT INTO staff_schedules (location_id, staff_id, room_id, day_of_week, start_time, end_time) 
SELECT 
    l.id as location_id,
    u.id as staff_id,
    r.id as room_id,
    1 as day_of_week, -- Monday
    '09:00:00' as start_time,
    '17:00:00' as end_time
FROM locations l
CROSS JOIN user_profiles u
CROSS JOIN rooms r
WHERE l.is_active = true 
  AND u.is_active = true 
  AND u.role IN ('aesthetician', 'consultant', 'office')
  AND r.is_active = true
  AND r.location_id = l.id
LIMIT 5
ON CONFLICT (staff_id, day_of_week, start_time, end_time, location_id) DO NOTHING;

-- Create a function to get staff assigned to a room at a specific time
CREATE OR REPLACE FUNCTION get_room_staff(
    p_room_id UUID,
    p_datetime TIMESTAMP WITH TIME ZONE
) RETURNS TABLE (
    staff_id UUID,
    staff_name TEXT,
    staff_email TEXT,
    staff_role TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ss.staff_id,
        up.full_name as staff_name,
        up.email as staff_email,
        up.role as staff_role
    FROM staff_schedules ss
    JOIN user_profiles up ON ss.staff_id = up.id
    WHERE ss.room_id = p_room_id
      AND ss.is_active = true
      AND up.is_active = true
      AND ss.day_of_week = EXTRACT(DOW FROM p_datetime)::INTEGER
      AND ss.start_time <= p_datetime::TIME
      AND ss.end_time > p_datetime::TIME
      AND (ss.start_date IS NULL OR ss.start_date <= p_datetime::DATE)
      AND (ss.end_date IS NULL OR ss.end_date >= p_datetime::DATE);
END;
$$ LANGUAGE plpgsql;

-- Create a function to get staff workload summary
CREATE OR REPLACE FUNCTION get_staff_workload(
    p_location_id UUID DEFAULT NULL
) RETURNS TABLE (
    staff_id UUID,
    staff_name TEXT,
    staff_email TEXT,
    staff_role TEXT,
    total_weekly_hours NUMERIC,
    room_count BIGINT,
    schedule_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ss.staff_id,
        up.full_name as staff_name,
        up.email as staff_email,
        up.role as staff_role,
        SUM(EXTRACT(EPOCH FROM (ss.end_time - ss.start_time)) / 3600) as total_weekly_hours,
        COUNT(DISTINCT ss.room_id) as room_count,
        COUNT(*) as schedule_count
    FROM staff_schedules ss
    JOIN user_profiles up ON ss.staff_id = up.id
    WHERE ss.is_active = true
      AND up.is_active = true
      AND (p_location_id IS NULL OR ss.location_id = p_location_id)
    GROUP BY ss.staff_id, up.full_name, up.email, up.role
    ORDER BY total_weekly_hours DESC;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE staff_schedules IS 'Manages weekly staff assignments to rooms at specific times';
COMMENT ON FUNCTION get_room_staff IS 'Returns staff assigned to a room at a specific datetime';
COMMENT ON FUNCTION get_staff_workload IS 'Returns staff workload summary with total hours and room assignments';
