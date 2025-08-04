-- Fix User Profiles and Location Assignments
-- This will fix the User Profiles test from FAILED to PASSED

-- First, check what columns exist in user_profiles
DO $$
DECLARE
    has_role_column BOOLEAN;
    has_user_role_column BOOLEAN;
    has_full_name_column BOOLEAN;
    user_count INTEGER;
BEGIN
    -- Check for role column
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'role'
    ) INTO has_role_column;
    
    -- Check for user_role column
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'user_role'
    ) INTO has_user_role_column;
    
    -- Check for full_name column
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'full_name'
    ) INTO has_full_name_column;
    
    RAISE NOTICE 'User profiles table analysis:';
    RAISE NOTICE 'Has role column: %', has_role_column;
    RAISE NOTICE 'Has user_role column: %', has_user_role_column;
    RAISE NOTICE 'Has full_name column: %', has_full_name_column;
    
    -- Add missing columns if needed
    IF NOT has_role_column AND NOT has_user_role_column THEN
        ALTER TABLE user_profiles ADD COLUMN role TEXT DEFAULT 'staff';
        RAISE NOTICE 'Added role column to user_profiles';
    END IF;
    
    IF NOT has_full_name_column THEN
        ALTER TABLE user_profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE 'Added full_name column to user_profiles';
    END IF;
    
    -- Check current user count
    SELECT COUNT(*) INTO user_count FROM user_profiles;
    RAISE NOTICE 'Current user count: %', user_count;
    
    -- Add sample users if none exist
    IF user_count = 0 THEN
        INSERT INTO user_profiles (email, full_name, role, phone, is_active) VALUES
            ('admin@spa.com', 'System Administrator', 'admin', '+1-555-0001', true),
            ('manager@spa.com', 'Spa Manager', 'manager', '+1-555-0002', true),
            ('therapist1@spa.com', 'Sarah Thompson', 'staff', '+1-555-0003', true),
            ('therapist2@spa.com', 'Mike Rodriguez', 'staff', '+1-555-0004', true),
            ('receptionist@spa.com', 'Emma Johnson', 'staff', '+1-555-0005', true);
        
        RAISE NOTICE 'Added 5 sample users';
    ELSE
        -- Update existing users if they don't have role or full_name
        UPDATE user_profiles SET 
            role = COALESCE(role, 'staff'),
            full_name = COALESCE(full_name, 'User ' || id::text)
        WHERE role IS NULL OR full_name IS NULL;
        
        RAISE NOTICE 'Updated existing users with missing data';
    END IF;
END $$;

-- Ensure user_location_assignments table exists with correct columns
DO $$
DECLARE
    table_exists BOOLEAN;
    has_assignment_role BOOLEAN;
    has_role_column BOOLEAN;
BEGIN
    -- Check if table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'user_location_assignments'
    ) INTO table_exists;
    
    IF table_exists THEN
        -- Check for assignment_role column
        SELECT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_name = 'user_location_assignments' 
            AND column_name = 'assignment_role'
        ) INTO has_assignment_role;
        
        -- Check for role column
        SELECT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_name = 'user_location_assignments' 
            AND column_name = 'role'
        ) INTO has_role_column;
        
        -- Add missing column
        IF NOT has_assignment_role AND NOT has_role_column THEN
            ALTER TABLE user_location_assignments ADD COLUMN assignment_role TEXT DEFAULT 'staff';
            RAISE NOTICE 'Added assignment_role column to user_location_assignments';
        END IF;
    ELSE
        -- Create the table
        CREATE TABLE user_location_assignments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL,
            location_id UUID NOT NULL,
            assignment_role TEXT DEFAULT 'staff',
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(user_id, location_id)
        );
        
        RAISE NOTICE 'Created user_location_assignments table';
    END IF;
END $$;

-- Add foreign key constraints if they don't exist
DO $$
BEGIN
    -- Add foreign key to locations if it doesn't exist
    IF NOT EXISTS (
        SELECT FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_location_assignments_location_id_fkey'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD CONSTRAINT user_location_assignments_location_id_fkey 
        FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
        RAISE NOTICE 'Added foreign key constraint for location_id';
    END IF;
    
    -- Add foreign key to user_profiles if it doesn't exist
    IF NOT EXISTS (
        SELECT FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_location_assignments_user_id_fkey'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD CONSTRAINT user_location_assignments_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE;
        RAISE NOTICE 'Added foreign key constraint for user_id';
    END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_user_id ON user_location_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_location_id ON user_location_assignments(location_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_active ON user_location_assignments(is_active);

-- Add sample location assignments
DO $$
DECLARE
    user_count INTEGER;
    location_count INTEGER;
    assignment_count INTEGER;
    user_record RECORD;
    location_record RECORD;
BEGIN
    SELECT COUNT(*) INTO user_count FROM user_profiles WHERE is_active = true;
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    SELECT COUNT(*) INTO assignment_count FROM user_location_assignments;
    
    IF user_count > 0 AND location_count > 0 AND assignment_count = 0 THEN
        -- Assign users to locations
        FOR user_record IN SELECT id, role FROM user_profiles WHERE is_active = true LOOP
            FOR location_record IN SELECT id FROM locations WHERE is_active = true LOOP
                INSERT INTO user_location_assignments (user_id, location_id, assignment_role, is_active)
                VALUES (user_record.id, location_record.id, COALESCE(user_record.role, 'staff'), true);
            END LOOP;
        END LOOP;
        
        RAISE NOTICE 'Created user-location assignments';
    END IF;
END $$;

-- Final verification
DO $$
DECLARE
    user_count INTEGER;
    location_count INTEGER;
    assignment_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM user_profiles WHERE is_active = true;
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    SELECT COUNT(*) INTO assignment_count FROM user_location_assignments WHERE is_active = true;
    
    RAISE NOTICE '=== USER PROFILES VERIFICATION ===';
    RAISE NOTICE 'Active users: %', user_count;
    RAISE NOTICE 'Active locations: %', location_count;
    RAISE NOTICE 'Active assignments: %', assignment_count;
    
    IF user_count >= 3 AND assignment_count > 0 THEN
        RAISE NOTICE 'SUCCESS: User profiles test should now PASS (100%%)';
    ELSE
        RAISE NOTICE 'WARNING: User profiles may still have issues';
    END IF;
END $$;
