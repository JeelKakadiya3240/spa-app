-- Comprehensive diagnostic script for staff assignment issues
-- This script will help identify problems with staff assignments and data retrieval

-- Check the structure of key tables
SELECT 'user_profiles table structure' as check_type;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
ORDER BY ordinal_position;

SELECT 'user_location_assignments table structure' as check_type;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments' 
ORDER BY ordinal_position;

SELECT 'locations table structure' as check_type;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
ORDER BY ordinal_position;

-- Check current data in tables
SELECT 'Total users by role' as check_type;
SELECT role, COUNT(*) as count, 
       COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM user_profiles 
GROUP BY role 
ORDER BY role;

SELECT 'Total locations' as check_type;
SELECT COUNT(*) as total_locations,
       COUNT(CASE WHEN is_active = true THEN 1 END) as active_locations
FROM locations;

SELECT 'Total assignments' as check_type;
SELECT COUNT(*) as total_assignments
FROM user_location_assignments;

-- Check assignments by location
SELECT 'Assignments by location' as check_type;
SELECT l.name as location_name, 
       l.id as location_id,
       COUNT(ula.user_id) as staff_count
FROM locations l
LEFT JOIN user_location_assignments ula ON l.id = ula.location_id
WHERE l.is_active = true
GROUP BY l.id, l.name
ORDER BY l.name;

-- Check detailed assignment data
SELECT 'Detailed assignment data' as check_type;
SELECT l.name as location_name,
       up.first_name,
       up.last_name,
       up.email,
       up.role,
       up.is_active as user_active,
       ula.assigned_at
FROM user_location_assignments ula
JOIN locations l ON ula.location_id = l.id
JOIN user_profiles up ON ula.user_id = up.id
ORDER BY l.name, up.last_name;

-- Check for potential issues
SELECT 'Potential issues' as check_type;
SELECT 
  'Inactive users with assignments' as issue_type,
  COUNT(*) as count
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
WHERE up.is_active = false

UNION ALL

SELECT 
  'Assignments to inactive locations' as issue_type,
  COUNT(*) as count
FROM user_location_assignments ula
JOIN locations l ON ula.location_id = l.id
WHERE l.is_active = false

UNION ALL

SELECT 
  'Orphaned assignments (no user)' as issue_type,
  COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN user_profiles up ON ula.user_id = up.id
WHERE up.id IS NULL

UNION ALL

SELECT 
  'Orphaned assignments (no location)' as issue_type,
  COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN locations l ON ula.location_id = l.id
WHERE l.id IS NULL;

-- Test the exact query used by the application
SELECT 'Application query test' as check_type;
SELECT 
  ula.user_id,
  ula.location_id,
  ula.assigned_at,
  ula.assigned_by,
  up.id,
  up.email,
  up.first_name,
  up.last_name,
  up.role,
  up.created_at,
  up.is_active
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
WHERE ula.location_id IN (
  SELECT id FROM locations WHERE name LIKE '%Summerlin%'
)
ORDER BY ula.assigned_at DESC;

-- Test the inner join query that should work
SELECT 'Inner join test' as check_type;
SELECT 
  ula.user_id,
  ula.location_id,
  ula.assigned_at,
  ula.assigned_by,
  up.id as profile_id,
  up.email,
  up.first_name,
  up.last_name,
  up.role,
  up.is_active
FROM user_location_assignments ula
INNER JOIN user_profiles up ON ula.user_id = up.id
ORDER BY ula.assigned_at DESC;

-- Check if there are any RLS policies blocking the queries
SELECT 'RLS policies check' as check_type;
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies 
WHERE tablename IN ('user_profiles', 'user_location_assignments', 'locations')
ORDER BY tablename, policyname;
