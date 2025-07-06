-- Create sample locations for testing
-- This script will insert test location data

-- First, let's check if the locations table exists and see its structure
DO $$
BEGIN
    -- Check if locations table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'locations') THEN
        RAISE NOTICE 'locations table exists';
    ELSE
        RAISE NOTICE 'locations table does not exist - creating it';
        
        -- Create locations table if it doesn't exist
        CREATE TABLE locations (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            slug VARCHAR(255) UNIQUE NOT NULL,
            address TEXT NOT NULL,
            city VARCHAR(100) NOT NULL,
            state VARCHAR(50) NOT NULL,
            zip_code VARCHAR(20) NOT NULL,
            phone VARCHAR(20),
            email VARCHAR(255),
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        -- Create index on slug for faster lookups
        CREATE INDEX idx_locations_slug ON locations(slug);
        CREATE INDEX idx_locations_active ON locations(is_active);
    END IF;
END $$;

-- Clear existing sample data (optional - comment out if you want to keep existing data)
DELETE FROM locations WHERE name LIKE '%Sample%' OR name LIKE '%Test%';

-- Insert sample locations
INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, is_active) VALUES
('JSO Spa Downtown Phoenix', 'jso-spa-downtown-phoenix', '123 Central Ave', 'Phoenix', 'AZ', '85004', '(602) 555-0101', 'downtown@jsospa.com', true),
('JSO Spa Scottsdale', 'jso-spa-scottsdale', '456 Fashion Square Dr', 'Scottsdale', 'AZ', '85251', '(480) 555-0102', 'scottsdale@jsospa.com', true),
('JSO Spa Tempe', 'jso-spa-tempe', '789 Mill Ave', 'Tempe', 'AZ', '85281', '(480) 555-0103', 'tempe@jsospa.com', true),
('JSO Spa Chandler', 'jso-spa-chandler', '321 Chandler Blvd', 'Chandler', 'AZ', '85225', '(480) 555-0104', 'chandler@jsospa.com', true),
('JSO Spa Glendale', 'jso-spa-glendale', '654 Westgate Dr', 'Glendale', 'AZ', '85305', '(623) 555-0105', 'glendale@jsospa.com', true);

-- Verify the data was inserted
DO $$
DECLARE
    location_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations;
    RAISE NOTICE 'Total locations in database: %', location_count;
    
    -- Show sample of inserted data
    FOR location_record IN 
        SELECT name, city, state, is_active 
        FROM locations 
        ORDER BY name 
        LIMIT 5
    LOOP
        RAISE NOTICE 'Location: % - %, % (Active: %)', 
            location_record.name, 
            location_record.city, 
            location_record.state, 
            location_record.is_active;
    END LOOP;
END $$;

-- Grant necessary permissions (adjust as needed for your setup)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON locations TO anon;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON locations TO authenticated;

RAISE NOTICE 'Sample locations created successfully!';
