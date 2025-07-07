-- Diagnose user update issue for specific user
-- User ID from error: 2678b8b5-c92f-47d7-b8ec-8b7ce18029a7

-- Check if user exists in user_profiles table
SELECT 'User Profile Check' as check_type, count(*) as count, 
       array_agg(id) as user_ids
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- Check if user exists in auth.users table
SELECT 'Auth User Check' as check_type, count(*) as count,
       array_agg(id) as user_ids
FROM auth.users 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- Get full user profile data
SELECT 'Full User Profile' as check_type, *
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- Check for any constraints or triggers on user_profiles table
SELECT 'Table Constraints' as check_type, 
       conname as constraint_name, 
       contype as constraint_type,
       pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'user_profiles'::regclass;

-- Check for triggers on user_profiles table
SELECT 'Table Triggers' as check_type,
       trigger_name,
       event_manipulation,
       action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'user_profiles';

-- Test the exact update query that's failing
-- This should help us see what's wrong
BEGIN;

-- Show what we're trying to update
SELECT 'Before Update' as status, * 
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- Try the update (this might fail and show us the exact error)
UPDATE user_profiles 
SET 
  first_name = 'test',
  last_name = 'User', 
  role = 'office',
  is_active = true,
  view_all_locations = false,
  location_ids = ARRAY['eef8dc30-5e34-4c12-9c98-771ee37290b7', '26691980-fb26-48c0-b40e-8884eed2e1c6'],
  current_location_id = null,
  full_name = 'test User',
  updated_at = NOW()
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- Show what the update resulted in
SELECT 'After Update' as status, * 
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

ROLLBACK; -- Don't actually commit the changes

-- Check if there are duplicate users with same email
SELECT 'Duplicate Email Check' as check_type, 
       email, 
       count(*) as count,
       array_agg(id) as user_ids
FROM user_profiles 
WHERE email = 'test@jsospa.com'
GROUP BY email
HAVING count(*) > 1;

-- Check RLS policies that might be interfering
SELECT 'RLS Policies' as check_type,
       schemaname,
       tablename, 
       policyname,
       permissive,
       roles,
       cmd,
       qual,
       with_check
FROM pg_policies 
WHERE tablename = 'user_profiles';

-- Check if RLS is enabled
SELECT 'RLS Status' as check_type,
       schemaname,
       tablename,
       rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'user_profiles';

-- Diagnose user update issues
-- Run this to check the current state and test updates

-- 1. Check if the user exists
SELECT 'User exists check:' as step;
SELECT id, email, first_name, last_name, location_ids, current_location_id, view_all_locations
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- 2. Check the data type of location_ids column
SELECT 'Column info:' as step;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
AND column_name = 'location_ids';

-- 3. Test a simple update without location_ids
SELECT 'Testing simple update:' as step;
UPDATE user_profiles 
SET updated_at = NOW()
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7'
RETURNING id, email, updated_at;

-- 4. Test updating location_ids with proper JSONB format
SELECT 'Testing location_ids update:' as step;
UPDATE user_profiles 
SET 
  location_ids = '["eef8dc30-5e34-4c12-9c98-771ee37290b7", "550e8400-e29b-41d4-a716-446655440002"]'::jsonb,
  updated_at = NOW()
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7'
RETURNING id, email, location_ids, updated_at;

-- 5. Verify the update worked
SELECT 'Final verification:' as step;
SELECT id, email, first_name, last_name, location_ids, current_location_id, view_all_locations, updated_at
FROM user_profiles 
WHERE id = '2678b8b5-c92f-47d7-b8ec-8b7ce18029a7';

-- 6. Check RLS policies that might affect the query
SELECT 'RLS policies check:' as step;
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'user_profiles';
