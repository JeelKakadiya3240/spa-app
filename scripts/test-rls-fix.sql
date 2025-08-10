-- Test script to verify RLS is working after fix
-- Run this after applying the RLS fix

-- 1. Verify RLS is enabled
SELECT 
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
    AND tablename = 'user_profiles';

-- 2. Check new policies exist
SELECT 
    policyname,
    cmd,
    roles
FROM pg_policies 
WHERE schemaname = 'public' 
    AND tablename = 'user_profiles'
ORDER BY policyname;

-- 3. Test helper function
SELECT 
    routine_name,
    security_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
    AND routine_name = 'is_admin_role';

-- 4. Verify no recursion in policies
SELECT 
    policyname,
    qual,
    CASE 
        WHEN qual ILIKE '%user_profiles%' THEN '⚠️ Still has recursion'
        ELSE '✅ No recursion'
    END as recursion_check
FROM pg_policies 
WHERE schemaname = 'public' 
    AND tablename = 'user_profiles';

-- 5. Final status
SELECT 
    'RLS Test Complete' as status,
    'If no recursion warnings above, RLS should work' as result;
