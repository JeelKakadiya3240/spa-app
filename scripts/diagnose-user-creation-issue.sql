-- Comprehensive diagnosis of user creation issues
-- This will help identify why auth user creation is failing

-- Step 1: Check auth.users table structure and permissions
SELECT 
    'Auth Users Table Check' as check_type,
    schemaname,
    tablename,
    tableowner,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE schemaname = 'auth' AND tablename = 'users';

-- Step 2: Check if we can read from auth.users
SELECT 
    'Auth Users Access Test' as test_type,
    COUNT(*) as total_auth_users,
    COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users,
    COUNT(CASE WHEN created_at > NOW() - INTERVAL '24 hours' THEN 1 END) as recent_users
FROM auth.users;

-- Step 3: Check user_profiles foreign key constraint
SELECT 
    'User Profiles FK Constraint' as constraint_info,
    constraint_name,
    pg_get_constraintdef(c.oid) as constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' 
  AND t.relname = 'user_profiles' 
  AND constraint_name LIKE '%id_fkey%';

-- Step 4: Check current user_profiles vs auth.users alignment
SELECT 
    'User Alignment Check' as alignment_type,
    'user_profiles' as table_name,
    COUNT(*) as record_count
FROM user_profiles
UNION ALL
SELECT 
    'User Alignment Check' as alignment_type,
    'auth.users' as table_name,
    COUNT(*) as record_count
FROM auth.users;

-- Step 5: Find orphaned user_profiles (profiles without auth users)
SELECT 
    'Orphaned Profiles Check' as check_type,
    up.id,
    up.email,
    up.created_at,
    'Profile exists but no auth user' as issue
FROM user_profiles up
LEFT JOIN auth.users au ON up.id = au.id
WHERE au.id IS NULL
LIMIT 5;

-- Step 6: Find auth users without profiles
SELECT 
    'Auth Users Without Profiles' as check_type,
    au.id,
    au.email,
    au.created_at,
    'Auth user exists but no profile' as issue
FROM auth.users au
LEFT JOIN user_profiles up ON au.id = up.id
WHERE up.id IS NULL
LIMIT 5;

-- Step 7: Check role constraint issue
SELECT 
    'Role Constraint Check' as constraint_type,
    constraint_name,
    pg_get_constraintdef(c.oid) as current_constraint
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' 
  AND t.relname = 'user_profiles' 
  AND constraint_name LIKE '%role%';

-- Step 8: Test what roles are currently allowed
SELECT 
    'Role Values Test' as test_type,
    role,
    COUNT(*) as user_count
FROM user_profiles
GROUP BY role
ORDER BY role;

-- Step 9: Check recent failed attempts (if any error logs exist)
SELECT 
    'Recent User Creation Analysis' as analysis_type,
    DATE_TRUNC('hour', created_at) as creation_hour,
    COUNT(*) as users_created
FROM user_profiles
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY DATE_TRUNC('hour', created_at)
ORDER BY creation_hour DESC;

-- Step 10: Summary of issues found
SELECT 
    'Issue Summary' as summary_type,
    'Check the results above for:' as instruction,
    '1. Role constraint allows staff/user roles' as check_1,
    '2. Auth users table is accessible' as check_2,
    '3. No orphaned profiles exist' as check_3,
    '4. Foreign key constraint is properly set' as check_4;
