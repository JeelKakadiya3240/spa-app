-- Create test staff assignments to verify functionality
-- This script ensures we have proper test data for debugging

BEGIN;

-- First, let's check what locations we have
SELECT 'Current locations:' as info;
SELECT id, name, is_active FROM locations ORDER BY name;

-- Check what users we have
SELECT 'Current users:' as info;
SELECT id, email, first_name, last_name, role, is_active FROM user_profiles ORDER BY role, last_name;

-- Check existing assignments
SELECT 'Existing assignments:' as info;
SELECT 
  l.name as location_name,
  up.first_name || ' ' || up.last_name as staff_name,
  up.role,
  ula.assigned_at
FROM user_location_assignments ula
JOIN locations l ON ula.location_id = l.id
JOIN user_profiles up ON ula.user_id = up.id
ORDER BY l.name, up.last_name;

-- If we don't have enough test users, create some
INSERT INTO user_profiles (id, email, first_name, last_name, role, is_active)
SELECT 
  gen_random_uuid(),
  'test.aesthetician2@jsospa.com',
  'Sarah',
  'Johnson',
  'aesthetician',
  true
WHERE NOT EXISTS (
  SELECT 1 FROM user_profiles WHERE email = 'test.aesthetician2@jsospa.com'
);

INSERT INTO user_profiles (id, email, first_name, last_name, role, is_active)
SELECT 
  gen_random_uuid(),
  'test.consultant2@jsospa.com',
  'Michael',
  'Davis',
  'consultant',
  true
WHERE NOT EXISTS (
  SELECT 1 FROM user_profiles WHERE email = 'test.consultant2@jsospa.com'
);

-- Create assignments for testing if they don't exist
-- Assign Sarah Johnson to Miami location
INSERT INTO user_location_assignments (user_id, location_id, assigned_at)
SELECT 
  up.id,
  l.id,
  NOW()
FROM user_profiles up
CROSS JOIN locations l
WHERE up.email = 'test.aesthetician2@jsospa.com'
  AND l.name LIKE '%Miami%'
  AND NOT EXISTS (
    SELECT 1 FROM user_location_assignments ula2
    WHERE ula2.user_id = up.id AND ula2.location_id = l.id
  );

-- Assign Michael Davis to Summerlin location
INSERT INTO user_location_assignments (user_id, location_id, assigned_at)
SELECT 
  up.id,
  l.id,
  NOW()
FROM user_profiles up
CROSS JOIN locations l
WHERE up.email = 'test.consultant2@jsospa.com'
  AND l.name LIKE '%Summerlin%'
  AND NOT EXISTS (
    SELECT 1 FROM user_location_assignments ula2
    WHERE ula2.user_id = up.id AND ula2.location_id = l.id
  );

-- Verify the assignments were created
SELECT 'Final verification:' as info;
SELECT 
  l.name as location_name,
  up.first_name || ' ' || up.last_name as staff_name,
  up.role,
  ula.assigned_at
FROM user_location_assignments ula
JOIN locations l ON ula.location_id = l.id
JOIN user_profiles up ON ula.user_id = up.id
ORDER BY l.name, up.last_name;

COMMIT;
