-- Comprehensive diagnostic script for client login issues
-- This will help identify why the frontend can't find clients

-- 1. Check table structure and existence
SELECT 'TABLE STRUCTURE' as check_type, 
       column_name, 
       data_type, 
       is_nullable,
       column_default
FROM information_schema.columns 
WHERE table_name = 'client_profiles' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Check total record count
SELECT 'RECORD COUNT' as check_type, 
       COUNT(*) as total_records,
       COUNT(*) FILTER (WHERE is_active = true) as active_records
FROM client_profiles;

-- 3. Check specific Sarah Johnson record
SELECT 'SARAH JOHNSON CHECK' as check_type,
       id,
       email,
       membership_number,
       qr_code,
       full_name,
       is_active,
       created_at
FROM client_profiles 
WHERE email = 'sarah.johnson@email.com' 
   OR membership_number = 'JSO1234567890';

-- 4. Check RLS status on table (fixed column name)
SELECT 'RLS STATUS' as check_type,
       schemaname,
       tablename,
       rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'client_profiles';

-- 5. Check RLS policies
SELECT 'RLS POLICIES' as check_type,
       policyname as policy_name,
       cmd as command,
       permissive,
       roles,
       qual as using_expression,
       with_check as with_check_expression
FROM pg_policies 
WHERE tablename = 'client_profiles';

-- 6. Test direct email lookup
SELECT 'EMAIL LOOKUP TEST' as check_type,
       id,
       email,
       membership_number,
       full_name,
       is_active
FROM client_profiles 
WHERE email = 'sarah.johnson@email.com';

-- 7. Test direct membership lookup
SELECT 'MEMBERSHIP LOOKUP TEST' as check_type,
       id,
       email,
       membership_number,
       full_name,
       is_active
FROM client_profiles 
WHERE membership_number = 'JSO1234567890';

-- 8. Test QR code lookup
SELECT 'QR CODE LOOKUP TEST' as check_type,
       id,
       email,
       qr_code,
       full_name,
       is_active
FROM client_profiles 
WHERE qr_code = 'QR1234567890123';

-- 9. Check current user and permissions
SELECT 'USER PERMISSIONS' as check_type,
       current_user as current_user,
       session_user as session_user;

-- 10. Show all sample data for reference
SELECT 'ALL SAMPLE DATA' as check_type,
       email,
       membership_number,
       qr_code,
       full_name,
       is_active,
       created_at
FROM client_profiles 
ORDER BY created_at;

-- 11. Test anonymous access (this simulates what the frontend does)
SET ROLE anon;
SELECT 'ANON ROLE TEST' as check_type,
       COUNT(*) as records_visible_to_anon,
       CASE 
         WHEN COUNT(*) > 0 THEN 'Anonymous can see records - login should work'
         ELSE 'Anonymous cannot see records - RLS is blocking'
       END as result
FROM client_profiles;
RESET ROLE;

-- 12. Test authenticated access
SET ROLE authenticated;
SELECT 'AUTHENTICATED ROLE TEST' as check_type,
       COUNT(*) as records_visible_to_authenticated,
       CASE 
         WHEN COUNT(*) > 0 THEN 'Authenticated can see records'
         ELSE 'Authenticated cannot see records - RLS is blocking'
       END as result
FROM client_profiles;
RESET ROLE;

-- 13. Final recommendations based on RLS status
SELECT 'RECOMMENDATIONS' as check_type,
       CASE 
         WHEN (SELECT rowsecurity FROM pg_tables WHERE tablename = 'client_profiles') = true 
         THEN 'RLS is ENABLED - this is likely blocking client login'
         ELSE 'RLS is DISABLED - issue is elsewhere'
       END as rls_diagnosis
UNION ALL
SELECT 'RECOMMENDATIONS' as check_type,
       'If RLS is blocking: Run scripts/fix-client-rls-policies.sql or scripts/disable-client-rls-temporarily.sql' as solution;
