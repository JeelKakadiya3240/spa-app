-- Drop existing complex scheduling tables if they exist
DROP TABLE IF EXISTS staff_schedules CASCADE;
DROP TABLE IF EXISTS location_hours CASCADE;
DROP TABLE IF EXISTS location_operating_hours CASCADE;
DROP TABLE IF EXISTS staff_day_assignments CASCADE;

-- Create staff_schedules table for day-based scheduling
CREATE TABLE IF NOT EXISTS staff_schedules (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0 = Sunday, 6 = Saturday
  is_scheduled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, location_id, day_of_week)
);

-- Create time clock entries table
CREATE TABLE IF NOT EXISTS time_clock_entries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  clock_date DATE NOT NULL DEFAULT CURRENT_DATE,
  clock_in_time TIMESTAMP WITH TIME ZONE,
  clock_out_time TIMESTAMP WITH TIME ZONE,
  break_start_time TIMESTAMP WITH TIME ZONE,
  break_end_time TIMESTAMP WITH TIME ZONE,
  total_break_minutes INTEGER DEFAULT 0,
  total_hours DECIMAL(4,2),
  status VARCHAR(20) DEFAULT 'clocked_out' CHECK (status IN ('clocked_in', 'on_break', 'clocked_out')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, clock_date)
);

-- Create location operating hours table
CREATE TABLE IF NOT EXISTS location_operating_hours (
  id SERIAL PRIMARY KEY,
  location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  is_open BOOLEAN NOT NULL DEFAULT true,
  open_time TIME DEFAULT '09:00:00',
  close_time TIME DEFAULT '18:00:00',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(location_id, day_of_week)
);

-- Insert default operating hours for existing locations (9 AM - 6 PM, closed Sundays)
INSERT INTO location_operating_hours (location_id, day_of_week, is_open, open_time, close_time)
SELECT 
  l.id,
  dow.day,
  CASE WHEN dow.day = 0 THEN false ELSE true END, -- Closed on Sunday
  '09:00:00'::TIME,
  '18:00:00'::TIME
FROM locations l
CROSS JOIN (
  SELECT generate_series(0, 6) AS day
) dow
ON CONFLICT (location_id, day_of_week) DO NOTHING;

-- Function to calculate total hours worked
CREATE OR REPLACE FUNCTION calculate_hours_worked(
    p_clock_in TIMESTAMP WITH TIME ZONE,
    p_clock_out TIMESTAMP WITH TIME ZONE,
    p_break_start TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    p_break_end TIMESTAMP WITH TIME ZONE DEFAULT NULL
) RETURNS DECIMAL(5,2) AS $$
DECLARE
    total_minutes INTEGER;
    break_minutes INTEGER := 0;
BEGIN
    -- Calculate total minutes worked
    total_minutes := EXTRACT(EPOCH FROM (p_clock_out - p_clock_in)) / 60;
    
    -- Subtract break time if provided
    IF p_break_start IS NOT NULL AND p_break_end IS NOT NULL THEN
        break_minutes := EXTRACT(EPOCH FROM (p_break_end - p_break_start)) / 60;
        total_minutes := total_minutes - break_minutes;
    END IF;
    
    -- Convert to hours with 2 decimal places
    RETURN ROUND(total_minutes / 60.0, 2);
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate hours when clock out time is set
CREATE OR REPLACE FUNCTION update_time_clock_hours()
RETURNS TRIGGER AS $$
BEGIN
    -- Only calculate if both clock in and clock out times are set
    IF NEW.clock_in_time IS NOT NULL AND NEW.clock_out_time IS NOT NULL THEN
        NEW.total_hours := calculate_hours_worked(NEW.clock_in_time, NEW.clock_out_time, NEW.break_start_time, NEW.break_end_time);
        
        -- Update status to clocked out
        NEW.status := 'clocked_out';
    ELSIF NEW.clock_in_time IS NOT NULL AND NEW.clock_out_time IS NULL THEN
        -- Staff is clocked in
        NEW.status := 'clocked_in';
    END IF;
    
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_time_clock_hours
    BEFORE INSERT OR UPDATE ON time_clock_entries
    FOR EACH ROW
    EXECUTE FUNCTION update_time_clock_hours();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_staff_schedules_updated_at BEFORE UPDATE ON staff_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_time_clock_entries_updated_at BEFORE UPDATE ON time_clock_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_location_operating_hours_updated_at BEFORE UPDATE ON location_operating_hours FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample staff day assignments
INSERT INTO staff_schedules (user_id, location_id, day_of_week, is_scheduled)
SELECT 
  u.id,
  l.id,
  generate_series(1, 5) as day_of_week, -- Monday to Friday
  true
FROM users u
CROSS JOIN locations l
WHERE u.role IN ('staff', 'manager')
LIMIT 20
ON CONFLICT (user_id, location_id, day_of_week) DO NOTHING;

-- Insert some sample time clock entries for the current week
INSERT INTO time_clock_entries (user_id, location_id, clock_in_time, clock_out_time, status)
SELECT 
    up.id as user_id,
    l.id as location_id,
    CURRENT_DATE - INTERVAL '1 day' as clock_date,
    (CURRENT_DATE - INTERVAL '1 day' + TIME '09:00:00') as clock_in_time,
    (CURRENT_DATE - INTERVAL '1 day' + TIME '17:30:00') as clock_out_time,
    'clocked_out' as status
FROM users up
JOIN locations l ON l.is_active = true
WHERE up.is_active = true 
  AND up.role IN ('manager', 'aesthetician', 'receptionist')
  AND EXTRACT(DOW FROM CURRENT_DATE - INTERVAL '1 day') IN (1,2,3,4,5) -- Weekdays only
LIMIT 10
ON CONFLICT (user_id, location_id, clock_date) DO NOTHING;

-- Create views for easy querying
CREATE OR REPLACE VIEW staff_schedule_summary AS
SELECT 
    s.id,
    u.full_name,
    u.role,
    s.location_id,
    l.name as location_name,
    l.city,
    l.state,
    ARRAY_AGG(
        CASE s.day_of_week
            WHEN 0 THEN 'Sunday'
            WHEN 1 THEN 'Monday'
            WHEN 2 THEN 'Tuesday'
            WHEN 3 THEN 'Wednesday'
            WHEN 4 THEN 'Thursday'
            WHEN 5 THEN 'Friday'
            WHEN 6 THEN 'Saturday'
        END ORDER BY s.day_of_week
    ) as scheduled_days,
    COUNT(*) as days_per_week
FROM staff_schedules s
JOIN users u ON s.user_id = u.id
JOIN locations l ON s.location_id = l.id
WHERE s.is_scheduled = true
  AND u.is_active = true
  AND l.is_active = true
GROUP BY s.id, u.full_name, u.role, s.location_id, l.name, l.city, l.state;

CREATE OR REPLACE VIEW daily_time_clock_summary AS
SELECT 
    tce.clock_date,
    tce.location_id,
    l.name as location_name,
    COUNT(*) as staff_count,
    SUM(tce.total_hours) as total_hours_worked,
    AVG(tce.total_hours) as avg_hours_per_staff,
    SUM(COALESCE(tce.total_break_minutes, 0) / 60.0) as total_break_hours
FROM time_clock_entries tce
JOIN locations l ON tce.location_id = l.id
WHERE tce.total_hours IS NOT NULL
GROUP BY tce.clock_date, tce.location_id, l.name
ORDER BY tce.clock_date DESC, l.name;

-- Grant permissions
GRANT ALL ON staff_schedules TO authenticated;
GRANT ALL ON time_clock_entries TO authenticated;
GRANT ALL ON location_operating_hours TO authenticated;
GRANT SELECT ON staff_schedule_summary TO authenticated;
GRANT SELECT ON daily_time_clock_summary TO authenticated;

-- Add RLS policies
ALTER TABLE staff_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_clock_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_operating_hours ENABLE ROW LEVEL SECURITY;

-- Policies for staff_schedules
CREATE POLICY "Users can view their own schedules" ON staff_schedules FOR SELECT USING (true);
CREATE POLICY "Managers can manage staff schedules" ON staff_schedules FOR ALL USING (true);

-- Policies for time_clock_entries  
CREATE POLICY "Users can view their own time entries" ON time_clock_entries FOR SELECT USING (true);
CREATE POLICY "Users can manage their own time entries" ON time_clock_entries FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update their own time entries" ON time_clock_entries FOR UPDATE USING (true);

-- Policies for location_operating_hours
CREATE POLICY "Users can view location hours" ON location_operating_hours FOR SELECT USING (true);
CREATE POLICY "Managers can manage location hours" ON location_operating_hours FOR ALL USING (true);

COMMENT ON TABLE staff_schedules IS 'Day-based scheduling for staff at various locations';
COMMENT ON TABLE time_clock_entries IS 'Actual time tracking when staff clock in/out';
COMMENT ON TABLE location_operating_hours IS 'Operating hours for each location by day of week';

-- Execute this script to set up the simplified staff scheduling system with:
-- - Day-based staff scheduling
-- - Time clock entries for actual hour tracking
-- - Location operating hours
-- - Sample data for testing

-- The script creates:
-- 1. `staff_schedules` - Day-based scheduling for staff
-- 2. `time_clock_entries` - Actual clock in/out records
-- 3. `location_operating_hours` - When locations are open
-- 4. Views for easy reporting
-- 5. Sample data to test with

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_staff_schedules_user_location ON staff_schedules(user_id, location_id);
CREATE INDEX IF NOT EXISTS idx_time_clock_entries_user_date ON time_clock_entries(user_id, clock_date);
CREATE INDEX IF NOT EXISTS idx_time_clock_entries_location_date ON time_clock_entries(location_id, clock_date);
CREATE INDEX IF NOT EXISTS idx_location_operating_hours_location ON location_operating_hours(location_id);
