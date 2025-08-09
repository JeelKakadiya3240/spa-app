-- Create sample users in user_profiles table
-- This script ensures we have test users for authentication

-- First, let's check if the table exists and see its structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
ORDER BY ordinal_position;

-- Insert sample users (using INSERT ... ON CONFLICT to avoid duplicates)
INSERT INTO user_profiles (
  id,
  email,
  full_name,
  first_name,
  last_name,
  role,
  is_active,
  view_all_locations,
  current_location_id,
  created_at,
  updated_at
) VALUES 
  (
    gen_random_uuid(),
    'admin@jsospa.com',
    'System Administrator',
    'System',
    'Administrator',
    'admin',
    true,
    true,
    null,
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    'manager@jsospa.com',
    'Location Manager',
    'Location',
    'Manager',
    'manager',
    true,
    false,
    null,
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    'staff@jsospa.com',
    'Staff Member',
    'Staff',
    'Member',
    'staff',
    true,
    false,
    null,
    now(),
    now()
  )
ON CONFLICT (email) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  view_all_locations = EXCLUDED.view_all_locations,
  updated_at = now();

-- Verify the users were created
SELECT id, email, full_name, role, is_active, created_at 
FROM user_profiles 
WHERE email IN ('admin@jsospa.com', 'manager@jsospa.com', 'staff@jsospa.com')
ORDER BY email;

-- Show total count of active users
SELECT 
  role,
  COUNT(*) as user_count,
  COUNT(CASE WHEN is_active THEN 1 END) as active_count
FROM user_profiles 
GROUP BY role
ORDER BY role;
