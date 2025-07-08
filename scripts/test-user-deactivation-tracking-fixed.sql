-- Fixed comprehensive test of user deactivation tracking system
-- This script works with the actual database schema and constraints

DO $$ 
DECLARE
    test_user_id UUID;
    test_auth_id UUID;
    test_location_id UUID;
    admin_user_id UUID;
    assignment_count INTEGER;
    test_email TEXT;
BEGIN
    RAISE NOTICE '🧪 Starting comprehensive deactivation tracking test...';
    
    -- Generate unique test email
    test_email := 'test-deactivation-' || extract(epoch from now()) || '@example.com';
    
    -- Get admin user for tracking who performed actions
    SELECT id INTO admin_user_id 
    FROM user_profiles 
    WHERE role = 'admin' AND is_active = true 
    LIMIT 1;
    
    IF admin_user_id IS NULL THEN
        RAISE EXCEPTION 'No active admin user found for testing';
    END IF;
    
    -- Get a test location
    SELECT id INTO test_location_id 
    FROM locations 
    WHERE is_active = true 
    LIMIT 1;
    
    IF test_location_id IS NULL THEN
        RAISE EXCEPTION 'No active location found for testing';
    END IF;
    
    -- First create auth user (required by foreign key constraint)
    INSERT INTO auth.users (
        id,
        email,
        email_confirmed_at,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        test_email,
        now(),
        now(),
        now()
    ) RETURNING id INTO test_auth_id;
    
    RAISE NOTICE '✅ Created auth user: %', test_auth_id;
    
    -- Create user profile with the same ID as auth user
    INSERT INTO user_profiles (
        id,
        email,
        full_name,
        first_name,
        last_name,
        role,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        test_auth_id, -- Use same ID as auth user
        test_email,
        'Test Deactivation User',
        'Test',
        'User',
        'office',
        true,
        now(),
        now()
    ) RETURNING id INTO test_user_id;
    
    RAISE NOTICE '✅ Created test user profile: %', test_user_id;
    
    -- Assign user to location
    INSERT INTO user_location_assignments (
        user_id,
        location_id,
        assigned_by,
        assigned_at,
        is_active,
        updated_at
    ) VALUES (
        test_user_id,
        test_location_id,
        admin_user_id,
        now(),
        true,
        now()
    );
    
    RAISE NOTICE '✅ Assigned user to location';
    
    -- Verify assignment is active
    SELECT COUNT(*) INTO assignment_count
    FROM user_location_assignments
    WHERE user_id = test_user_id AND is_active = true;
    
    IF assignment_count != 1 THEN
        RAISE EXCEPTION 'Expected 1 active assignment, found %', assignment_count;
    END IF;
    
    RAISE NOTICE '✅ Verified active assignment exists';
    
    -- Deactivate the user (simulate the complete process)
    UPDATE user_profiles 
    SET 
        is_active = false,
        deactivated_at = now(),
        deactivated_by = admin_user_id,
        updated_at = now()
    WHERE id = test_user_id;
    
    RAISE NOTICE '✅ Deactivated user profile';
    
    -- End all location assignments
    UPDATE user_location_assignments 
    SET 
        is_active = false,
        assigned_until = now(),
        updated_at = now()
    WHERE user_id = test_user_id AND is_active = true;
    
    RAISE NOTICE '✅ Ended all location assignments';
    
    -- Verify deactivation tracking
    IF NOT EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = test_user_id 
        AND is_active = false 
        AND deactivated_at IS NOT NULL 
        AND deactivated_by IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'User deactivation tracking failed';
    END IF;
    
    RAISE NOTICE '✅ Verified user deactivation tracking';
    
    -- Verify assignment ending tracking
    IF NOT EXISTS (
        SELECT 1 FROM user_location_assignments 
        WHERE user_id = test_user_id 
        AND is_active = false 
        AND assigned_until IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Assignment ending tracking failed';
    END IF;
    
    RAISE NOTICE '✅ Verified assignment ending tracking';
    
    -- Test reactivation
    UPDATE user_profiles 
    SET 
        is_active = true,
        reactivated_at = now(),
        reactivated_by = admin_user_id,
        updated_at = now()
    WHERE id = test_user_id;
    
    RAISE NOTICE '✅ Reactivated user';
    
    -- Verify reactivation tracking (only if columns exist)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'reactivated_at'
    ) THEN
        IF NOT EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = test_user_id 
            AND is_active = true 
            AND reactivated_at IS NOT NULL 
            AND reactivated_by IS NOT NULL
        ) THEN
            RAISE EXCEPTION 'User reactivation tracking failed';
        END IF;
        
        RAISE NOTICE '✅ Verified user reactivation tracking';
    ELSE
        RAISE NOTICE '⚠️ Reactivation tracking columns not available, skipping verification';
    END IF;
    
    -- Clean up test data
    DELETE FROM user_location_assignments WHERE user_id = test_user_id;
    DELETE FROM user_profiles WHERE id = test_user_id;
    DELETE FROM auth.users WHERE id = test_auth_id;
    
    RAISE NOTICE '✅ Cleaned up test data';
    RAISE NOTICE '🎉 All deactivation tracking tests passed successfully!';
    
EXCEPTION
    WHEN OTHERS THEN
        -- Clean up on error
        DELETE FROM user_location_assignments WHERE user_id = test_user_id;
        DELETE FROM user_profiles WHERE id = test_user_id;
        DELETE FROM auth.users WHERE id = test_auth_id;
        RAISE NOTICE '❌ Test failed, cleaned up test data';
        RAISE;
END $$;

-- Show current system status
SELECT 
    'Test Results Summary' as report_type,
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE is_active = true) as active_users,
    COUNT(*) FILTER (WHERE is_active = false) as deactivated_users,
    COUNT(*) FILTER (WHERE deactivated_at IS NOT NULL) as users_with_deactivation_date,
    COUNT(*) FILTER (WHERE deactivated_by IS NOT NULL) as users_with_deactivation_tracking
FROM user_profiles;
