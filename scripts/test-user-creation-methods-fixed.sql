-- Test different approaches to user creation (FIXED VERSION)
-- This script helps identify what's blocking user creation

-- First, let's see what we can access in the auth schema
SELECT 
    'Auth Schema Tables' as check_type,
    tablename,
    tableowner
FROM pg_tables 
WHERE schemaname = 'auth'
ORDER BY tablename;

-- Check table privileges separately
SELECT 
    'Table Privileges' as check_type,
    table_name,
    privilege_type,
    grantee
FROM information_schema.table_privileges
WHERE table_schema = 'auth'
AND table_name = 'users'
ORDER BY table_name, privilege_type;

-- Check if we can see any auth configuration
SELECT 
    'Auth Config Tables' as check_type,
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'auth'
AND table_name IN ('config', 'audit_log_entries', 'users')
ORDER BY table_name, ordinal_position;

-- Check current auth users with more details
SELECT 
    'Current Auth Users' as check_type,
    id,
    email,
    phone,
    email_confirmed_at,
    phone_confirmed_at,
    created_at,
    updated_at,
    last_sign_in_at,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN 'Email Confirmed'
        WHEN phone_confirmed_at IS NOT NULL THEN 'Phone Confirmed'
        ELSE 'Unconfirmed'
    END as confirmation_status
FROM auth.users
ORDER BY created_at DESC;

-- Check if there are any constraints that might block user creation (FIXED)
SELECT 
    'Auth Constraints' as check_type,
    c.conname as constraint_name,
    c.contype as constraint_type,
    pg_get_constraintdef(c.oid) as constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'auth'
ORDER BY c.conname;

-- Check for any policies on auth.users
SELECT 
    'Auth Policies' as check_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'auth'
ORDER BY tablename, policyname;

-- Check RLS status on auth tables
SELECT 
    'RLS Status' as check_type,
    schemaname,
    tablename,
    rowsecurity as rls_enabled,
    CASE 
        WHEN rowsecurity THEN 'RLS Enabled - May block admin operations'
        ELSE 'RLS Disabled - Should allow admin operations'
    END as impact
FROM pg_tables 
WHERE schemaname = 'auth'
AND tablename IN ('users', 'identities')
ORDER BY tablename;

-- Test basic auth schema access
SELECT 
    'Auth Schema Access Test' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN 'Can read auth.users'
        ELSE 'Cannot read auth.users'
    END as read_access,
    current_user as current_db_user,
    session_user as session_db_user;

-- Check for any auth-related functions we can use
SELECT 
    'Auth Functions' as check_type,
    routine_name,
    routine_type,
    data_type as return_type
FROM information_schema.routines
WHERE routine_schema = 'auth'
AND routine_name LIKE '%user%'
ORDER BY routine_name;

-- Final recommendation
SELECT 
    'Recommendations' as check_type,
    'Check Supabase Dashboard' as step_1,
    'Authentication > Settings > User Signups must be enabled' as step_2,
    'Check for email domain restrictions' as step_3,
    'Verify service role key has admin permissions' as step_4,
    'Try with different email domain (gmail.com)' as step_5;
