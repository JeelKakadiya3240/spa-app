-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES client_profiles(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    appointment_time VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50),
    payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded', 'failed')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create appointment_treatments table (for future use)
CREATE TABLE IF NOT EXISTS appointment_treatments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    treatment_id UUID REFERENCES treatments(id) ON DELETE CASCADE,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL DEFAULT 60,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create appointment_addons table (for future use)
CREATE TABLE IF NOT EXISTS appointment_addons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    treatment_addon_id UUID REFERENCES treatment_addons(id) ON DELETE CASCADE,
    price DECIMAL(10,2) NOT NULL,
    consent_given BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create appointment_packages table (for future use)
CREATE TABLE IF NOT EXISTS appointment_packages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    package_session_id UUID REFERENCES package_sessions(id) ON DELETE CASCADE,
    sessions_used INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_appointments_client_id ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_location_id ON appointments(location_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointment_treatments_appointment_id ON appointment_treatments(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_addons_appointment_id ON appointment_addons(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_packages_appointment_id ON appointment_packages(appointment_id);

-- Enable RLS (Row Level Security)
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_packages ENABLE ROW LEVEL SECURITY;

-- Create policies for appointments (allow all operations for now)
CREATE POLICY "Allow all operations on appointments" ON appointments FOR ALL USING (true);
CREATE POLICY "Allow all operations on appointment_treatments" ON appointment_treatments FOR ALL USING (true);
CREATE POLICY "Allow all operations on appointment_addons" ON appointment_addons FOR ALL USING (true);
CREATE POLICY "Allow all operations on appointment_packages" ON appointment_packages FOR ALL USING (true);

-- Add some sample data for testing
INSERT INTO appointments (client_id, location_id, appointment_date, appointment_time, total_amount, payment_method, status, notes)
SELECT 
    cp.id,
    l.id,
    CURRENT_DATE + INTERVAL '1 day',
    '10:00 AM',
    150.00,
    'card',
    'scheduled',
    'Sample appointment for testing'
FROM client_profiles cp
CROSS JOIN locations l
WHERE cp.email = 'john.doe@example.com' 
AND l.name = 'Downtown Spa'
LIMIT 1
ON CONFLICT DO NOTHING;
