-- Clean up conflicting triggers on user_profiles table

-- Show current triggers
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'user_profiles'
ORDER BY trigger_name;

-- Drop problematic triggers that might be causing conflicts
DROP TRIGGER IF EXISTS trigger_cleanup_location_assignments ON user_profiles;
DROP TRIGGER IF EXISTS trigger_handle_user_role_change ON user_profiles;
DROP TRIGGER IF EXISTS trigger_log_user_login ON user_profiles;

-- Keep only the essential triggers
-- The update_user_profiles_updated_at trigger should remain for timestamp updates

-- Verify remaining triggers
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'user_profiles'
ORDER BY trigger_name;

-- Test that updates work properly
DO $$
DECLARE
    test_user_id uuid;
    old_updated_at timestamp;
    new_updated_at timestamp;
BEGIN
    -- Get a test user ID
    SELECT id, updated_at INTO test_user_id, old_updated_at 
    FROM user_profiles 
    WHERE is_active = true 
    LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Wait a moment to ensure timestamp difference
        PERFORM pg_sleep(1);
        
        -- Test update
        UPDATE user_profiles 
        SET first_name = COALESCE(first_name, 'Test')
        WHERE id = test_user_id;
        
        -- Check if updated_at changed
        SELECT updated_at INTO new_updated_at 
        FROM user_profiles 
        WHERE id = test_user_id;
        
        IF new_updated_at > old_updated_at THEN
            RAISE NOTICE 'SUCCESS: Trigger working correctly. Updated timestamp from % to %', old_updated_at, new_updated_at;
        ELSE
            RAISE NOTICE 'WARNING: Timestamp not updated. Old: %, New: %', old_updated_at, new_updated_at;
        END IF;
    ELSE
        RAISE NOTICE 'No active users found to test';
    END IF;
END $$;
