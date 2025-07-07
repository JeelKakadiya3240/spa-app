-- Fix location_ids column handling for JSONB
-- This script ensures the location_ids column properly handles array data

-- Check the current state of the user_profiles table and location_ids column
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
AND column_name = 'location_ids';

-- Check if the location_ids column exists and is JSONB
DO $$
BEGIN
    -- Check if location_ids column exists and is the right type
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'location_ids' 
        AND data_type = 'jsonb'
    ) THEN
        -- If column doesn't exist or is wrong type, fix it
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' 
            AND column_name = 'location_ids'
        ) THEN
            -- Column exists but wrong type, alter it
            ALTER TABLE user_profiles ALTER COLUMN location_ids TYPE jsonb USING location_ids::jsonb;
            RAISE NOTICE 'Converted location_ids column to JSONB type';
        ELSE
            -- Column doesn't exist, add it
            ALTER TABLE user_profiles ADD COLUMN location_ids jsonb DEFAULT '[]'::jsonb;
            RAISE NOTICE 'Added location_ids column as JSONB type';
        END IF;
    ELSE
        RAISE NOTICE 'location_ids column already exists and is JSONB type';
    END IF;
END $$;

-- Verify the current data in the problematic user record
SELECT 
    id,
    email,
    first_name,
    last_name,
    location_ids,
    pg_typeof(location_ids) as type
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- Test update on the specific user to see what happens
UPDATE user_profiles 
SET 
    location_ids = '["eef8dc30-5e34-4c12-9c98-771ee37290b7", "550e8400-e29b-41d4-a716-446655440002"]'::jsonb,
    updated_at = NOW()
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- Verify the update worked
SELECT 
    id,
    email,
    first_name,
    last_name,
    location_ids,
    updated_at
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';
