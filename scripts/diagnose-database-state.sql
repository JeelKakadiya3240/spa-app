-- Comprehensive database state diagnosis with actual data output
-- Check if user_profiles table exists
SELECT 
    'user_profiles table exists' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'user_profiles'
        ) THEN 'YES' 
        ELSE 'NO' 
    END as result;

-- Check auth.users count
SELECT 
    'auth.users count' as check_type,
    COUNT(*)::text as result
FROM auth.users;

-- Show auth users if any exist
SELECT 
    'AUTH USERS' as section,
    id::text as user_id,
    email,
    created_at::text as created,
    COALESCE(raw_user_meta_data->>'first_name', 'no_first_name') as first_name,
    COALESCE(raw_user_meta_data->>'last_name', 'no_last_name') as last_name
FROM auth.users 
ORDER BY created_at DESC;

-- Check if user_profiles table exists and show structure
SELECT 
    'USER_PROFILES COLUMNS' as section,
    column_name,
    data_type,
    is_nullable,
    COALESCE(column_default, 'NULL') as default_value
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show user profiles if table exists
DO $$
BEGIN
    IF EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_profiles'
    ) THEN
        -- Table exists, show profiles
        RAISE NOTICE 'user_profiles table exists - checking data...';
    ELSE
        RAISE NOTICE 'user_profiles table does NOT exist!';
    END IF;
END $$;

-- Try to show user profiles data (will error if table doesn't exist)
SELECT 
    'USER PROFILES DATA' as section,
    id::text as profile_id,
    email,
    COALESCE(first_name, 'NULL') as first_name,
    COALESCE(last_name, 'NULL') as last_name,
    COALESCE(full_name, 'NULL') as full_name,
    role,
    is_active::text as active,
    COALESCE(location_ids::text, 'NULL') as location_ids,
    created_at::text as created
FROM user_profiles 
ORDER BY created_at DESC;

-- Check locations table
SELECT 
    'locations table exists' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'locations'
        ) THEN 'YES' 
        ELSE 'NO' 
    END as result;

-- Show locations if table exists
SELECT 
    'LOCATIONS DATA' as section,
    id::text as location_id,
    name,
    is_active::text as active,
    created_at::text as created
FROM locations 
WHERE EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'locations'
)
ORDER BY created_at DESC;

-- Final summary
SELECT 
    'SUMMARY' as section,
    'Auth Users: ' || (SELECT COUNT(*) FROM auth.users)::text ||
    ' | User Profiles: ' || COALESCE((
        SELECT COUNT(*) 
        FROM user_profiles 
        WHERE EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'user_profiles'
        )
    ), 0)::text ||
    ' | Locations: ' || COALESCE((
        SELECT COUNT(*) 
        FROM locations 
        WHERE EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'locations'
        )
    ), 0)::text as summary;
