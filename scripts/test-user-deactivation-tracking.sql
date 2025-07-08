-- Comprehensive test of user deactivation tracking system
-- This script tests the complete deactivation workflow and audit trail

DO $$
DECLARE
    test_user_id UUID;
    admin_user_id UUID;
    test_location_id UUID;
    assignment_id UUID;
    test_email TEXT := 'deactivation-test@jsospa.com';
    test_results RECORD;
BEGIN
    RAISE NOTICE '=== Starting User Deactivation Tracking Test ===';
    
    -- Get an admin user for testing
    SELECT id INTO admin_user_id
    FROM user_profiles 
    WHERE role = 'admin' 
    AND is_active = true 
    LIMIT 1;
    
    IF admin_user_id IS NULL THEN
        RAISE EXCEPTION 'No active admin user found for testing';
    END IF;
    
    RAISE NOTICE 'Using admin user ID: %', admin_user_id;
    
    -- Get a test location
    SELECT id INTO test_location_id
    FROM locations 
    WHERE is_active = true 
    LIMIT 1;
    
    IF test_location_id IS NULL THEN
        RAISE EXCEPTION 'No active location found for testing';
    END IF;
    
    RAISE NOTICE 'Using test location ID: %', test_location_id;
    
    -- Clean up any existing test user
    DELETE FROM user_location_assignments 
    WHERE user_id IN (SELECT id FROM user_profiles WHERE email = test_email);
    
    DELETE FROM user_profiles WHERE email = test_email;
    
    RAISE NOTICE 'Cleaned up existing test data';
    
    -- Create test user
    INSERT INTO user_profiles (
        id,
        email,
        role,
        first_name,
        last_name,
        full_name,
        is_active,
        view_all_locations,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        test_email,
        'staff',
        'Test',
        'Deactivation',
        'Test Deactivation User',
        true,
        false,
        NOW(),
        NOW()
    ) RETURNING id INTO test_user_id;
    
    RAISE NOTICE 'Created test user with ID: %', test_user_id;
    
    -- Assign user to location
    INSERT INTO user_location_assignments (
        id,
        user_id,
        location_id,
        assigned_by,
        assigned_at,
        is_active
    ) VALUES (
        gen_random_uuid(),
        test_user_id,
        test_location_id,
        admin_user_id,
        NOW(),
        true
    ) RETURNING id INTO assignment_id;
    
    RAISE NOTICE 'Created location assignment with ID: %', assignment_id;
    
    -- Verify initial state
    SELECT 
        up.email,
        up.full_name,
        up.is_active as user_active,
        up.deactivated_at,
        up.deactivated_by,
        COUNT(ula.id) as total_assignments,
        COUNT(ula.id) FILTER (WHERE ula.is_active = true) as active_assignments
    INTO test_results
    FROM user_profiles up
    LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
    WHERE up.id = test_user_id
    GROUP BY up.id, up.email, up.full_name, up.is_active, up.deactivated_at, up.deactivated_by;
    
    RAISE NOTICE 'Initial state - User: %, Active: %, Assignments: %, Active Assignments: %',
        test_results.full_name, test_results.user_active, 
        test_results.total_assignments, test_results.active_assignments;
    
    -- Test deactivation process
    RAISE NOTICE 'Testing deactivation process...';
    
    -- Step 1: Deactivate user profile with tracking
    UPDATE user_profiles 
    SET 
        is_active = false,
        deactivated_at = NOW(),
        deactivated_by = admin_user_id,
        updated_at = NOW()
    WHERE id = test_user_id;
    
    RAISE NOTICE 'Step 1: User profile deactivated';
    
    -- Step 2: End all active location assignments
    UPDATE user_location_assignments 
    SET 
        is_active = false,
        assigned_until = NOW()
    WHERE user_id = test_user_id 
    AND is_active = true;
    
    RAISE NOTICE 'Step 2: Location assignments ended';
    
    -- Verify deactivation results
    SELECT 
        up.email,
        up.full_name,
        up.is_active as user_active,
        up.deactivated_at IS NOT NULL as has_deactivation_date,
        up.deactivated_by IS NOT NULL as has_deactivated_by,
        COUNT(ula.id) as total_assignments,
        COUNT(ula.id) FILTER (WHERE ula.is_active = true) as active_assignments,
        COUNT(ula.id) FILTER (WHERE ula.is_active = false) as ended_assignments,
        COUNT(ula.id) FILTER (WHERE ula.assigned_until IS NOT NULL) as assignments_with_end_date
    INTO test_results
    FROM user_profiles up
    LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
    WHERE up.id = test_user_id
    GROUP BY up.id, up.email, up.full_name, up.is_active, up.deactivated_at, up.deactivated_by;
    
    RAISE NOTICE 'Final state - User: %, Active: %, Has Deactivation Date: %, Has Deactivated By: %',
        test_results.full_name, test_results.user_active, 
        test_results.has_deactivation_date, test_results.has_deactivated_by;
    
    RAISE NOTICE 'Assignments - Total: %, Active: %, Ended: %, With End Date: %',
        test_results.total_assignments, test_results.active_assignments,
        test_results.ended_assignments, test_results.assignments_with_end_date;
    
    -- Verify audit trail completeness
    IF NOT test_results.user_active 
       AND test_results.has_deactivation_date 
       AND test_results.has_deactivated_by
       AND test_results.active_assignments = 0
       AND test_results.ended_assignments > 0
       AND test_results.assignments_with_end_date = test_results.ended_assignments THEN
        
        RAISE NOTICE '✅ DEACTIVATION TRACKING TEST PASSED';
        RAISE NOTICE '   - User properly deactivated with audit trail';
        RAISE NOTICE '   - All location assignments ended with timestamps';
        RAISE NOTICE '   - Complete audit trail maintained';
    ELSE
        RAISE EXCEPTION '❌ DEACTIVATION TRACKING TEST FAILED - Audit trail incomplete';
    END IF;
    
    -- Test reactivation process
    RAISE NOTICE 'Testing reactivation process...';
    
    -- Reactivate user
    UPDATE user_profiles 
    SET 
        is_active = true,
        deactivated_at = NULL,
        deactivated_by = NULL,
        updated_at = NOW()
    WHERE id = test_user_id;
    
    -- Create new location assignment
    INSERT INTO user_location_assignments (
        id,
        user_id,
        location_id,
        assigned_by,
        assigned_at,
        is_active
    ) VALUES (
        gen_random_uuid(),
        test_user_id,
        test_location_id,
        admin_user_id,
        NOW(),
        true
    );
    
    -- Verify reactivation
    SELECT 
        up.is_active as user_active,
        COUNT(ula.id) FILTER (WHERE ula.is_active = true) as active_assignments
    INTO test_results
    FROM user_profiles up
    LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
    WHERE up.id = test_user_id
    GROUP BY up.id, up.is_active;
    
    IF test_results.user_active AND test_results.active_assignments > 0 THEN
        RAISE NOTICE '✅ REACTIVATION TEST PASSED';
    ELSE
        RAISE EXCEPTION '❌ REACTIVATION TEST FAILED';
    END IF;
    
    -- Clean up test data
    DELETE FROM user_location_assignments WHERE user_id = test_user_id;
    DELETE FROM user_profiles WHERE id = test_user_id;
    
    RAISE NOTICE 'Test data cleaned up';
    RAISE NOTICE '=== User Deactivation Tracking Test Completed Successfully ===';
    
EXCEPTION
    WHEN OTHERS THEN
        -- Clean up on error
        DELETE FROM user_location_assignments 
        WHERE user_id IN (SELECT id FROM user_profiles WHERE email = test_email);
        DELETE FROM user_profiles WHERE email = test_email;
        
        RAISE EXCEPTION 'Test failed: %', SQLERRM;
END $$;

-- Show current system state after test
SELECT 
    'System State After Test' as report_type,
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE is_active = true) as active_users,
    COUNT(*) FILTER (WHERE is_active = false) as deactivated_users,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NOT NULL) as properly_tracked_deactivations
FROM user_profiles;

SELECT 
    'Assignment State After Test' as report_type,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE is_active = true) as active_assignments,
    COUNT(*) FILTER (WHERE is_active = false) as ended_assignments,
    COUNT(*) FILTER (WHERE is_active = false AND assigned_until IS NOT NULL) as properly_ended_assignments
FROM user_location_assignments;
