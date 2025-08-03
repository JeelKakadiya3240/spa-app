-- Fix Database Schema - Final Version
-- This script ensures all tables have the correct structure based on the actual database schema

-- 1. Add missing columns to locations table if they don't exist
DO $$
BEGIN
    -- Add timezone column if it doesn't exist (it's required according to schema)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'timezone') THEN
        ALTER TABLE locations ADD COLUMN timezone TEXT NOT NULL DEFAULT 'America/New_York';
    END IF;
    
    -- Make timezone NOT NULL if it exists but is nullable
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'timezone' AND is_nullable = 'YES') THEN
        UPDATE locations SET timezone = 'America/New_York' WHERE timezone IS NULL;
        ALTER TABLE locations ALTER COLUMN timezone SET NOT NULL;
    END IF;
END $$;

-- 2. Add missing columns to treatments table if they don't exist
DO $$
BEGIN
    -- Add category column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'treatments' AND column_name = 'category') THEN
        ALTER TABLE treatments ADD COLUMN category VARCHAR(255) DEFAULT 'General';
    END IF;
    
    -- Add consent_required column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'treatments' AND column_name = 'consent_required') THEN
        ALTER TABLE treatments ADD COLUMN consent_required BOOLEAN DEFAULT false;
    END IF;
    
    -- Add consent_text column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'treatments' AND column_name = 'consent_text') THEN
        ALTER TABLE treatments ADD COLUMN consent_text TEXT;
    END IF;
END $$;

-- 3. Add missing columns to client_profiles table if they don't exist
DO $$
BEGIN
    -- Add membership_type column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'membership_type') THEN
        ALTER TABLE client_profiles ADD COLUMN membership_type VARCHAR(255) DEFAULT 'none';
    END IF;
    
    -- Add total_spent column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'total_spent') THEN
        ALTER TABLE client_profiles ADD COLUMN total_spent NUMERIC(10,2) DEFAULT 0;
    END IF;
    
    -- Add preferred_therapist column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'preferred_therapist') THEN
        ALTER TABLE client_profiles ADD COLUMN preferred_therapist VARCHAR(255);
    END IF;
    
    -- Add notes column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'notes') THEN
        ALTER TABLE client_profiles ADD COLUMN notes TEXT;
    END IF;
END $$;

-- 4. Add missing columns to equipment table if they don't exist
DO $$
BEGIN
    -- Add category column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'equipment' AND column_name = 'category') THEN
        ALTER TABLE equipment ADD COLUMN category VARCHAR(255) DEFAULT 'General';
    END IF;
END $$;

-- 5. Add missing columns to room_bookings table if they don't exist
DO $$
BEGIN
    -- Add created_by column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'created_by') THEN
        ALTER TABLE room_bookings ADD COLUMN created_by UUID;
    END IF;
END $$;

-- 6. Add missing columns to appointments table if they don't exist
DO $$
BEGIN
    -- Add appointment_time column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'appointment_time') THEN
        ALTER TABLE appointments ADD COLUMN appointment_time TIME;
    END IF;
    
    -- Add payment_method column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'payment_method') THEN
        ALTER TABLE appointments ADD COLUMN payment_method VARCHAR(255);
    END IF;
    
    -- Add payment_status column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'payment_status') THEN
        ALTER TABLE appointments ADD COLUMN payment_status VARCHAR(255) DEFAULT 'pending';
    END IF;
END $$;

-- 7. Insert sample data if tables are empty
INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, timezone) 
SELECT 'Downtown Spa', 'downtown-spa', '123 Main St', 'New York', 'NY', '10001', '(555) 123-4567', 'info@downtownspa.com', 'America/New_York'
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'downtown-spa');

INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, timezone) 
SELECT 'Uptown Wellness', 'uptown-wellness', '456 Park Ave', 'New York', 'NY', '10002', '(555) 987-6543', 'contact@uptownwellness.com', 'America/New_York'
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'uptown-wellness');

INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, timezone) 
SELECT 'Westside Retreat', 'westside-retreat', '789 West St', 'Los Angeles', 'CA', '90210', '(555) 456-7890', 'hello@westsideretreat.com', 'America/Los_Angeles'
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'westside-retreat');

INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, timezone) 
SELECT 'Miami Beach Spa', 'miami-beach-spa', '321 Ocean Dr', 'Miami', 'FL', '33139', '(555) 321-6540', 'info@miamibeachspa.com', 'America/New_York'
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'miami-beach-spa');

-- Sample room types
INSERT INTO room_types (name, description, color, icon, allows_multiple_rooms) 
SELECT 'Treatment Room', 'Standard treatment room for various therapies', '#3B82F6', 'bed', false
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Treatment Room');

INSERT INTO room_types (name, description, color, icon, allows_multiple_rooms) 
SELECT 'Massage Room', 'Specialized massage therapy room', '#10B981', 'heart', false
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Massage Room');

INSERT INTO room_types (name, description, color, icon, allows_multiple_rooms) 
SELECT 'Consultation Room', 'Client consultation and assessment space', '#F59E0B', 'user', false
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Consultation Room');

INSERT INTO room_types (name, description, color, icon, allows_multiple_rooms) 
SELECT 'Group Room', 'Large room for group sessions', '#8B5CF6', 'users', true
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Group Room');

INSERT INTO room_types (name, description, color, icon, allows_multiple_rooms) 
SELECT 'Relaxation Lounge', 'Post-treatment relaxation area', '#06B6D4', 'coffee', true
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Relaxation Lounge');

-- Sample equipment
INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Massage Table', 'Professional adjustable massage table', 'Furniture', false
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Massage Table');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Essential Oil Diffuser', 'Aromatherapy essential oil diffuser', 'Aromatherapy', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Essential Oil Diffuser');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Hot Stone Set', 'Complete heated massage stone set', 'Massage', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Hot Stone Set');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Sound System', 'Bluetooth relaxation music system', 'Audio', false
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Sound System');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Towel Warmer', 'Electric heated towel cabinet', 'Comfort', false
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Towel Warmer');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Facial Steamer', 'Professional facial steaming device', 'Skincare', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Facial Steamer');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'UV Sanitizer', 'UV light equipment sanitizer', 'Hygiene', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'UV Sanitizer');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Meditation Cushions', 'Set of meditation and relaxation cushions', 'Comfort', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Meditation Cushions');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Himalayan Salt Lamp', 'Natural salt crystal lamp for ambiance', 'Ambiance', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Himalayan Salt Lamp');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Reflexology Chair', 'Specialized reflexology treatment chair', 'Furniture', false
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Reflexology Chair');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Cupping Set', 'Professional cupping therapy equipment', 'Therapy', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Cupping Set');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Infrared Heat Lamp', 'Therapeutic infrared heating device', 'Therapy', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Infrared Heat Lamp');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Bamboo Massage Tools', 'Set of bamboo massage implements', 'Massage', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Bamboo Massage Tools');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'Aromatherapy Cart', 'Mobile cart for essential oils and supplies', 'Aromatherapy', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Aromatherapy Cart');

INSERT INTO equipment (name, description, category, is_portable) 
SELECT 'White Noise Machine', 'Sound masking device for privacy', 'Audio', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'White Noise Machine');

-- Sample treatments
INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Swedish Massage', 'Relaxing full-body massage with long flowing strokes', 'Massage', 60, 120.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Swedish Massage');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Deep Tissue Massage', 'Therapeutic deep muscle work for tension relief', 'Massage', 90, 150.00, true
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Deep Tissue Massage');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Hot Stone Massage', 'Massage therapy using heated volcanic stones', 'Massage', 75, 140.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hot Stone Massage');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Aromatherapy Session', 'Essential oil therapy for relaxation and wellness', 'Aromatherapy', 45, 90.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Aromatherapy Session');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Facial Treatment', 'Rejuvenating facial care and skin analysis', 'Skincare', 60, 100.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Facial Treatment');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Reflexology', 'Foot and hand pressure point therapy', 'Therapy', 50, 85.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Reflexology');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Cupping Therapy', 'Traditional cupping treatment for muscle relief', 'Therapy', 45, 95.00, true
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Cupping Therapy');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Prenatal Massage', 'Specialized massage for expecting mothers', 'Massage', 60, 130.00, true
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Prenatal Massage');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Sports Massage', 'Athletic performance and recovery massage', 'Massage', 75, 135.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Sports Massage');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Couples Massage', 'Side-by-side massage experience for two', 'Massage', 60, 240.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Couples Massage');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Meditation Session', 'Guided meditation and mindfulness practice', 'Wellness', 30, 50.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Meditation Session');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Reiki Healing', 'Energy healing and chakra balancing session', 'Energy Work', 60, 110.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Reiki Healing');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Body Scrub', 'Exfoliating full-body treatment', 'Skincare', 45, 95.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Body Scrub');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Lymphatic Drainage', 'Gentle massage to stimulate lymph flow', 'Therapy', 60, 125.00, true
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Lymphatic Drainage');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Acupuncture', 'Traditional Chinese needle therapy', 'Therapy', 60, 115.00, true
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Acupuncture');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Infrared Sauna', 'Detoxifying infrared heat therapy session', 'Wellness', 30, 65.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Infrared Sauna');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Crystal Healing', 'Chakra balancing with healing crystals', 'Energy Work', 45, 80.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Crystal Healing');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Hydrotherapy', 'Water-based therapeutic treatment', 'Therapy', 40, 90.00, true
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hydrotherapy');

INSERT INTO treatments (name, description, category, duration, base_price, consent_required) 
SELECT 'Sound Bath', 'Healing sound frequency meditation', 'Wellness', 60, 75.00, false
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Sound Bath');

-- Sample clients
INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'John Smith', 'John', 'Smith', 'john.smith@email.com', '(555) 111-2222', 'premium', 'SPA-PREMIUM-001', 'QR-SPA-PREMIUM-001'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'john.smith@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Sarah Johnson', 'Sarah', 'Johnson', 'sarah.j@email.com', '(555) 333-4444', 'basic', 'SPA-BASIC-002', 'QR-SPA-BASIC-002'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'sarah.j@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Mike Wilson', 'Mike', 'Wilson', 'mike.w@email.com', '(555) 555-6666', 'none', 'SPA-GUEST-003', 'QR-SPA-GUEST-003'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'mike.w@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Emily Davis', 'Emily', 'Davis', 'emily.davis@email.com', '(555) 777-8888', 'premium', 'SPA-PREMIUM-004', 'QR-SPA-PREMIUM-004'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'emily.davis@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Robert Brown', 'Robert', 'Brown', 'robert.brown@email.com', '(555) 999-0000', 'basic', 'SPA-BASIC-005', 'QR-SPA-BASIC-005'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'robert.brown@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Lisa Anderson', 'Lisa', 'Anderson', 'lisa.anderson@email.com', '(555) 123-9876', 'premium', 'SPA-PREMIUM-006', 'QR-SPA-PREMIUM-006'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'lisa.anderson@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'David Martinez', 'David', 'Martinez', 'david.martinez@email.com', '(555) 456-1234', 'none', 'SPA-GUEST-007', 'QR-SPA-GUEST-007'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'david.martinez@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Jennifer Taylor', 'Jennifer', 'Taylor', 'jennifer.taylor@email.com', '(555) 789-4567', 'basic', 'SPA-BASIC-008', 'QR-SPA-BASIC-008'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'jennifer.taylor@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Christopher Lee', 'Christopher', 'Lee', 'christopher.lee@email.com', '(555) 234-5678', 'premium', 'SPA-PREMIUM-009', 'QR-SPA-PREMIUM-009'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'christopher.lee@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Amanda White', 'Amanda', 'White', 'amanda.white@email.com', '(555) 345-6789', 'basic', 'SPA-BASIC-010', 'QR-SPA-BASIC-010'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'amanda.white@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Kevin Garcia', 'Kevin', 'Garcia', 'kevin.garcia@email.com', '(555) 567-8901', 'none', 'SPA-GUEST-011', 'QR-SPA-GUEST-011'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'kevin.garcia@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Michelle Rodriguez', 'Michelle', 'Rodriguez', 'michelle.rodriguez@email.com', '(555) 678-9012', 'premium', 'SPA-PREMIUM-012', 'QR-SPA-PREMIUM-012'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'michelle.rodriguez@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Daniel Thompson', 'Daniel', 'Thompson', 'daniel.thompson@email.com', '(555) 890-1234', 'basic', 'SPA-BASIC-013', 'QR-SPA-BASIC-013'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'daniel.thompson@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Jessica Moore', 'Jessica', 'Moore', 'jessica.moore@email.com', '(555) 012-3456', 'premium', 'SPA-PREMIUM-014', 'QR-SPA-PREMIUM-014'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'jessica.moore@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Ryan Clark', 'Ryan', 'Clark', 'ryan.clark@email.com', '(555) 135-7924', 'none', 'SPA-GUEST-015', 'QR-SPA-GUEST-015'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'ryan.clark@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Nicole Lewis', 'Nicole', 'Lewis', 'nicole.lewis@email.com', '(555) 246-8135', 'basic', 'SPA-BASIC-016', 'QR-SPA-BASIC-016'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'nicole.lewis@email.com');

INSERT INTO client_profiles (full_name, first_name, last_name, email, phone, membership_type, membership_number, qr_code) 
SELECT 'Brandon Hall', 'Brandon', 'Hall', 'brandon.hall@email.com', '(555) 357-9246', 'premium', 'SPA-PREMIUM-017', 'QR-SPA-PREMIUM-017'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'brandon.hall@email.com');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_location ON appointments(location_id);
CREATE INDEX IF NOT EXISTS idx_room_bookings_room ON room_bookings(room_id);
CREATE INDEX IF NOT EXISTS idx_room_bookings_time ON room_bookings(start_time);
CREATE INDEX IF NOT EXISTS idx_client_profiles_email ON client_profiles(email);
CREATE INDEX IF NOT EXISTS idx_client_profiles_membership ON client_profiles(membership_number);
CREATE INDEX IF NOT EXISTS idx_locations_slug ON locations(slug);
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(category);
CREATE INDEX IF NOT EXISTS idx_equipment_category ON equipment(category);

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
        AND table_name IN ('locations', 'treatments', 'client_profiles', 'rooms', 'room_types', 'equipment', 'appointments', 'room_bookings')
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS update_%I_updated_at ON %I', t, t);
        EXECUTE format('CREATE TRIGGER update_%I_updated_at 
                       BEFORE UPDATE ON %I 
                       FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t, t);
    END LOOP;
END;
$$;

-- Final verification and summary
SELECT 
    'Database schema updated successfully!' as status,
    COUNT(*) as total_tables
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_name IN (
        'locations', 'treatments', 'client_profiles', 
        'rooms', 'room_types', 'equipment', 
        'appointments', 'room_bookings'
    );

-- Show sample data counts
SELECT 
    'locations' as table_name, COUNT(*) as record_count FROM locations
UNION ALL
SELECT 'treatments', COUNT(*) FROM treatments
UNION ALL
SELECT 'client_profiles', COUNT(*) FROM client_profiles
UNION ALL
SELECT 'room_types', COUNT(*) FROM room_types
UNION ALL
SELECT 'equipment', COUNT(*) FROM equipment
ORDER BY table_name;
