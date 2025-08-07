-- Create sample users for testing the real authentication system
-- These users will have proper Supabase auth entries and user profiles

-- First, let's create some sample user profiles
-- Note: You must first create these users in Supabase Auth before running this script

-- Insert sample user profiles
INSERT INTO user_profiles (
  id,
  email,
  full_name,
  role,
  location_id,
  is_active,
  created_at,
  updated_at
) VALUES 
-- Admin user (has access to all locations)
(
  'admin-user-id-placeholder',
  'admin@jsospa.com',
  'System Administrator',
  'admin',
  NULL,
  true,
  NOW(),
  NOW()
),
-- Manager user (assigned to first location)
(
  'manager-user-id-placeholder',
  'manager@jsospa.com',
  'Location Manager',
  'manager',
  (SELECT id FROM locations WHERE slug = 'downtown-spa' LIMIT 1),
  true,
  NOW(),
  NOW()
),
-- Staff user (assigned to first location)
(
  'staff-user-id-placeholder',
  'staff@jsospa.com',
  'Spa Staff Member',
  'staff',
  (SELECT id FROM locations WHERE slug = 'downtown-spa' LIMIT 1),
  true,
  NOW(),
  NOW()
);

-- Note: Replace the placeholder IDs with actual user IDs from Supabase Auth
-- You can get these IDs after creating the users in the Supabase dashboard

-- To create the auth users, go to your Supabase dashboard:
-- 1. Navigate to Authentication > Users
-- 2. Click "Add user"
-- 3. Create users with these emails:
--    - admin@jsospa.com
--    - manager@jsospa.com  
--    - staff@jsospa.com
-- 4. Copy their user IDs and replace the placeholders above
-- 5. Then run this script

-- Verify the users were created
SELECT 
  id,
  email,
  full_name,
  role,
  location_id,
  is_active
FROM user_profiles
ORDER BY role, full_name;
