-- Fix Database Schema Step by Step
-- This script will add missing columns and tables to fix API errors

-- First, let's check what tables exist
DO $$
BEGIN
    RAISE NOTICE 'Starting database schema fixes...';
END $$;

-- Add missing columns to equipment table
DO $$
BEGIN
    -- Add category column to equipment if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'equipment' AND column_name = 'category'
    ) THEN
        ALTER TABLE equipment ADD COLUMN category VARCHAR(100);
        RAISE NOTICE 'Added category column to equipment table';
    END IF;

    -- Add is_portable column to equipment if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'equipment' AND column_name = 'is_portable'
    ) THEN
        ALTER TABLE equipment ADD COLUMN is_portable BOOLEAN DEFAULT false;
        RAISE NOTICE 'Added is_portable column to equipment table';
    END IF;
END $$;

-- Add missing columns to treatments table
DO $$
BEGIN
    -- Add category column to treatments if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'category'
    ) THEN
        ALTER TABLE treatments ADD COLUMN category VARCHAR(100);
        RAISE NOTICE 'Added category column to treatments table';
    END IF;

    -- Add duration column to treatments if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'duration'
    ) THEN
        ALTER TABLE treatments ADD COLUMN duration INTEGER DEFAULT 60;
        RAISE NOTICE 'Added duration column to treatments table';
    END IF;

    -- Add base_price column to treatments if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'base_price'
    ) THEN
        ALTER TABLE treatments ADD COLUMN base_price DECIMAL(10,2) DEFAULT 0.00;
        RAISE NOTICE 'Added base_price column to treatments table';
    END IF;
END $$;

-- Create treatment_location_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_location_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID,
    location_id UUID,
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add missing columns to treatment_location_settings table
DO $$
BEGIN
    -- Add custom_price column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_location_settings' AND column_name = 'custom_price'
    ) THEN
        ALTER TABLE treatment_location_settings ADD COLUMN custom_price DECIMAL(10,2);
        RAISE NOTICE 'Added custom_price column to treatment_location_settings table';
    END IF;
END $$;

-- Add foreign key constraints if they don't exist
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

    -- Add unique constraint if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'treatment_location_settings_unique'
    ) THEN
        ALTER TABLE treatment_location_settings 
        ADD CONSTRAINT treatment_location_settings_unique 
        UNIQUE(treatment_id, location_id);
        RAISE NOTICE 'Added unique constraint to treatment_location_settings';
    END IF;
END $$;

-- Add missing columns to client_profiles table
DO $$
BEGIN
    -- Add membership_type column to client_profiles if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'client_profiles' AND column_name = 'membership_type'
    ) THEN
        ALTER TABLE client_profiles ADD COLUMN membership_type VARCHAR(50) DEFAULT 'basic';
        RAISE NOTICE 'Added membership_type column to client_profiles table';
    END IF;
END $$;

-- Insert sample data for equipment (only if table is empty)
INSERT INTO equipment (name, description, category, is_portable)
SELECT 'Massage Table', 'Professional massage table', 'Furniture', false
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Massage Table');

INSERT INTO equipment (name, description, category, is_portable)
SELECT 'Aromatherapy Diffuser', 'Essential oil diffuser', 'Aromatherapy', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Aromatherapy Diffuser');

INSERT INTO equipment (name, description, category, is_portable)
SELECT 'Hot Stone Warmer', 'Electric stone heating unit', 'Heating', false
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Hot Stone Warmer');

INSERT INTO equipment (name, description, category, is_portable)
SELECT 'Sound System', 'Bluetooth speakers for relaxation music', 'Audio', true
WHERE NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Sound System');

-- Insert sample data for treatments (only if table is empty)
INSERT INTO treatments (name, description, category, duration, base_price)
SELECT 'Swedish Massage', 'Relaxing full body massage', 'Massage', 60, 120.00
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Swedish Massage');

INSERT INTO treatments (name, description, category, duration, base_price)
SELECT 'Deep Tissue Massage', 'Therapeutic deep muscle massage', 'Massage', 90, 150.00
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Deep Tissue Massage');

INSERT INTO treatments (name, description, category, duration, base_price)
SELECT 'Aromatherapy Facial', 'Relaxing facial with essential oils', 'Facial', 75, 100.00
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Aromatherapy Facial');

INSERT INTO treatments (name, description, category, duration, base_price)
SELECT 'Hot Stone Therapy', 'Massage with heated stones', 'Massage', 90, 180.00
WHERE NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hot Stone Therapy');

-- Insert sample data for client_profiles (only if table is empty)
INSERT INTO client_profiles (first_name, last_name, full_name, email, phone, membership_type)
SELECT 'John', 'Smith', 'John Smith', 'john.smith@email.com', '(555) 111-2222', 'premium'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'john.smith@email.com');

INSERT INTO client_profiles (first_name, last_name, full_name, email, phone, membership_type)
SELECT 'Sarah', 'Johnson', 'Sarah Johnson', 'sarah.johnson@email.com', '(555) 333-4444', 'basic'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'sarah.johnson@email.com');

INSERT INTO client_profiles (first_name, last_name, full_name, email, phone, membership_type)
SELECT 'Mike', 'Davis', 'Mike Davis', 'mike.davis@email.com', '(555) 555-6666', 'premium'
WHERE NOT EXISTS (SELECT 1 FROM client_profiles WHERE email = 'mike.davis@email.com');

-- Insert sample treatment location settings (only after custom_price column exists)
INSERT INTO treatment_location_settings (treatment_id, location_id, custom_price, is_available)
SELECT t.id, l.id, t.base_price * 1.1, true
FROM treatments t
CROSS JOIN locations l
WHERE NOT EXISTS (
    SELECT 1 FROM treatment_location_settings tls 
    WHERE tls.treatment_id = t.id AND tls.location_id = l.id
)
LIMIT 10;

-- Show final table structure and counts
DO $$
DECLARE
    rec RECORD;
BEGIN
    RAISE NOTICE '=== DATABASE SETUP COMPLETE ===';
    
    FOR rec IN 
        SELECT table_name, 
               (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
        FROM information_schema.tables t 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
    LOOP
        RAISE NOTICE 'Table: % (% columns)', rec.table_name, rec.column_count;
    END LOOP;
    
    RAISE NOTICE '=== ROW COUNTS ===';
    RAISE NOTICE 'Equipment: %', (SELECT COUNT(*) FROM equipment);
    RAISE NOTICE 'Treatments: %', (SELECT COUNT(*) FROM treatments);
    RAISE NOTICE 'Client Profiles: %', (SELECT COUNT(*) FROM client_profiles);
    RAISE NOTICE 'Locations: %', (SELECT COUNT(*) FROM locations);
    RAISE NOTICE 'Treatment Location Settings: %', (SELECT COUNT(*) FROM treatment_location_settings);
END $$;
