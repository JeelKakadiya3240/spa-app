-- Verify client authentication system setup
-- This script checks that all tables, functions, and sample data were created correctly

DO $$
BEGIN
  RAISE NOTICE '=== CLIENT AUTHENTICATION SYSTEM VERIFICATION ===';
END $$;

-- Check if all tables exist
SELECT 
  'TABLE CHECK' as check_type,
  table_name,
  CASE 
    WHEN table_name IN ('client_profiles', 'client_sessions', 'client_packages', 'client_appointments') 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('client_profiles', 'client_sessions', 'client_packages', 'client_appointments')
ORDER BY table_name;

-- Check client_profiles table structure
SELECT 
  'COLUMN CHECK' as check_type,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'client_profiles'
ORDER BY ordinal_position;

-- Check if client_profiles has any data
SELECT 
  'DATA CHECK' as check_type,
  'client_profiles' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN is_active = TRUE THEN 1 END) as active_records
FROM client_profiles;

-- Display all client data
SELECT 
  'CLIENT DATA' as section,
  id,
  email,
  phone,
  full_name,
  membership_number,
  qr_code,
  is_active,
  created_at
FROM client_profiles 
ORDER BY created_at;

-- Test specific email lookup
SELECT 
  'EMAIL LOOKUP TEST' as test_type,
  email,
  membership_number,
  qr_code,
  is_active,
  full_name
FROM client_profiles 
WHERE email = 'sarah.johnson@email.com';

-- Test case-insensitive email lookup
SELECT 
  'CASE INSENSITIVE EMAIL TEST' as test_type,
  email,
  membership_number,
  qr_code,
  is_active,
  full_name
FROM client_profiles 
WHERE LOWER(email) = LOWER('sarah.johnson@email.com');

-- Test membership lookup
SELECT 
  'MEMBERSHIP LOOKUP TEST' as test_type,
  email,
  phone,
  membership_number,
  is_active,
  full_name
FROM client_profiles 
WHERE membership_number = 'JSO1234567890';

-- Test QR code lookup
SELECT 
  'QR CODE LOOKUP TEST' as test_type,
  email,
  phone,
  qr_code,
  is_active,
  full_name
FROM client_profiles 
WHERE qr_code = 'QR1234567890123';

-- Check RLS policies
SELECT 
  'RLS POLICY CHECK' as check_type,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename IN ('client_profiles', 'client_sessions', 'client_packages', 'client_appointments')
ORDER BY tablename, policyname;

-- Check if RLS is enabled
SELECT 
  'RLS STATUS' as check_type,
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('client_profiles', 'client_sessions', 'client_packages', 'client_appointments')
ORDER BY tablename;

DO $$
BEGIN
  RAISE NOTICE '=== VERIFICATION COMPLETE ===';
  RAISE NOTICE 'Check the results above to identify any missing data or configuration issues.';
END $$;
