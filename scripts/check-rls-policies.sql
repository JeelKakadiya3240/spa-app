-- Comprehensive RLS Policy Check Script
-- Run this in your database console to diagnose RLS issues

-- 1. Check which tables have RLS enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled,
    CASE 
        WHEN rowsecurity THEN '✅ Enabled'
        ELSE '❌ Disabled'
    END as status
FROM pg_tables 
WHERE schemaname = 'public'
    AND tablename IN ('user_profiles', 'locations', 'clients', 'client_profiles', 'treatments', 'appointments')
ORDER BY tablename;

-- 2. List all RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 3. Check for problematic recursive policies
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd,
    qual,
    with_check,
    CASE 
        WHEN qual ILIKE '%user_profiles%' OR with_check ILIKE '%user_profiles%' 
        THEN '⚠️ Potential recursion detected'
        ELSE '✅ No recursion'
    END as recursion_check
FROM pg_policies 
WHERE schemaname = 'public'
    AND tablename = 'user_profiles';

-- 4. Check if helper functions exist
SELECT 
    routine_name,
    routine_type,
    security_type,
    CASE 
        WHEN routine_name IS NOT NULL THEN '✅ Exists'
        ELSE '❌ Missing'
    END as status
FROM information_schema.routines 
WHERE routine_schema = 'public' 
    AND routine_name IN ('is_admin_user', 'is_staff_user', 'current_user_context')
ORDER BY routine_name;

-- 5. Test basic auth function
SELECT 
    auth.uid() as current_user_id,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN '✅ Auth working'
        ELSE '❌ No auth context'
    END as auth_status;

-- 6. Check user_profiles table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
    AND table_name = 'user_profiles'
    AND column_name IN ('id', 'role', 'is_active', 'email')
ORDER BY ordinal_position;

-- 7. Sample user_profiles data (first 3 rows)
SELECT 
    id,
    email,
    role,
    is_active,
    created_at
FROM public.user_profiles 
ORDER BY created_at DESC 
LIMIT 3;

-- 8. Check for any RLS policy conflicts
WITH policy_conflicts AS (
    SELECT 
        tablename,
        COUNT(*) as policy_count,
        COUNT(CASE WHEN cmd = 'SELECT' THEN 1 END) as select_policies,
        COUNT(CASE WHEN cmd = 'ALL' THEN 1 END) as all_policies
    FROM pg_policies 
    WHERE schemaname = 'public'
    GROUP BY tablename
)
SELECT 
    tablename,
    policy_count,
    select_policies,
    all_policies,
    CASE 
        WHEN select_policies = 0 AND all_policies = 0 THEN '❌ No SELECT access'
        WHEN select_policies > 3 THEN '⚠️ Too many SELECT policies'
        ELSE '✅ Policies look OK'
    END as assessment
FROM policy_conflicts
ORDER BY tablename;

-- 9. Final recommendations
SELECT 
    'RLS Diagnosis Complete' as status,
    'Check the results above for issues' as next_steps,
    'Focus on user_profiles table policies first' as priority;
