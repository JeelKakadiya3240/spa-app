-- Check if we can see more details about existing auth users
SELECT 
    'Existing Auth Users' as check_type,
    id,
    email,
    email_confirmed_at,
    created_at,
    updated_at,
    last_sign_in_at,
    raw_user_meta_data
FROM auth.users 
ORDER BY created_at DESC;

-- Check if there are any auth restrictions in the database
SELECT 
    'Auth Config' as check_type,
    'Check these settings in Supabase Dashboard' as details,
    '1. Authentication > Settings > User Signups' as setting_1,
    '2. Authentication > Settings > Email Templates' as setting_2,
    '3. Authentication > Settings > Auth Providers' as setting_3;

-- Check current user profiles vs auth users
SELECT 
    'User Profile Sync' as check_type,
    'auth_users' as source,
    COUNT(*) as count
FROM auth.users
UNION ALL
SELECT 
    'User Profile Sync' as check_type,
    'user_profiles' as source,
    COUNT(*) as count
FROM user_profiles;

-- Check for any failed user creation attempts in logs (if accessible)
SELECT 
    'Recent Activity' as check_type,
    'Check Supabase Dashboard Logs' as details,
    'Look for auth.admin.createUser errors' as suggestion;

-- Check if we can access auth schema tables
SELECT 
    'Auth Schema Access' as check_type,
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE schemaname = 'auth'
ORDER BY tablename;

-- Check current database role and permissions
SELECT 
    'Current Role' as check_type,
    current_user as role_name,
    session_user as session_user;

-- Check if service role has proper permissions
SELECT 
    'Service Role Check' as check_type,
    'Verify SUPABASE_SERVICE_ROLE_KEY is set correctly' as details,
    'Should have admin privileges for auth.admin.createUser' as requirement;
