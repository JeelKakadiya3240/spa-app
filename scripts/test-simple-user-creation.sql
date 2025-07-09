-- Simple test to check database connection and permissions
-- This will help identify what user we're connected as and what permissions we have

-- Check current database connection info
SELECT 
    'Permission Check' as permission_type,
    current_user as current_database_user,
    session_user as session_user,
    CASE 
        WHEN current_user = 'postgres' THEN 'Check if this is the service role'
        WHEN current_user LIKE 'service_role%' THEN 'Good - using service role'
        WHEN current_user LIKE 'supabase_%' THEN 'Good - using Supabase service user'
        ELSE 'Unknown connection type'
    END as note;

-- Check if we can access auth schema
SELECT 
    'Auth Access Check' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'auth' AND table_name = 'users'
        ) THEN 'Can access auth.users'
        ELSE 'Cannot access auth.users'
    END as auth_access_status;

-- Check current auth users count
SELECT 
    'Auth Users Count' as check_type,
    COUNT(*) as total_auth_users
FROM auth.users;

-- Check user_profiles count
SELECT 
    'User Profiles Count' as check_type,
    COUNT(*) as total_user_profiles
FROM user_profiles;

-- Check if we can see the role constraint issue
SELECT 
    'Role Constraint Check' as check_type,
    pg_get_constraintdef(c.oid) as current_role_constraint
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' 
  AND t.relname = 'user_profiles' 
  AND c.conname LIKE '%role%';

-- Test if we can insert a simple user profile (this will likely fail due to FK constraint)
BEGIN;

-- Try to insert a test user profile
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
    'test-simple@example.com',
    'Test',
    'User',
    'Test User',
    'staff',
    true,
    false,
    NOW(),
    NOW()
);

-- If we get here, the insert worked
SELECT 'Test Insert' as test_type, 'SUCCESS - Could insert user profile' as result;

-- Clean up
DELETE FROM user_profiles WHERE email = 'test-simple@example.com';

ROLLBACK;

-- Final assessment
SELECT 
    'Assessment' as assessment_type,
    'If you see FK constraint error above, auth user creation is the issue' as diagnosis,
    'If you see role constraint error, run fix-role-constraint.sql first' as solution;
