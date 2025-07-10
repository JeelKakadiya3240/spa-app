-- Create client_profiles table
CREATE TABLE IF NOT EXISTS client_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  membership_number VARCHAR(50) UNIQUE NOT NULL,
  qr_code VARCHAR(100) UNIQUE NOT NULL,
  date_of_birth DATE,
  preferred_location_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_visit TIMESTAMP WITH TIME ZONE,
  total_visits INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  
  CONSTRAINT fk_client_preferred_location 
    FOREIGN KEY (preferred_location_id) 
    REFERENCES locations(id) 
    ON DELETE SET NULL
);

-- Create client_sessions table for session management
CREATE TABLE IF NOT EXISTS client_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  access_token VARCHAR(255) UNIQUE NOT NULL,
  login_method VARCHAR(20) NOT NULL CHECK (login_method IN ('credentials', 'qr_code')),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT fk_session_client 
    FOREIGN KEY (client_id) 
    REFERENCES client_profiles(id) 
    ON DELETE CASCADE
);

-- Create client_packages table for membership packages
CREATE TABLE IF NOT EXISTS client_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  package_id UUID NOT NULL,
  purchase_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expiry_date TIMESTAMP WITH TIME ZONE,
  sessions_total INTEGER NOT NULL,
  sessions_used INTEGER DEFAULT 0,
  sessions_remaining INTEGER GENERATED ALWAYS AS (sessions_total - sessions_used) STORED,
  amount_paid DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT fk_client_package_client 
    FOREIGN KEY (client_id) 
    REFERENCES client_profiles(id) 
    ON DELETE CASCADE,
  CONSTRAINT fk_client_package_package 
    FOREIGN KEY (package_id) 
    REFERENCES packages(id) 
    ON DELETE RESTRICT
);

-- Create client_appointments table
CREATE TABLE IF NOT EXISTS client_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  location_id UUID NOT NULL,
  treatment_id UUID,
  package_session_id UUID,
  appointment_date TIMESTAMP WITH TIME ZONE NOT NULL,
  duration INTEGER NOT NULL,
  status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
  notes TEXT,
  staff_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT fk_client_appointment_client 
    FOREIGN KEY (client_id) 
    REFERENCES client_profiles(id) 
    ON DELETE CASCADE,
  CONSTRAINT fk_client_appointment_location 
    FOREIGN KEY (location_id) 
    REFERENCES locations(id) 
    ON DELETE RESTRICT,
  CONSTRAINT fk_client_appointment_treatment 
    FOREIGN KEY (treatment_id) 
    REFERENCES treatments(id) 
    ON DELETE SET NULL,
  CONSTRAINT fk_client_appointment_staff 
    FOREIGN KEY (staff_id) 
    REFERENCES user_profiles(id) 
    ON DELETE SET NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_client_profiles_email ON client_profiles(email);
CREATE INDEX IF NOT EXISTS idx_client_profiles_phone ON client_profiles(phone);
CREATE INDEX IF NOT EXISTS idx_client_profiles_membership ON client_profiles(membership_number);
CREATE INDEX IF NOT EXISTS idx_client_profiles_qr_code ON client_profiles(qr_code);
CREATE INDEX IF NOT EXISTS idx_client_profiles_full_name ON client_profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_client_profiles_active ON client_profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_client_profiles_last_visit ON client_profiles(last_visit);

CREATE INDEX IF NOT EXISTS idx_client_sessions_client_id ON client_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_client_sessions_access_token ON client_sessions(access_token);
CREATE INDEX IF NOT EXISTS idx_client_sessions_expires_at ON client_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_client_packages_client_id ON client_packages(client_id);
CREATE INDEX IF NOT EXISTS idx_client_packages_active ON client_packages(is_active);
CREATE INDEX IF NOT EXISTS idx_client_packages_expiry ON client_packages(expiry_date);

CREATE INDEX IF NOT EXISTS idx_client_appointments_client_id ON client_appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_client_appointments_date ON client_appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_client_appointments_status ON client_appointments(status);
CREATE INDEX IF NOT EXISTS idx_client_appointments_location ON client_appointments(location_id);

-- Create full-text search index for client names
CREATE INDEX IF NOT EXISTS idx_client_profiles_full_name_search ON client_profiles USING gin(to_tsvector('english', full_name));

-- Row Level Security (RLS) policies
ALTER TABLE client_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_appointments ENABLE ROW LEVEL SECURITY;

-- Policy for staff to access all client profiles
CREATE POLICY "Staff can access all client profiles" ON client_profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role IN ('admin', 'consultant', 'aesthetician', 'office')
      AND user_profiles.is_active = TRUE
    )
  );

-- Policy for clients to access only their own profile
CREATE POLICY "Clients can access their own profile" ON client_profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM client_sessions 
      WHERE client_sessions.client_id = client_profiles.id 
      AND client_sessions.access_token = current_setting('app.current_client_token', TRUE)
      AND client_sessions.expires_at > NOW()
    )
  );

-- Policy for staff to access all client sessions
CREATE POLICY "Staff can access all client sessions" ON client_sessions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role IN ('admin', 'consultant', 'aesthetician', 'office')
      AND user_profiles.is_active = TRUE
    )
  );

-- Policy for clients to access their own sessions
CREATE POLICY "Clients can access their own sessions" ON client_sessions
  FOR ALL USING (
    client_sessions.access_token = current_setting('app.current_client_token', TRUE)
  );

-- Policy for staff to access all client packages
CREATE POLICY "Staff can access all client packages" ON client_packages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role IN ('admin', 'consultant', 'aesthetician', 'office')
      AND user_profiles.is_active = TRUE
    )
  );

-- Policy for clients to access their own packages
CREATE POLICY "Clients can access their own packages" ON client_packages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM client_sessions 
      WHERE client_sessions.client_id = client_packages.client_id 
      AND client_sessions.access_token = current_setting('app.current_client_token', TRUE)
      AND client_sessions.expires_at > NOW()
    )
  );

-- Policy for staff to access all client appointments
CREATE POLICY "Staff can access all client appointments" ON client_appointments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role IN ('admin', 'consultant', 'aesthetician', 'office')
      AND user_profiles.is_active = TRUE
    )
  );

-- Policy for clients to access their own appointments
CREATE POLICY "Clients can access their own appointments" ON client_appointments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM client_sessions 
      WHERE client_sessions.client_id = client_appointments.client_id 
      AND client_sessions.access_token = current_setting('app.current_client_token', TRUE)
      AND client_sessions.expires_at > NOW()
    )
  );

-- Function to update client total_visits when appointment is completed
CREATE OR REPLACE FUNCTION update_client_visit_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update total_visits count when appointment status changes to completed
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    UPDATE client_profiles 
    SET 
      total_visits = total_visits + 1,
      last_visit = NOW(),
      updated_at = NOW()
    WHERE id = NEW.client_id;
  END IF;
  
  -- Decrease total_visits if appointment status changes from completed to something else
  IF OLD.status = 'completed' AND NEW.status != 'completed' THEN
    UPDATE client_profiles 
    SET 
      total_visits = GREATEST(total_visits - 1, 0),
      updated_at = NOW()
    WHERE id = NEW.client_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update client visit counts
CREATE TRIGGER update_client_visits_trigger
  AFTER INSERT OR UPDATE ON client_appointments
  FOR EACH ROW
  EXECUTE FUNCTION update_client_visit_count();

-- Function to update package sessions when appointment is completed
CREATE OR REPLACE FUNCTION update_package_sessions()
RETURNS TRIGGER AS $$
BEGIN
  -- Use a package session when appointment is completed
  IF NEW.status = 'completed' AND NEW.package_session_id IS NOT NULL AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    UPDATE client_packages 
    SET 
      sessions_used = sessions_used + 1,
      updated_at = NOW()
    WHERE id = NEW.package_session_id;
  END IF;
  
  -- Return a package session if appointment status changes from completed
  IF OLD.status = 'completed' AND NEW.status != 'completed' AND NEW.package_session_id IS NOT NULL THEN
    UPDATE client_packages 
    SET 
      sessions_used = GREATEST(sessions_used - 1, 0),
      updated_at = NOW()
    WHERE id = NEW.package_session_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update package sessions
CREATE TRIGGER update_package_sessions_trigger
  AFTER INSERT OR UPDATE ON client_appointments
  FOR EACH ROW
  EXECUTE FUNCTION update_package_sessions();

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_client_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM client_sessions 
  WHERE expires_at < NOW() - INTERVAL '1 day';
END;
$$ LANGUAGE plpgsql;

-- Function to generate unique membership number
CREATE OR REPLACE FUNCTION generate_membership_number()
RETURNS VARCHAR(50) AS $$
DECLARE
  new_number VARCHAR(50);
  counter INTEGER := 0;
BEGIN
  LOOP
    new_number := 'JSO' || LPAD((EXTRACT(EPOCH FROM NOW())::BIGINT % 1000000)::TEXT, 6, '0') || LPAD((RANDOM() * 1000)::INTEGER::TEXT, 3, '0');
    
    -- Check if this number already exists
    IF NOT EXISTS (SELECT 1 FROM client_profiles WHERE membership_number = new_number) THEN
      RETURN new_number;
    END IF;
    
    counter := counter + 1;
    IF counter > 100 THEN
      RAISE EXCEPTION 'Unable to generate unique membership number after 100 attempts';
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function to generate unique QR code
CREATE OR REPLACE FUNCTION generate_qr_code()
RETURNS VARCHAR(100) AS $$
DECLARE
  new_code VARCHAR(100);
  counter INTEGER := 0;
BEGIN
  LOOP
    new_code := 'QR' || EXTRACT(EPOCH FROM NOW())::BIGINT::TEXT || LPAD((RANDOM() * 10000)::INTEGER::TEXT, 4, '0');
    
    -- Check if this code already exists
    IF NOT EXISTS (SELECT 1 FROM client_profiles WHERE qr_code = new_code) THEN
      RETURN new_code;
    END IF;
    
    counter := counter + 1;
    IF counter > 100 THEN
      RAISE EXCEPTION 'Unable to generate unique QR code after 100 attempts';
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Sample client data for testing
INSERT INTO client_profiles (
  email, phone, first_name, last_name, full_name, 
  membership_number, qr_code, date_of_birth, total_visits, last_visit
) VALUES 
  ('sarah.johnson@email.com', '5551234567', 'Sarah', 'Johnson', 'Sarah Johnson', 
   'JSO1234567890', 'QR1234567890123', '1990-05-15', 12, NOW() - INTERVAL '2 days'),
  ('mike.davis@email.com', '5552345678', 'Mike', 'Davis', 'Mike Davis', 
   'JSO2345678901', 'QR2345678901234', '1985-08-22', 8, NOW() - INTERVAL '1 week'),
  ('lisa.chen@email.com', '5553456789', 'Lisa', 'Chen', 'Lisa Chen', 
   'JSO3456789012', 'QR3456789012345', '1992-03-10', 15, NOW() - INTERVAL '3 days'),
  ('james.wilson@email.com', '5554567890', 'James', 'Wilson', 'James Wilson', 
   'JSO4567890123', 'QR4567890123456', '1988-12-05', 6, NOW() - INTERVAL '5 days'),
  ('emma.brown@email.com', '5555678901', 'Emma', 'Brown', 'Emma Brown', 
   'JSO5678901234', 'QR5678901234567', '1995-07-18', 9, NOW() - INTERVAL '1 day')
ON CONFLICT (email) DO NOTHING;

-- Create a view for client search with additional computed fields
CREATE OR REPLACE VIEW client_search_view AS
SELECT 
  cp.*,
  CASE 
    WHEN cp.last_visit IS NULL THEN 'Never'
    WHEN cp.last_visit > NOW() - INTERVAL '7 days' THEN 'This Week'
    WHEN cp.last_visit > NOW() - INTERVAL '30 days' THEN 'This Month'
    WHEN cp.last_visit > NOW() - INTERVAL '90 days' THEN 'Last 3 Months'
    ELSE 'Over 3 Months'
  END AS last_visit_category,
  CASE 
    WHEN cp.total_visits >= 20 THEN 'VIP'
    WHEN cp.total_visits >= 10 THEN 'Regular'
    WHEN cp.total_visits >= 5 THEN 'Frequent'
    ELSE 'New'
  END AS client_tier,
  l.name AS preferred_location_name,
  COUNT(cpa.id) FILTER (WHERE cpa.is_active = TRUE) AS active_packages,
  COUNT(ca.id) FILTER (WHERE ca.appointment_date > NOW() AND ca.status IN ('scheduled', 'confirmed')) AS upcoming_appointments
FROM client_profiles cp
LEFT JOIN locations l ON cp.preferred_location_id = l.id
LEFT JOIN client_packages cpa ON cp.id = cpa.client_id
LEFT JOIN client_appointments ca ON cp.id = ca.client_id
WHERE cp.is_active = TRUE
GROUP BY cp.id, l.name;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON client_profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON client_sessions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON client_packages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON client_appointments TO service_role;
GRANT SELECT ON client_search_view TO service_role;

-- Grant permissions to authenticated users (staff)
GRANT SELECT, INSERT, UPDATE ON client_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON client_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON client_packages TO authenticated;
GRANT SELECT, INSERT, UPDATE ON client_appointments TO authenticated;
GRANT SELECT ON client_search_view TO authenticated;

-- Comments for documentation
COMMENT ON TABLE client_profiles IS 'Client profiles with email, phone, membership number, and QR code identification';
COMMENT ON TABLE client_sessions IS 'Client session management for login tracking';
COMMENT ON TABLE client_packages IS 'Client membership packages and session tracking';
COMMENT ON TABLE client_appointments IS 'Client appointment bookings and history';
COMMENT ON VIEW client_search_view IS 'Enhanced client search with computed fields and statistics';

COMMENT ON COLUMN client_profiles.membership_number IS 'Unique membership number in format JSO123456789';
COMMENT ON COLUMN client_profiles.qr_code IS 'Unique QR code for quick client identification';
COMMENT ON COLUMN client_sessions.login_method IS 'Method used for login: credentials (email/phone + membership) or qr_code';
COMMENT ON COLUMN client_packages.sessions_remaining IS 'Computed column: sessions_total - sessions_used';

-- Create notification for successful setup
DO $$
BEGIN
  RAISE NOTICE 'Client authentication system setup completed successfully!';
  RAISE NOTICE 'Created tables: client_profiles, client_sessions, client_packages, client_appointments';
  RAISE NOTICE 'Created functions: update_client_visit_count, update_package_sessions, cleanup_expired_client_sessions';
  RAISE NOTICE 'Created view: client_search_view';
  RAISE NOTICE 'Sample clients created with membership numbers and QR codes';
END $$;
