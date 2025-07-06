-- Create admin profile if it doesn't exist
-- This script should be run after creating the admin user in Supabase Auth

-- First, let's check if we have any auth users
SELECT 
  id,
  email,
  created_at
FROM auth.users 
WHERE email = 'admin@jsospa.com';

-- Insert admin profile if it doesn't exist
-- Replace 'YOUR_ADMIN_USER_ID' with the actual UUID from the auth.users table
INSERT INTO user_profiles (
  id,
  email,
  first_name,
  last_name,
  full_name,
  role,
  is_active,
  location_ids,
  view_all_locations,
  created_at,
  updated_at
) 
SELECT 
  au.id,
  'admin@jsospa.com',
  'Admin',
  'User',
  'Admin User',
  'admin',
  true,
  '{}',
  true,
  NOW(),
  NOW()
FROM auth.users au
WHERE au.email = 'admin@jsospa.com'
  AND NOT EXISTS (
    SELECT 1 FROM user_profiles up 
    WHERE up.id = au.id
  );

-- Verify the profile was created
SELECT 
  up.*
FROM user_profiles up
JOIN auth.users au ON au.id = up.id
WHERE au.email = 'admin@jsospa.com';
