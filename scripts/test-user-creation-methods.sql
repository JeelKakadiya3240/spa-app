-- Test different approaches to user creation
-- This script helps identify what's blocking user creation

-- First, let's see what we can access in the auth schema
SELECT 
    'Auth Schema Tables' as check_type,
    tablename,
    tableowner,
    hasinserts,
    hasselects
FROM pg_tables t
LEFT JOIN information_schema.table_privileges tp ON t.tablename = tp.table_name
WHERE t.schemaname = 'auth'
ORDER BY tablename;

-- Check if we can see any auth configuration
SELECT 
    'Auth Config Tables' as check_type,
    table_name,
    column_name,
    data_type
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
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN 'Email Confirmed'
        WHEN phone_confirmed_at IS NOT NULL THEN 'Phone Confirmed'
        ELSE 'Unconfirmed'
    END as confirmation_status
FROM auth.users
ORDER BY created_at DESC;

-- Check if there are any constraints or triggers that might block user creation
SELECT 
    'Auth Constraints' as check_type,
    conname as constraint_name,
    contype as constraint_type,
    confupdtype,
    confdeltype
FROM pg_constraint
WHERE connamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'auth');

-- Final recommendation
SELECT 
    'Recommendations' as check_type,
    'Check Supabase Dashboard' as step_1,
    'Authentication > Settings > User Signups must be enabled' as step_2,
    'Check for email domain restrictions' as step_3,
    'Verify service role key has admin permissions' as step_4,
    'Try with different email domain (gmail.com)' as step_5;
