-- Fix the user_location_assignments table structure
-- Add missing created_at column and ensure all required columns exist

-- First, let's check the current structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
ORDER BY ordinal_position;

-- Add the missing created_at column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'created_at'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW();
        
        -- Update existing records to have a created_at value
        UPDATE user_location_assignments 
        SET created_at = COALESCE(assigned_at, updated_at, NOW())
        WHERE created_at IS NULL;
        
        RAISE NOTICE 'Added created_at column to user_location_assignments table';
    ELSE
        RAISE NOTICE 'created_at column already exists in user_location_assignments table';
    END IF;
END $$;

-- Ensure all columns have proper defaults and constraints
ALTER TABLE user_location_assignments 
ALTER COLUMN id SET DEFAULT gen_random_uuid(),
ALTER COLUMN is_active SET DEFAULT true,
ALTER COLUMN assigned_at SET DEFAULT NOW(),
ALTER COLUMN updated_at SET DEFAULT NOW(),
ALTER COLUMN created_at SET DEFAULT NOW();

-- Add or update the trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_user_location_assignments_updated_at ON user_location_assignments;
CREATE TRIGGER update_user_location_assignments_updated_at
    BEFORE UPDATE ON user_location_assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Verify the final structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
ORDER BY ordinal_position;

-- Test insert to make sure everything works
DO $$
DECLARE
    test_user_id UUID;
    test_location_id UUID;
    test_assignment_id UUID;
BEGIN
    -- Get a test user and location
    SELECT id INTO test_user_id FROM user_profiles WHERE is_active = true LIMIT 1;
    SELECT id INTO test_location_id FROM locations WHERE is_active = true LIMIT 1;
    
    IF test_user_id IS NOT NULL AND test_location_id IS NOT NULL THEN
        -- Try to insert a test assignment
        INSERT INTO user_location_assignments (
            user_id,
            location_id,
            is_active
        ) VALUES (
            test_user_id,
            test_location_id,
            true
        ) RETURNING id INTO test_assignment_id;
        
        RAISE NOTICE 'Test assignment created successfully: %', test_assignment_id;
        
        -- Clean up the test assignment
        DELETE FROM user_location_assignments WHERE id = test_assignment_id;
        RAISE NOTICE 'Test assignment cleaned up';
    ELSE
        RAISE NOTICE 'No test user or location available for testing';
    END IF;
END $$;
