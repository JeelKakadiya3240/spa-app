-- Comprehensive auth diagnostics
-- Check existing auth users with details
SELECT 
    'Auth Users Detail' as check_type,
    COUNT(*) as total_users,
    COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users,
    COUNT(CASE WHEN email_confirmed_at IS NULL THEN 1 END) as unconfirmed_users,
    MIN(created_at) as first_user_created,
    MAX(created_at) as last_user_created
FROM auth.users;

-- Check user profiles sync
SELECT 
    'Profile Sync Status' as check_type,
    'auth.users' as table_name,
    COUNT(*) as count
FROM auth.users
UNION ALL
SELECT 
    'Profile Sync Status' as check_type,
    'user_profiles' as table_name,
    COUNT(*) as count
FROM user_profiles;

-- Check for orphaned records
SELECT 
    'Orphaned Records' as check_type,
    'auth_users_without_profiles' as issue,
    COUNT(*) as count
FROM auth.users au
LEFT JOIN user_profiles up ON au.id = up.id
WHERE up.id IS NULL
UNION ALL
SELECT 
    'Orphaned Records' as check_type,
    'profiles_without_auth_users' as issue,
    COUNT(*) as count
FROM user_profiles up
LEFT JOIN auth.users au ON up.id = au.id
WHERE au.id IS NULL;

-- Check recent auth activity (if accessible)
SELECT 
    'Recent Auth Users' as check_type,
    email,
    created_at,
    email_confirmed_at,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN 'Confirmed'
        ELSE 'Unconfirmed'
    END as status
FROM auth.users
ORDER BY created_at DESC
LIMIT 5;

-- Check database permissions
SELECT 
    'Database Info' as check_type,
    current_database() as database_name,
    current_user as current_role,
    session_user as session_role;

-- Check if we can see auth configuration (may not be accessible)
SELECT 
    'Auth Config Check' as check_type,
    'Manual Check Required' as status,
    'Go to Supabase Dashboard > Authentication > Settings' as action_required;
