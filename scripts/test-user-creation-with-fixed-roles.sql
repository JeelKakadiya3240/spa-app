-- Test user creation with the fixed role constraint
-- This will verify that all role types work correctly

-- Test each role type to make sure they all work
BEGIN;

-- Test 1: Admin role
INSERT INTO user_profiles (
    id,
    email,
    first_name,
    last_name,
    full_name,
    role,
    is_active,
    view_all_locations,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'test-admin@example.com',
    'Test',
    'Admin',
    'Test Admin',
    'admin',
    true,
    true,
    NOW(),
    NOW()
);

-- Test 2: Office role
INSERT INTO user_profiles (
    id,
    email,
    first_name,
    last_name,
    full_name,
    role,
    is_active,
    view_all_locations,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'test-office@example.com',
    'Test',
    'Office',
    'Test Office',
    'office',
    true,
    false,
    NOW(),
    NOW()
);

-- Test 3: Aesthetician role
INSERT INTO user_profiles (
    id,
    email,
    first_name,
    last_name,
    full_name,
    role,
    is_active,
    view_all_locations,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'test-aesthetician@example.com',
    'Test',
    'Aesthetician',
    'Test Aesthetician',
    'aesthetician',
    true,
    false,
    NOW(),
    NOW()
);

-- Test 4: Consultant role
INSERT INTO user_profiles (
    id,
    email,
    first_name,
    last_name,
    full_name,
    role,
    is_active,
    view_all_locations,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'test-consultant@example.com',
    'Test',
    'Consultant',
    'Test Consultant',
    'consultant',
    true,
    false,
    NOW(),
    NOW()
);

-- Test 5: Staff role (this was failing before)
INSERT INTO user_profiles (
    id,
    email,
    first_name,
    last_name,
    full_name,
    role,
    is_active,
    view_all_locations,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'test-staff@example.com',
    'Test',
    'Staff',
    'Test Staff',
    'staff',
    true,
    false,
    NOW(),
    NOW()
);

-- Check if all inserts worked
SELECT 
    'Role Test Results' as test_type,
    role,
    COUNT(*) as successful_inserts
FROM user_profiles 
WHERE email LIKE 'test-%@example.com'
GROUP BY role
ORDER BY role;

-- Clean up test records
DELETE FROM user_profiles WHERE email LIKE 'test-%@example.com';

ROLLBACK;

-- Final status
SELECT 
    'Test Complete' as status,
    'If no errors above, all role types can be inserted' as result,
    'Role constraint has been fixed' as conclusion;
