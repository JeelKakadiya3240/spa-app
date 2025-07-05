-- Check and fix locations table structure
-- This script ensures all required columns exist with proper data types

DO $$
BEGIN
    -- Check if locations table exists
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'locations') THEN
        RAISE NOTICE 'Creating locations table...';
        
        CREATE TABLE locations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(100) NOT NULL,
            address TEXT,
            city VARCHAR(100),
            state VARCHAR(2),
            zip_code VARCHAR(10),
            phone VARCHAR(20),
            email VARCHAR(255),
            timezone VARCHAR(50) DEFAULT 'America/New_York',
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        
        -- Add constraints
        ALTER TABLE locations ADD CONSTRAINT locations_name_not_empty CHECK (length(trim(name)) > 0);
        ALTER TABLE locations ADD CONSTRAINT locations_state_format CHECK (state IS NULL OR length(state) = 2);
        ALTER TABLE locations ADD CONSTRAINT locations_email_format CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
        
        -- Create indexes
        CREATE INDEX idx_locations_name ON locations(name);
        CREATE INDEX idx_locations_active ON locations(is_active);
        CREATE INDEX idx_locations_city_state ON locations(city, state);
        
        RAISE NOTICE 'Locations table created successfully';
    ELSE
        RAISE NOTICE 'Locations table already exists, checking columns...';
    END IF;

    -- Check and add missing columns
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'timezone') THEN
        RAISE NOTICE 'Adding timezone column...';
        ALTER TABLE locations ADD COLUMN timezone VARCHAR(50) DEFAULT 'America/New_York';
    END IF;

    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'updated_at') THEN
        RAISE NOTICE 'Adding updated_at column...';
        ALTER TABLE locations ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    -- Check if user_location_assignments table exists
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'user_location_assignments') THEN
        RAISE NOTICE 'Creating user_location_assignments table...';
        
        CREATE TABLE user_location_assignments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL,
            location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
            assigned_at TIMESTAMPTZ DEFAULT NOW(),
            assigned_by UUID,
            UNIQUE(user_id, location_id)
        );
        
        -- Create indexes
        CREATE INDEX idx_user_location_assignments_user_id ON user_location_assignments(user_id);
        CREATE INDEX idx_user_location_assignments_location_id ON user_location_assignments(location_id);
        
        RAISE NOTICE 'User location assignments table created successfully';
    ELSE
        RAISE NOTICE 'User location assignments table already exists, checking columns...';
    END IF;

    -- Check and add missing columns to user_location_assignments
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'user_location_assignments' AND column_name = 'assigned_at') THEN
        RAISE NOTICE 'Adding assigned_at column to user_location_assignments...';
        ALTER TABLE user_location_assignments ADD COLUMN assigned_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'user_location_assignments' AND column_name = 'assigned_by') THEN
        RAISE NOTICE 'Adding assigned_by column to user_location_assignments...';
        ALTER TABLE user_location_assignments ADD COLUMN assigned_by UUID;
    END IF;

    -- Update any NULL timezone values
    UPDATE locations SET timezone = 'America/New_York' WHERE timezone IS NULL;
    
    -- Update any NULL updated_at values
    UPDATE locations SET updated_at = created_at WHERE updated_at IS NULL;
    
    -- Update any NULL assigned_at values
    UPDATE user_location_assignments SET assigned_at = NOW() WHERE assigned_at IS NULL;

    RAISE NOTICE 'Table structure check completed successfully';
END $$;

-- Show current table structures
SELECT 'locations table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
ORDER BY ordinal_position;

SELECT 'user_location_assignments table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments' 
ORDER BY ordinal_position;

-- Show sample data
SELECT 'Sample locations data:' as info;
SELECT id, name, city, state, timezone, is_active, created_at, updated_at 
FROM locations 
LIMIT 5;

SELECT 'Sample assignments data:' as info;
SELECT id, user_id, location_id, assigned_at, assigned_by 
FROM user_location_assignments 
LIMIT 5;
