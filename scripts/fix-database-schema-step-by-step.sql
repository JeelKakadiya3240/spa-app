-- Fix Database Schema - Step by Step
-- This script will carefully add missing columns and fix schema issues

-- First, let's check what tables exist
DO $$
BEGIN
    RAISE NOTICE 'Checking existing database structure...';
END $$;

-- Add missing columns to existing tables

-- 1. Fix equipment table - add category column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'equipment' AND column_name = 'category'
    ) THEN
        ALTER TABLE equipment ADD COLUMN category VARCHAR(100) DEFAULT 'General';
        RAISE NOTICE 'Added category column to equipment table';
    END IF;
END $$;

-- 2. Fix equipment table - add is_portable column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'equipment' AND column_name = 'is_portable'
    ) THEN
        ALTER TABLE equipment ADD COLUMN is_portable BOOLEAN DEFAULT false;
        RAISE NOTICE 'Added is_portable column to equipment table';
    END IF;
END $$;

-- 3. Create treatment_location_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_location_settings (
    id SERIAL PRIMARY KEY,
    treatment_id INTEGER,
    location_id INTEGER,
    custom_price DECIMAL(10,2),
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Add foreign key constraints if they don't exist
DO $$
BEGIN
    -- Add foreign key for treatment_id if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'treatment_location_settings_treatment_id_fkey'
    ) THEN
        ALTER TABLE treatment_location_settings 
        ADD CONSTRAINT treatment_location_settings_treatment_id_fkey 
        FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE;
        RAISE NOTICE 'Added treatment_id foreign key to treatment_location_settings';
    END IF;

    -- Add foreign key for location_id if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'treatment_location_settings_location_id_fkey'
    ) THEN
        ALTER TABLE treatment_location_settings 
        ADD CONSTRAINT treatment_location_settings_location_id_fkey 
        FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
        RAISE NOTICE 'Added location_id foreign key to treatment_location_settings';
    END IF;
END $$;

-- 5. Add unique constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'treatment_location_settings_treatment_location_unique'
    ) THEN
        ALTER TABLE treatment_location_settings 
        ADD CONSTRAINT treatment_location_settings_treatment_location_unique 
        UNIQUE(treatment_id, location_id);
        RAISE NOTICE 'Added unique constraint to treatment_location_settings';
    END IF;
END $$;

-- 6. Fix room_equipment table - add missing columns
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'room_equipment' AND column_name = 'is_built_in'
    ) THEN
        ALTER TABLE room_equipment ADD COLUMN is_built_in BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added is_built_in column to room_equipment table';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'room_equipment' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE room_equipment ADD COLUMN is_active BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added is_active column to room_equipment table';
    END IF;
END $$;

-- 7. Fix room_types table - add missing columns
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'room_types' AND column_name = 'allows_multiple_rooms'
    ) THEN
        ALTER TABLE room_types ADD COLUMN allows_multiple_rooms BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added allows_multiple_rooms column to room_types table';
    END IF;
END $$;

-- 8. Ensure all tables have proper timestamps - Fixed variable naming
DO $$
DECLARE
    target_tables TEXT[] := ARRAY['locations', 'treatments', 'rooms', 'room_types', 'equipment', 'client_profiles', 'appointments'];
    current_table TEXT;
BEGIN
    FOREACH current_table IN ARRAY target_tables
    LOOP
        -- Add created_at if missing
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = current_table AND column_name = 'created_at'
        ) THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()', current_table);
            RAISE NOTICE 'Added created_at to % table', current_table;
        END IF;

        -- Add updated_at if missing
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = current_table AND column_name = 'updated_at'
        ) THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()', current_table);
            RAISE NOTICE 'Added updated_at to % table', current_table;
        END IF;
    END LOOP;
END $$;

-- 9. Now safely insert sample data
-- Sample locations (only if table is empty)
INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email) 
SELECT 'Downtown Spa', 'downtown-spa', '123 Main St', 'New York', 'NY', '10001', '(555) 123-4567', 'info@downtownspa.com'
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'downtown-spa');

INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email) 
SELECT 'Uptown Wellness', 'uptown-wellness', '456 Park Ave', 'New York', 'NY', '10002', '(555) 987-6543', 'contact@uptownwellness.com'
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'uptown-wellness');

-- Sample room types (only if table is empty)
INSERT INTO room_types (name, description, color, icon) 
SELECT 'Treatment Room', 'Standard treatment room', '#3B82F6', 'bed'
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Treatment Room');

INSERT INTO room_types (name, description, color, icon) 
SELECT 'Massage Room', 'Specialized massage room', '#10B981', 'heart'
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Massage Room');

INSERT INTO room_types (name, description, color, icon) 
SELECT 'Consultation Room', 'Client consultation space', '#F59E0B', 'user'
WHERE NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Consultation Room');

-- Sample equipment (now with category column)
INSERT INTO equipment (name, description, category) 
SELECT 'Massage Table', 'Professional massage table', 'Furniture'
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Massage Table');

INSERT INTO equipment (name, description, category) 
SELECT 'Essential Oil Diffuser', 'Aromatherapy diffuser', 'Aromatherapy'
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Essential Oil Diffuser');

INSERT INTO equipment (name, description, category) 
SELECT 'Hot Stone Set', 'Heated massage stones', 'Massage'
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Hot Stone Set');

INSERT INTO equipment (name, description, category) 
SELECT 'Sound System', 'Relaxation music system', 'Audio'
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Sound System');

-- Sample treatments
INSERT INTO treatments (name, description, category, duration, base_price) 
SELECT 'Swedish Massage', 'Relaxing full-body massage', 'Massage', 60, 120.00
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Swedish Massage');

INSERT INTO treatments (name, description, category, duration, base_price) 
SELECT 'Deep Tissue Massage', 'Therapeutic deep muscle work', 'Massage', 90, 150.00
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Deep Tissue Massage');

INSERT INTO treatments (name, description, category, duration, base_price) 
SELECT 'Aromatherapy Session', 'Essential oil therapy', 'Aromatherapy', 45, 90.00
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Aromatherapy Session');

-- Sample clients
INSERT INTO client_profiles (full_name, email, phone, membership_type) 
SELECT 'John Smith', 'john.smith@email.com', '(555) 111-2222', 'premium'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'john.smith@email.com');

INSERT INTO client_profiles (full_name, email, phone, membership_type) 
SELECT 'Sarah Johnson', 'sarah.j@email.com', '(555) 333-4444', 'basic'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'sarah.j@email.com');

-- Create some treatment location settings
INSERT INTO treatment_location_settings (treatment_id, location_id, custom_price, is_available)
SELECT t.id, l.id, t.base_price * 1.1, true
FROM treatments t
CROSS JOIN locations l
WHERE NOT EXISTS (
    SELECT 1 FROM treatment_location_settings tls 
    WHERE tls.treatment_id = t.id AND tls.location_id = l.id
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_treatment_location_settings_treatment ON treatment_location_settings(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_location_settings_location ON treatment_location_settings(location_id);

-- Show final table structure
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
    AND table_name IN (
        'locations', 'treatments', 'treatment_location_settings', 
        'rooms', 'room_types', 'equipment', 'client_profiles', 
        'appointments', 'room_equipment'
    )
ORDER BY table_name, ordinal_position;

-- Show row counts
DO $$
DECLARE
    target_tables TEXT[] := ARRAY['locations', 'treatments', 'treatment_location_settings', 'room_types', 'equipment', 'client_profiles'];
    current_table TEXT;
    row_count INTEGER;
BEGIN
    RAISE NOTICE 'Table row counts:';
    FOREACH current_table IN ARRAY target_tables
    LOOP
        EXECUTE format('SELECT COUNT(*) FROM %I', current_table) INTO row_count;
        RAISE NOTICE '% has % rows', current_table, row_count;
    END LOOP;
END $$;
