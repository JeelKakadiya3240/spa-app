-- Temporarily disable RLS on client_profiles for testing
-- This is a quick fix to test if RLS was blocking client login
-- You can re-enable RLS later with proper policies

-- Check current RLS status
SELECT 'BEFORE DISABLE' as status,
       schemaname,
       tablename,
       rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename IN ('client_profiles', 'client_sessions');

-- Show current policies before disabling
SELECT 'CURRENT POLICIES' as info,
       policyname,
       cmd,
       roles
FROM pg_policies 
WHERE tablename IN ('client_profiles', 'client_sessions');

-- Disable RLS temporarily
ALTER TABLE client_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE client_sessions DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT 'AFTER DISABLE' as status,
       schemaname,
       tablename,
       rowsecurity as rls_enabled,
       CASE 
         WHEN rowsecurity = false THEN 'RLS DISABLED - Client login should work now'
         ELSE 'RLS STILL ENABLED - Something went wrong'
       END as result
FROM pg_tables 
WHERE tablename IN ('client_profiles', 'client_sessions');

-- Test query to confirm access
SELECT 'ACCESS TEST' as test_type,
       COUNT(*) as total_clients,
       COUNT(*) FILTER (WHERE email = 'sarah.johnson@email.com') as sarah_found,
       CASE 
         WHEN COUNT(*) > 0 THEN 'SUCCESS - Can access client data'
         ELSE 'FAILED - Still cannot access client data'
       END as access_result
FROM client_profiles;

-- Test query to confirm access for client_sessions
SELECT 'ACCESS TEST' as test_type,
       COUNT(*) as total_sessions,
       COUNT(*) FILTER (WHERE session_id = 'session123') as session_found,
       CASE 
         WHEN COUNT(*) > 0 THEN 'SUCCESS - Can access client sessions'
         ELSE 'FAILED - Still cannot access client sessions'
       END as access_result
FROM client_sessions;

-- Show sample login credentials for testing
SELECT 'TEST CREDENTIALS' as info,
       email,
       membership_number,
       qr_code,
       full_name
FROM client_profiles 
WHERE email IN (
  'sarah.johnson@email.com',
  'mike.davis@email.com',
  'lisa.chen@email.com'
)
ORDER BY email;

-- Show sample session credentials for testing
SELECT 'TEST SESSIONS' as info,
       session_id,
       client_id,
       login_time
FROM client_sessions 
WHERE session_id IN (
  'session123',
  'session456',
  'session789'
)
ORDER BY session_id;

-- Instructions for re-enabling RLS later
SELECT 'RE-ENABLE INSTRUCTIONS' as info,
       'To re-enable RLS later, run: ALTER TABLE client_profiles ENABLE ROW LEVEL SECURITY;' as instruction
UNION ALL
SELECT 'RE-ENABLE INSTRUCTIONS' as info,
       'ALTER TABLE client_sessions ENABLE ROW LEVEL SECURITY;' as instruction
UNION ALL
SELECT 'RE-ENABLE INSTRUCTIONS' as info,
       'Then create proper policies using scripts/fix-client-rls-policies.sql' as instruction;

SELECT 'RLS temporarily disabled for client tables' as status;
