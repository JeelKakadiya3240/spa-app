-- Fix Database Schema - Complete Setup
-- This script will create missing tables and columns that are causing the API errors

-- First, let's ensure all base tables exist with correct structure

-- 1. Fix locations table
CREATE TABLE IF NOT EXISTS locations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Fix treatments table
CREATE TABLE IF NOT EXISTS treatments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    duration INTEGER, -- in minutes
    base_price DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Fix treatment_location_settings table (this is causing the main error)
CREATE TABLE IF NOT EXISTS treatment_location_settings (
    id SERIAL PRIMARY KEY,
    treatment_id INTEGER REFERENCES treatments(id) ON DELETE CASCADE,
    location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
    custom_price DECIMAL(10,2), -- This column was missing!
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, location_id)
);

-- 4. Fix room_types table
CREATE TABLE IF NOT EXISTS room_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6', -- hex color
    icon VARCHAR(50) DEFAULT 'square',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Fix rooms table
CREATE TABLE IF NOT EXISTS rooms (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    capacity INTEGER DEFAULT 1,
    location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
    room_type_id INTEGER REFERENCES room_types(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Fix equipment table
CREATE TABLE IF NOT EXISTS equipment (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) DEFAULT 'General',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Fix room_equipment table
CREATE TABLE IF NOT EXISTS room_equipment (
    id SERIAL PRIMARY KEY,
    room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
    equipment_id INTEGER REFERENCES equipment(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(room_id, equipment_id)
);

-- 8. Fix treatment_equipment_requirements table
CREATE TABLE IF NOT EXISTS treatment_equipment_requirements (
    id SERIAL PRIMARY KEY,
    treatment_id INTEGER REFERENCES treatments(id) ON DELETE CASCADE,
    equipment_id INTEGER REFERENCES equipment(id) ON DELETE CASCADE,
    is_required BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, equipment_id)
);

-- 9. Fix client_profiles table
CREATE TABLE IF NOT EXISTS client_profiles (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    membership_type VARCHAR(50) DEFAULT 'none',
    membership_number VARCHAR(50) UNIQUE,
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    medical_conditions TEXT,
    allergies TEXT,
    preferred_therapist VARCHAR(255),
    marketing_consent BOOLEAN DEFAULT false,
    total_visits INTEGER DEFAULT 0,
    total_spent DECIMAL(10,2) DEFAULT 0,
    last_visit TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Fix appointments table
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES client_profiles(id),
    treatment_id INTEGER REFERENCES treatments(id),
    location_id INTEGER REFERENCES locations(id),
    appointment_date DATE NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'confirmed',
    payment_status VARCHAR(20) DEFAULT 'pending',
    total_amount DECIMAL(10,2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Fix room_bookings table
CREATE TABLE IF NOT EXISTS room_bookings (
    id SERIAL PRIMARY KEY,
    room_id INTEGER REFERENCES rooms(id),
    appointment_id INTEGER REFERENCES appointments(id),
    client_id INTEGER REFERENCES client_profiles(id),
    booking_type VARCHAR(50) DEFAULT 'treatment',
    title VARCHAR(255),
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'confirmed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add some sample data to test the APIs

-- Sample locations
INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email) VALUES
('Downtown Spa', 'downtown-spa', '123 Main St', 'New York', 'NY', '10001', '(555) 123-4567', 'info@downtownspa.com'),
('Uptown Wellness', 'uptown-wellness', '456 Park Ave', 'New York', 'NY', '10002', '(555) 987-6543', 'contact@uptownwellness.com')
ON CONFLICT (slug) DO NOTHING;

-- Sample room types
INSERT INTO room_types (name, description, color, icon) VALUES
('Treatment Room', 'Standard treatment room', '#3B82F6', 'bed'),
('Massage Room', 'Specialized massage room', '#10B981', 'heart'),
('Consultation Room', 'Client consultation space', '#F59E0B', 'user'),
('Relaxation Room', 'Post-treatment relaxation', '#8B5CF6', 'moon'),
('Therapy Room', 'Physical therapy space', '#EF4444', 'activity'),
('Meditation Room', 'Quiet meditation space', '#6B7280', 'circle'),
('Group Room', 'Large group activities', '#EC4899', 'users')
ON CONFLICT (name) DO NOTHING;

-- Sample equipment
INSERT INTO equipment (name, description, category) VALUES
('Massage Table', 'Professional massage table', 'Furniture'),
('Essential Oil Diffuser', 'Aromatherapy diffuser', 'Aromatherapy'),
('Hot Stone Set', 'Heated massage stones', 'Massage'),
('Sound System', 'Relaxation music system', 'Audio'),
('Towel Warmer', 'Heated towel cabinet', 'Comfort'),
('Meditation Cushions', 'Comfortable seating', 'Meditation'),
('Exercise Mats', 'Yoga and exercise mats', 'Fitness'),
('Therapy Balls', 'Physical therapy equipment', 'Therapy'),
('Candles', 'Scented relaxation candles', 'Ambiance'),
('Water Feature', 'Relaxing water fountain', 'Ambiance')
ON CONFLICT DO NOTHING;

-- Sample treatments
INSERT INTO treatments (name, description, category, duration, base_price) VALUES
('Swedish Massage', 'Relaxing full-body massage', 'Massage', 60, 120.00),
('Deep Tissue Massage', 'Therapeutic deep muscle work', 'Massage', 90, 150.00),
('Hot Stone Massage', 'Massage with heated stones', 'Massage', 75, 140.00),
('Aromatherapy Session', 'Essential oil therapy', 'Aromatherapy', 45, 90.00),
('Facial Treatment', 'Rejuvenating facial care', 'Skincare', 60, 100.00),
('Meditation Session', 'Guided meditation', 'Wellness', 30, 50.00),
('Yoga Class', 'Group yoga session', 'Fitness', 60, 25.00),
('Consultation', 'Initial wellness consultation', 'Consultation', 30, 75.00)
ON CONFLICT DO NOTHING;

-- Sample clients
INSERT INTO client_profiles (full_name, email, phone, membership_type) VALUES
('John Smith', 'john.smith@email.com', '(555) 111-2222', 'premium'),
('Sarah Johnson', 'sarah.j@email.com', '(555) 333-4444', 'basic'),
('Mike Wilson', 'mike.w@email.com', '(555) 555-6666', 'none'),
('Emily Davis', 'emily.d@email.com', '(555) 777-8888', 'premium'),
('David Brown', 'david.b@email.com', '(555) 999-0000', 'basic')
ON CONFLICT (email) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_location ON appointments(location_id);
CREATE INDEX IF NOT EXISTS idx_room_bookings_room ON room_bookings(room_id);
CREATE INDEX IF NOT EXISTS idx_room_bookings_time ON room_bookings(start_time);
CREATE INDEX IF NOT EXISTS idx_treatment_location_settings_treatment ON treatment_location_settings(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_location_settings_location ON treatment_location_settings(location_id);

-- Update timestamps function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at columns
DO $$
DECLARE
    t text;
BEGIN
    FOR t IN
        SELECT table_name 
        FROM information_schema.columns 
        WHERE column_name = 'updated_at' 
        AND table_schema = 'public'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS update_%I_updated_at ON %I', t, t);
        EXECUTE format('CREATE TRIGGER update_%I_updated_at 
                       BEFORE UPDATE ON %I 
                       FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t, t);
    END LOOP;
END;
$$;

-- Verify the schema
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
    AND table_name IN (
        'locations', 'treatments', 'treatment_location_settings', 
        'rooms', 'room_types', 'equipment', 'client_profiles', 
        'appointments', 'room_bookings'
    )
ORDER BY table_name, ordinal_position;
