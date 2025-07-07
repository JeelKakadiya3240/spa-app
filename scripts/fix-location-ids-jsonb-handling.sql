-- Fix location_ids column handling for JSONB
-- This script ensures the location_ids column properly handles array data

-- First, let's check the current column type
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
AND column_name = 'location_ids';

-- Check current data in the column
SELECT id, email, location_ids, pg_typeof(location_ids) as column_type
FROM user_profiles 
WHERE location_ids IS NOT NULL
LIMIT 5;

-- If the column is not JSONB, let's make sure it is
-- (This should already be JSONB based on the error, but let's verify)
DO $$
BEGIN
    -- Check if column exists and is not JSONB
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'location_ids' 
        AND data_type != 'jsonb'
    ) THEN
        -- Convert to JSONB if it's not already
        ALTER TABLE user_profiles 
        ALTER COLUMN location_ids TYPE jsonb USING location_ids::jsonb;
        
        RAISE NOTICE 'Converted location_ids column to JSONB';
    ELSE
        RAISE NOTICE 'location_ids column is already JSONB or does not exist';
    END IF;
END $$;

-- Test inserting/updating with proper JSONB array format
-- This shows the correct way to handle JSONB arrays
DO $$
DECLARE
    test_user_id uuid;
    test_locations jsonb := '["eef8dc30-5e34-4c12-9c98-771ee37290b7", "26691980-fb26-48c0-b40e-8884eed2e1c6"]'::jsonb;
BEGIN
    -- Find a test user (the one from the error)
    SELECT id INTO test_user_id 
    FROM user_profiles 
    WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7'::uuid;
    
    IF test_user_id IS NOT NULL THEN
        -- Test the update with proper JSONB format
        UPDATE user_profiles 
        SET 
            location_ids = test_locations,
            updated_at = NOW()
        WHERE id = test_user_id;
        
        RAISE NOTICE 'Successfully updated user % with location_ids: %', test_user_id, test_locations;
        
        -- Verify the update
        SELECT location_ids INTO test_locations
        FROM user_profiles 
        WHERE id = test_user_id;
        
        RAISE NOTICE 'Verified location_ids after update: %', test_locations;
    ELSE
        RAISE NOTICE 'Test user not found';
    END IF;
END $$;

-- Show the final state
SELECT id, email, first_name, last_name, location_ids, pg_typeof(location_ids) as type
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7'::uuid;
