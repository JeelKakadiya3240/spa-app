-- Comprehensive test of user deactivation tracking system
-- Tests the complete workflow of user creation, assignment, deactivation, and reactivation

DO $$ 
DECLARE
    test_user_id UUID;
    test_auth_id UUID;
    test_location_id UUID;
    admin_user_id UUID;
    assignment_count INTEGER;
    test_email TEXT;
    updated_count INTEGER;
BEGIN
    RAISE NOTICE '🧪 Starting comprehensive deactivation tracking test...';
    
    -- Generate unique test email to avoid conflicts
    test_email := 'test-deactivation-' || extract(epoch from now()) || '@example.com';
    
    -- Get admin user for tracking who performed actions
    SELECT id INTO admin_user_id 
    FROM user_profiles 
    WHERE role = 'admin' AND is_active = true 
    LIMIT 1;
    
    IF admin_user_id IS NULL THEN
        RAISE EXCEPTION 'No active admin user found for testing. Please ensure at least one admin user exists.';
    END IF;
    
    -- Get a test location
    SELECT id INTO test_location_id 
    FROM locations 
    WHERE is_active = true 
    LIMIT 1;
    
    IF test_location_id IS NULL THEN
        RAISE EXCEPTION 'No active location found for testing. Please ensure at least one location exists.';
    END IF;
    
    -- Create auth user first (required by foreign key constraint)
    INSERT INTO auth.users (
        id,
        email,
        email_confirmed_at,
        created_at,
        updated_at,
        aud,
        role
    ) VALUES (
        gen_random_uuid(),
        test_email,
        now(),
        now(),
        now(),
        'authenticated',
        'authenticated'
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
        test_auth_id, -- Use same ID as auth user to satisfy foreign key
        test_email,
        'Test Deactivation User',
        'Test',
        'User',
        'office', -- Using valid role from the system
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
    
    -- Test deactivation process
    RAISE NOTICE '🔄 Testing user deactivation process...';
    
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
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE '✅ Ended % location assignments', updated_count;
    
    -- Verify deactivation tracking
    IF NOT EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = test_user_id 
        AND is_active = false 
        AND deactivated_at IS NOT NULL 
        AND deactivated_by IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'User deactivation tracking failed - missing timestamps or tracking data';
    END IF;
    
    RAISE NOTICE '✅ Verified user deactivation tracking';
    
    -- Verify assignment ending tracking
    IF NOT EXISTS (
        SELECT 1 FROM user_location_assignments 
        WHERE user_id = test_user_id 
        AND is_active = false 
        AND assigned_until IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Assignment ending tracking failed - missing assigned_until timestamp';
    END IF;
    
    RAISE NOTICE '✅ Verified assignment ending tracking';
    
    -- Test reactivation process
    RAISE NOTICE '🔄 Testing user reactivation process...';
    
    UPDATE user_profiles 
    SET 
        is_active = true,
        reactivated_at = now(),
        reactivated_by = admin_user_id,
        updated_at = now()
    WHERE id = test_user_id;
    
    RAISE NOTICE '✅ Reactivated user';
    
    -- Verify reactivation tracking
    IF NOT EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = test_user_id 
        AND is_active = true 
        AND reactivated_at IS NOT NULL 
        AND reactivated_by IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'User reactivation tracking failed - missing reactivation timestamps';
    END IF;
    
    RAISE NOTICE '✅ Verified user reactivation tracking';
    
    -- Test assignment history preservation
    SELECT COUNT(*) INTO assignment_count
    FROM user_location_assignments
    WHERE user_id = test_user_id;
    
    IF assignment_count < 1 THEN
        RAISE EXCEPTION 'Assignment history not preserved';
    END IF;
    
    RAISE NOTICE '✅ Verified assignment history preservation (% total assignments)', assignment_count;
    
    -- Clean up test data
    RAISE NOTICE '🧹 Cleaning up test data...';
    
    DELETE FROM user_location_assignments WHERE user_id = test_user_id;
    DELETE FROM user_profiles WHERE id = test_user_id;
    DELETE FROM auth.users WHERE id = test_auth_id;
    
    RAISE NOTICE '✅ Cleaned up test data';
    RAISE NOTICE '🎉 All deactivation tracking tests passed successfully!';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Test Summary:';
    RAISE NOTICE '   ✓ User creation and profile management';
    RAISE NOTICE '   ✓ Location assignment tracking';
    RAISE NOTICE '   ✓ User deactivation with full audit trail';
    RAISE NOTICE '   ✓ Assignment ending with timestamps';
    RAISE NOTICE '   ✓ User reactivation tracking';
    RAISE NOTICE '   ✓ Historical data preservation';
    RAISE NOTICE '   ✓ Data cleanup and integrity';
    
EXCEPTION
    WHEN OTHERS THEN
        -- Clean up on error
        RAISE NOTICE '❌ Test failed with error: %', SQLERRM;
        RAISE NOTICE '🧹 Attempting cleanup...';
        
        BEGIN
            DELETE FROM user_location_assignments WHERE user_id = test_user_id;
            DELETE FROM user_profiles WHERE id = test_user_id;
            DELETE FROM auth.users WHERE id = test_auth_id;
            RAISE NOTICE '✅ Cleanup completed';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE '⚠️ Cleanup failed: %', SQLERRM;
        END;
        
        RAISE;
END $$;

-- Show current system status after test
SELECT 
    'Post-Test System Status' as report_type,
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE is_active = true) as active_users,
    COUNT(*) FILTER (WHERE is_active = false) as deactivated_users,
    COUNT(*) FILTER (WHERE deactivated_at IS NOT NULL) as users_with_deactivation_date,
    COUNT(*) FILTER (WHERE deactivated_by IS NOT NULL) as users_with_deactivation_tracking,
    COUNT(*) FILTER (WHERE reactivated_at IS NOT NULL) as users_with_reactivation_history
FROM user_profiles;
