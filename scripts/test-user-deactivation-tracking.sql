-- Comprehensive test of user deactivation tracking system
-- This script tests the complete workflow of user deactivation

-- Create a test user for deactivation testing
DO $$
DECLARE
    test_user_id UUID;
    test_location_id UUID;
    admin_user_id UUID;
BEGIN
    -- Get an admin user for the deactivation tracking
    SELECT id INTO admin_user_id 
    FROM user_profiles 
    WHERE role = 'admin' AND is_active = true 
    LIMIT 1;
    
    -- Get a location for assignment
    SELECT id INTO test_location_id 
    FROM locations 
    WHERE is_active = true 
    LIMIT 1;
    
    -- Create test user
    test_user_id := gen_random_uuid();
    
    INSERT INTO user_profiles (
        id, email, first_name, last_name, full_name, role, is_active, 
        created_at, updated_at
    ) VALUES (
        test_user_id, 
        'test-deactivation@example.com',
        'Test',
        'Deactivation',
        'Test Deactivation',
        'staff',
        true,
        NOW(),
        NOW()
    );
    
    RAISE NOTICE 'Created test user: %', test_user_id;
    
    -- Assign user to location
    INSERT INTO user_location_assignments (
        user_id, location_id, assigned_by, assigned_at, is_active
    ) VALUES (
        test_user_id, test_location_id, admin_user_id, NOW(), true
    );
    
    RAISE NOTICE 'Assigned test user to location: %', test_location_id;
    
    -- Simulate user deactivation with proper tracking
    UPDATE user_profiles 
    SET 
        is_active = false,
        deactivated_at = NOW(),
        deactivated_by = admin_user_id,
        updated_at = NOW()
    WHERE id = test_user_id;
    
    RAISE NOTICE 'Deactivated test user with tracking';
    
    -- End all location assignments for the deactivated user
    UPDATE user_location_assignments 
    SET 
        is_active = false,
        assigned_until = NOW()
    WHERE user_id = test_user_id AND is_active = true;
    
    RAISE NOTICE 'Ended location assignments for deactivated user';
    
    -- Show the test results
    RAISE NOTICE 'Test completed successfully';
END $$;

-- Verify the test results
SELECT 
    'Test Results' as report_type,
    up.email,
    up.full_name,
    up.is_active,
    up.deactivated_at,
    deactivator.email as deactivated_by_email,
    COUNT(ula.*) as total_assignments,
    COUNT(*) FILTER (WHERE ula.is_active = false) as ended_assignments,
    COUNT(*) FILTER (WHERE ula.assigned_until IS NOT NULL) as assignments_with_end_date
FROM user_profiles up
LEFT JOIN user_profiles deactivator ON up.deactivated_by = deactivator.id
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.email = 'test-deactivation@example.com'
GROUP BY up.id, up.email, up.full_name, up.is_active, up.deactivated_at, deactivator.email;

-- Clean up test data
DELETE FROM user_location_assignments WHERE user_id IN (
    SELECT id FROM user_profiles WHERE email = 'test-deactivation@example.com'
);

DELETE FROM user_profiles WHERE email = 'test-deactivation@example.com';

RAISE NOTICE 'Test data cleaned up';
