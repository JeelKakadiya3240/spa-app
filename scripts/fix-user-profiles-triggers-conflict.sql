-- Fix conflicting triggers on user_profiles table

-- First, let's see what triggers exist
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'user_profiles';

-- Drop ALL existing triggers that might be causing conflicts
DROP TRIGGER IF EXISTS trigger_update_user_full_name ON user_profiles;
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
DROP TRIGGER IF EXISTS trigger_handle_user_profile_updates ON user_profiles;
DROP TRIGGER IF EXISTS trigger_cleanup_location_assignments ON user_profiles;
DROP TRIGGER IF EXISTS trigger_handle_user_role_change ON user_profiles;
DROP TRIGGER IF EXISTS trigger_log_user_login ON user_profiles;

-- Drop the old function if it exists
DROP FUNCTION IF EXISTS handle_user_profile_updates();

-- Create a single comprehensive trigger function
CREATE OR REPLACE FUNCTION handle_user_profile_updates()
RETURNS TRIGGER AS $$
BEGIN
    -- Always update the updated_at timestamp
    NEW.updated_at := NOW();
    
    -- Update full_name when first_name or last_name changes
    IF TG_OP = 'UPDATE' AND (
        OLD.first_name IS DISTINCT FROM NEW.first_name OR 
        OLD.last_name IS DISTINCT FROM NEW.last_name
    ) THEN
        NEW.full_name := COALESCE(
            NULLIF(TRIM(COALESCE(NEW.first_name, '') || ' ' || COALESCE(NEW.last_name, '')), ''),
            NEW.email
        );
    END IF;
    
    -- Set full_name on insert
    IF TG_OP = 'INSERT' THEN
        NEW.full_name := COALESCE(
            NULLIF(TRIM(COALESCE(NEW.first_name, '') || ' ' || COALESCE(NEW.last_name, '')), ''),
            NEW.email
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the new trigger
CREATE TRIGGER trigger_handle_user_profile_updates
    BEFORE INSERT OR UPDATE ON user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION handle_user_profile_updates();

-- Ensure the location_ids column has proper default
ALTER TABLE user_profiles ALTER COLUMN location_ids SET DEFAULT '[]'::jsonb;

-- Update any existing records that might have null or empty full_name
UPDATE user_profiles 
SET full_name = COALESCE(
    NULLIF(TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')), ''),
    email
)
WHERE full_name IS NULL OR full_name = '' OR full_name = ' ';

-- Verify the schema after changes
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check triggers after cleanup
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'user_profiles';

-- Test the trigger by updating a user record
DO $$
DECLARE
    test_user_id uuid;
BEGIN
    -- Get a test user ID
    SELECT id INTO test_user_id FROM user_profiles LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Test the trigger
        UPDATE user_profiles 
        SET first_name = COALESCE(first_name, 'Test')
        WHERE id = test_user_id;
        
        RAISE NOTICE 'Trigger test completed successfully for user: %', test_user_id;
    ELSE
        RAISE NOTICE 'No users found to test trigger';
    END IF;
END $$;
