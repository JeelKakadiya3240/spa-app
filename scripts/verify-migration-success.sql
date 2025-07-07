-- Comprehensive verification script for the user location assignment migration
-- This script verifies that all functions work correctly and data integrity is maintained

DO $$
DECLARE
    test_user_id UUID;
    test_location_id UUID;
    result_record RECORD;
    function_result BOOLEAN;
    assignment_count INTEGER;
    location_count INTEGER;
    user_count INTEGER;
BEGIN
    RAISE NOTICE '=== MIGRATION VERIFICATION STARTED ===';
    
    -- Check table structures
    RAISE NOTICE '1. Checking table structures...';
    
    -- Verify user_profiles table
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        SELECT COUNT(*) INTO user_count FROM user_profiles WHERE is_active = TRUE;
        RAISE NOTICE '✅ user_profiles table exists with % active users', user_count;
    ELSE
        RAISE EXCEPTION '❌ user_profiles table missing';
    END IF;
    
    -- Verify locations table
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations') THEN
        SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = TRUE;
        RAISE NOTICE '✅ locations table exists with % active locations', location_count;
    ELSE
        RAISE EXCEPTION '❌ locations table missing';
    END IF;
    
    -- Verify user_location_assignments table
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_location_assignments') THEN
        SELECT COUNT(*) INTO assignment_count FROM user_location_assignments;
        RAISE NOTICE '✅ user_location_assignments table exists with % assignments', assignment_count;
    ELSE
        RAISE EXCEPTION '❌ user_location_assignments table missing';
    END IF;
    
    -- Check functions exist
    RAISE NOTICE '2. Checking database functions...';
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_user_effective_locations') THEN
        RAISE NOTICE '✅ get_user_effective_locations function exists';
    ELSE
        RAISE EXCEPTION '❌ get_user_effective_locations function missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'assign_user_to_location') THEN
        RAISE NOTICE '✅ assign_user_to_location function exists';
    ELSE
        RAISE EXCEPTION '❌ assign_user_to_location function missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'remove_user_from_location') THEN
        RAISE NOTICE '✅ remove_user_from_location function exists';
    ELSE
        RAISE EXCEPTION '❌ remove_user_from_location function missing';
    END IF;
    
    -- Test functions with real data
    RAISE NOTICE '3. Testing functions with real data...';
    
    -- Get test data
    SELECT id INTO test_user_id FROM user_profiles WHERE is_active = TRUE LIMIT 1;
    SELECT id INTO test_location_id FROM locations WHERE is_active = TRUE LIMIT 1;
    
    IF test_user_id IS NOT NULL AND test_location_id IS NOT NULL THEN
        RAISE NOTICE 'Using test user: % and location: %', test_user_id, test_location_id;
        
        -- Test get_user_effective_locations function
        RAISE NOTICE '3a. Testing get_user_effective_locations...';
        BEGIN
            FOR result_record IN 
                SELECT * FROM get_user_effective_locations(test_user_id) LIMIT 5
            LOOP
                RAISE NOTICE '   Location: % (%, %) - Access: %', 
                    result_record.location_name, 
                    result_record.location_city,
                    result_record.location_state,
                    CASE WHEN result_record.has_all_access THEN 'All Access' ELSE 'Assigned Only' END;
            END LOOP;
            RAISE NOTICE '✅ get_user_effective_locations working correctly';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE EXCEPTION '❌ get_user_effective_locations failed: %', SQLERRM;
        END;
        
        -- Test assign_user_to_location function
        RAISE NOTICE '3b. Testing assign_user_to_location...';
        BEGIN
            SELECT assign_user_to_location(test_user_id, test_location_id, NULL) INTO function_result;
            RAISE NOTICE '   Assignment result: %', function_result;
            RAISE NOTICE '✅ assign_user_to_location working correctly';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE EXCEPTION '❌ assign_user_to_location failed: %', SQLERRM;
        END;
        
        -- Verify assignment was created
        SELECT COUNT(*) INTO assignment_count 
        FROM user_location_assignments 
        WHERE user_id = test_user_id AND location_id = test_location_id;
        
        IF assignment_count > 0 THEN
            RAISE NOTICE '✅ Assignment verified in database';
        ELSE
            RAISE EXCEPTION '❌ Assignment not found in database';
        END IF;
        
        -- Test remove_user_from_location function
        RAISE NOTICE '3c. Testing remove_user_from_location...';
        BEGIN
            SELECT remove_user_from_location(test_user_id, test_location_id) INTO function_result;
            RAISE NOTICE '   Removal result: %', function_result;
            RAISE NOTICE '✅ remove_user_from_location working correctly';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE EXCEPTION '❌ remove_user_from_location failed: %', SQLERRM;
        END;
        
        -- Verify assignment was removed
        SELECT COUNT(*) INTO assignment_count 
        FROM user_location_assignments 
        WHERE user_id = test_user_id AND location_id = test_location_id;
        
        IF assignment_count = 0 THEN
            RAISE NOTICE '✅ Assignment removal verified in database';
        ELSE
            RAISE EXCEPTION '❌ Assignment still exists in database after removal';
        END IF;
        
    ELSE
        RAISE NOTICE '⚠️ No test data available - skipping function tests';
    END IF;
    
    -- Check data integrity
    RAISE NOTICE '4. Checking data integrity...';
    
    -- Check for orphaned assignments
    SELECT COUNT(*) INTO assignment_count
    FROM user_location_assignments ula
    LEFT JOIN user_profiles up ON up.id = ula.user_id
    LEFT JOIN locations l ON l.id = ula.location_id
    WHERE up.id IS NULL OR l.id IS NULL;
    
    IF assignment_count = 0 THEN
        RAISE NOTICE '✅ No orphaned assignments found';
    ELSE
        RAISE NOTICE '⚠️ Found % orphaned assignments', assignment_count;
    END IF;
    
    -- Check for duplicate assignments
    SELECT COUNT(*) INTO assignment_count
    FROM (
        SELECT user_id, location_id, COUNT(*)
        FROM user_location_assignments
        GROUP BY user_id, location_id
        HAVING COUNT(*) > 1
    ) duplicates;
    
    IF assignment_count = 0 THEN
        RAISE NOTICE '✅ No duplicate assignments found';
    ELSE
        RAISE NOTICE '⚠️ Found % duplicate assignments', assignment_count;
    END IF;
    
    -- Final summary
    RAISE NOTICE '5. Migration verification summary:';
    SELECT COUNT(*) INTO user_count FROM user_profiles WHERE is_active = TRUE;
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = TRUE;
    SELECT COUNT(*) INTO assignment_count FROM user_location_assignments;
    
    RAISE NOTICE '   Active Users: %', user_count;
    RAISE NOTICE '   Active Locations: %', location_count;
    RAISE NOTICE '   Total Assignments: %', assignment_count;
    
    RAISE NOTICE '=== MIGRATION VERIFICATION COMPLETED SUCCESSFULLY ===';
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION '=== MIGRATION VERIFICATION FAILED ===
Error: %', SQLERRM;
END;
$$;
