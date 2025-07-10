-- Fix RLS policies for client authentication
-- This script will ensure proper access to client_profiles table

-- First, check current RLS status
SELECT 'CURRENT RLS STATUS' as info,
       schemaname,
       tablename,
       rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'client_profiles';

-- Show current policies
SELECT 'CURRENT POLICIES' as info,
       policyname,
       cmd,
       roles,
       qual
FROM pg_policies 
WHERE tablename = 'client_profiles';

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Clients can access their own profile" ON client_profiles;
DROP POLICY IF EXISTS "Staff can access all client profiles" ON client_profiles;

-- Create new policies that allow proper client login
-- Allow anonymous users to read client profiles for login purposes
CREATE POLICY "Allow anon read for login" ON client_profiles
  FOR SELECT TO anon
  USING (true);

-- Allow authenticated users to read client profiles
CREATE POLICY "Allow authenticated read" ON client_profiles
  FOR SELECT TO authenticated
  USING (true);

-- Allow staff (with proper user_profiles) full access
CREATE POLICY "Allow staff full access" ON client_profiles
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
        AND user_profiles.role = ANY(ARRAY['admin', 'consultant', 'aesthetician', 'office'])
        AND user_profiles.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
        AND user_profiles.role = ANY(ARRAY['admin', 'consultant', 'aesthetician', 'office'])
        AND user_profiles.is_active = true
    )
  );

-- Allow service role full access (for admin functions)
CREATE POLICY "Allow service role full access" ON client_profiles
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- Test query after RLS changes
SELECT 'TEST QUERY AFTER RLS FIX' as info,
       COUNT(*) as total_clients,
       COUNT(*) FILTER (WHERE email = 'sarah.johnson@email.com') as sarah_johnson_found
FROM client_profiles;

-- Show final policies
SELECT 'NEW POLICIES' as info,
       policyname,
       cmd,
       roles,
       qual
FROM pg_policies 
WHERE tablename = 'client_profiles'
ORDER BY policyname;

-- Test specific lookups that the frontend uses
SELECT 'EMAIL LOOKUP TEST' as info,
       id,
       email,
       membership_number,
       full_name
FROM client_profiles 
WHERE email = 'sarah.johnson@email.com';

SELECT 'MEMBERSHIP LOOKUP TEST' as info,
       id,
       email,
       membership_number,
       full_name
FROM client_profiles 
WHERE membership_number = 'JSO1234567890';

SELECT 'QR CODE LOOKUP TEST' as info,
       id,
       qr_code,
       full_name
FROM client_profiles 
WHERE qr_code = 'QR1234567890123';

-- Final status
SELECT 'FINAL STATUS' as info,
       'Client login should now work with anonymous access' as message;
