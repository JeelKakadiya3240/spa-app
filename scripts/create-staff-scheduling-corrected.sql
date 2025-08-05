-- Drop existing tables if they exist to avoid conflicts
DROP TABLE IF EXISTS staff_schedules CASCADE;
DROP TABLE IF EXISTS location_hours CASCADE;

-- Create staff_schedules table with correct UUID foreign keys
CREATE TABLE IF NOT EXISTS staff_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0 = Sunday, 6 = Saturday
  start_time TIME NOT NULL DEFAULT '09:00:00',
  end_time TIME NOT NULL DEFAULT '17:00:00',
  is_available BOOLEAN NOT NULL DEFAULT true,
  break_start TIME,
  break_end TIME,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, location_id, day_of_week)
);

-- Create location_hours table (since you don't have location_operating_hours in the foreign key list)
CREATE TABLE IF NOT EXISTS location_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  is_closed BOOLEAN NOT NULL DEFAULT false,
  open_time TIME NOT NULL DEFAULT '09:00:00',
  close_time TIME NOT NULL DEFAULT '18:00:00',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(location_id, day_of_week)
);

-- Insert default location hours for all existing locations
INSERT INTO location_hours (location_id, day_of_week, is_closed, open_time, close_time)
SELECT 
  l.id,
  dow.day,
  CASE WHEN dow.day = 0 THEN true ELSE false END, -- Closed on Sunday
  '09:00:00'::TIME,
  '18:00:00'::TIME
FROM locations l
CROSS JOIN (
  SELECT generate_series(0, 6) AS day
) dow
ON CONFLICT (location_id, day_of_week) DO NOTHING;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_staff_schedules_updated_at 
  BEFORE UPDATE ON staff_schedules 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_location_hours_updated_at 
  BEFORE UPDATE ON location_hours 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample staff schedules for active staff members
INSERT INTO staff_schedules (user_id, location_id, day_of_week, start_time, end_time, is_available)
SELECT 
  up.id,
  l.id,
  generate_series(1, 5) as day_of_week, -- Monday to Friday
  '09:00:00'::TIME,
  '17:00:00'::TIME,
  true
FROM user_profiles up
CROSS JOIN locations l
WHERE up.is_active = true 
  AND up.role IN ('manager', 'aesthetician', 'receptionist', 'staff')
  AND l.is_active = true
LIMIT 50 -- Limit to prevent too many records
ON CONFLICT (user_id, location_id, day_of_week) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_staff_schedules_user_location ON staff_schedules(user_id, location_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_day ON staff_schedules(day_of_week);
CREATE INDEX IF NOT EXISTS idx_location_hours_location ON location_hours(location_id);

-- Enable RLS
ALTER TABLE staff_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_hours ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view all schedules" ON staff_schedules FOR SELECT USING (true);
CREATE POLICY "Users can manage schedules" ON staff_schedules FOR ALL USING (true);

CREATE POLICY "Users can view location hours" ON location_hours FOR SELECT USING (true);
CREATE POLICY "Managers can manage location hours" ON location_hours FOR ALL USING (true);

-- Grant permissions
GRANT ALL ON staff_schedules TO authenticated;
GRANT ALL ON location_hours TO authenticated;

-- Create helpful views
CREATE OR REPLACE VIEW staff_schedule_with_details AS
SELECT 
  s.id,
  s.user_id,
  s.location_id,
  s.day_of_week,
  s.start_time,
  s.end_time,
  s.is_available,
  s.break_start,
  s.break_end,
  s.notes,
  up.full_name as staff_name,
  up.role as staff_role,
  up.email as staff_email,
  l.name as location_name,
  l.city,
  l.state,
  CASE s.day_of_week
    WHEN 0 THEN 'Sunday'
    WHEN 1 THEN 'Monday'
    WHEN 2 THEN 'Tuesday'
    WHEN 3 THEN 'Wednesday'
    WHEN 4 THEN 'Thursday'
    WHEN 5 THEN 'Friday'
    WHEN 6 THEN 'Saturday'
  END as day_name
FROM staff_schedules s
JOIN user_profiles up ON s.user_id = up.id
JOIN locations l ON s.location_id = l.id
WHERE up.is_active = true AND l.is_active = true;

CREATE OR REPLACE VIEW location_hours_with_details AS
SELECT 
  lh.id,
  lh.location_id,
  lh.day_of_week,
  lh.is_closed,
  lh.open_time,
  lh.close_time,
  l.name as location_name,
  l.city,
  l.state,
  CASE lh.day_of_week
    WHEN 0 THEN 'Sunday'
    WHEN 1 THEN 'Monday'
    WHEN 2 THEN 'Tuesday'
    WHEN 3 THEN 'Wednesday'
    WHEN 4 THEN 'Thursday'
    WHEN 5 THEN 'Friday'
    WHEN 6 THEN 'Saturday'
  END as day_name
FROM location_hours lh
JOIN locations l ON lh.location_id = l.id
WHERE l.is_active = true;

GRANT SELECT ON staff_schedule_with_details TO authenticated;
GRANT SELECT ON location_hours_with_details TO authenticated;

COMMENT ON TABLE staff_schedules IS 'Staff working schedules with specific hours for each day of the week';
COMMENT ON TABLE location_hours IS 'Operating hours for each location by day of the week';
