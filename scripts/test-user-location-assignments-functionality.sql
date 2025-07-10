-- Test script to verify user location assignment functionality
-- This will create test data and verify the system works correctly

-- Step 1: Show current state
SELECT 
    'Current user_location_assignments count' as test_step,
    COUNT(*) as total_assignments,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_assignments
FROM user_location_assignments;

-- Step 2: Show sample of existing assignments
SELECT 
    'Sample existing assignments' as test_step,
    ula.id,
    up.email as user_email,
    l.name as location_name,
    ula.is_active,
    ula.assigned_at
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY ula.assigned_at DESC
LIMIT 5;

-- Step 3: Test creating a new assignment (if we have users and locations)
DO $$
DECLARE
    test_user_id UUID;
    test_location_id UUID;
    assignment_count INTEGER;
BEGIN
    -- Get a test user (first active user)
    SELECT id INTO test_user_id 
    FROM user_profiles 
    WHERE is_active = true 
    LIMIT 1;
    
    -- Get a test location (first active location)
    SELECT id INTO test_location_id 
    FROM locations 
    WHERE is_active = true 
    LIMIT 1;
    
    IF test_user_id IS NOT NULL AND test_location_id IS NOT NULL THEN
        -- Check if assignment already exists
        SELECT COUNT(*) INTO assignment_count
        FROM user_location_assignments
        WHERE user_id = test_user_id AND location_id = test_location_id;
        
        IF assignment_count = 0 THEN
            -- Create test assignment
            INSERT INTO user_location_assignments (
                user_id,
                location_id,
                is_active,
                assigned_at
            ) VALUES (
                test_user_id,
                test_location_id,
                true,
                now()
            );
            
            RAISE NOTICE 'Created test assignment for user % at location %', test_user_id, test_location_id;
        ELSE
            RAISE NOTICE 'Assignment already exists for user % at location %', test_user_id, test_location_id;
        END IF;
    ELSE
        RAISE NOTICE 'No test user or location found';
    END IF;
END $$;

-- Step 4: Verify the assignment was created
SELECT 
    'Verification of test assignment' as test_step,
    ula.id,
    up.email as user_email,
    l.name as location_name,
    ula.is_active,
    ula.assigned_at
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
WHERE ula.assigned_at > now() - interval '1 minute'
ORDER BY ula.assigned_at DESC;

-- Step 5: Test the unique constraint
SELECT 
    'Testing unique constraint' as test_step,
    'Attempting to create duplicate assignment' as action;

-- This should fail due to unique constraint
DO $$
DECLARE
    test_user_id UUID;
    test_location_id UUID;
BEGIN
    -- Get the same test user and location
    SELECT id INTO test_user_id 
    FROM user_profiles 
    WHERE is_active = true 
    LIMIT 1;
    
    SELECT id INTO test_location_id 
    FROM locations 
    WHERE is_active = true 
    LIMIT 1;
    
    IF test_user_id IS NOT NULL AND test_location_id IS NOT NULL THEN
        BEGIN
            INSERT INTO user_location_assignments (
                user_id,
                location_id,
                is_active,
                assigned_at
            ) VALUES (
                test_user_id,
                test_location_id,
                true,
                now()
            );
            RAISE NOTICE 'ERROR: Duplicate assignment was created (this should not happen)';
        EXCEPTION
            WHEN unique_violation THEN
                RAISE NOTICE 'SUCCESS: Unique constraint prevented duplicate assignment';
        END;
    END IF;
END $$;

-- Step 6: Test deactivating an assignment
DO $$
DECLARE
    test_assignment_id UUID;
BEGIN
    -- Get an active assignment to deactivate
    SELECT id INTO test_assignment_id
    FROM user_location_assignments
    WHERE is_active = true
    LIMIT 1;
    
    IF test_assignment_id IS NOT NULL THEN
        UPDATE user_location_assignments
        SET is_active = false,
            assigned_until = now()
        WHERE id = test_assignment_id;
        
        RAISE NOTICE 'Deactivated assignment %', test_assignment_id;
    ELSE
        RAISE NOTICE 'No active assignment found to deactivate';
    END IF;
END $$;

-- Step 7: Test reactivating an assignment
DO $$
DECLARE
    test_assignment_id UUID;
BEGIN
    -- Get an inactive assignment to reactivate
    SELECT id INTO test_assignment_id
    FROM user_location_assignments
    WHERE is_active = false
    AND assigned_until IS NOT NULL
    LIMIT 1;
    
    IF test_assignment_id IS NOT NULL THEN
        UPDATE user_location_assignments
        SET is_active = true,
            assigned_until = NULL
        WHERE id = test_assignment_id;
        
        RAISE NOTICE 'Reactivated assignment %', test_assignment_id;
    ELSE
        RAISE NOTICE 'No inactive assignment found to reactivate';
    END IF;
END $$;

-- Step 8: Show final state
SELECT 
    'Final assignment count' as test_step,
    COUNT(*) as total_assignments,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_assignments,
    COUNT(DISTINCT user_id) as users_with_assignments,
    COUNT(DISTINCT location_id) as locations_with_assignments
FROM user_location_assignments;

-- Step 9: Show assignments by user
SELECT 
    'Assignments by user' as test_step,
    up.email as user_email,
    up.full_name as user_name,
    COUNT(*) as total_assignments,
    COUNT(CASE WHEN ula.is_active = true THEN 1 END) as active_assignments,
    string_agg(
        CASE WHEN ula.is_active = true THEN l.name END, 
        ', ' ORDER BY l.name
    ) as active_locations
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
LEFT JOIN locations l ON ula.location_id = l.id
WHERE up.is_active = true
GROUP BY up.id, up.email, up.full_name
HAVING COUNT(ula.id) > 0
ORDER BY up.email;

-- Step 10: Show assignments by location
SELECT 
    'Assignments by location' as test_step,
    l.name as location_name,
    l.slug as location_slug,
    COUNT(*) as total_assignments,
    COUNT(CASE WHEN ula.is_active = true THEN 1 END) as active_assignments,
    string_agg(
        CASE WHEN ula.is_active = true THEN up.email END, 
        ', ' ORDER BY up.email
    ) as active_users
FROM locations l
LEFT JOIN user_location_assignments ula ON l.id = ula.location_id
LEFT JOIN user_profiles up ON ula.user_id = up.id
WHERE l.is_active = true
GROUP BY l.id, l.name, l.slug
HAVING COUNT(ula.id) > 0
ORDER BY l.name;
