-- Comprehensive diagnostic script for staff assignment issues
-- This script checks the current state of user assignments and identifies potential problems

-- Check locations table
SELECT 'LOCATIONS TABLE' as section;
SELECT 
  id,
  name,
  is_active,
  created_at
FROM locations 
ORDER BY created_at DESC;

-- Check user_profiles table structure and data
SELECT 'USER PROFILES TABLE' as section;
SELECT 
  id,
  email,
  first_name,
  last_name,
  role,
  is_active,
  current_location_id,
  created_at
FROM user_profiles 
ORDER BY role, created_at DESC;

-- Check user_location_assignments table
SELECT 'USER LOCATION ASSIGNMENTS TABLE' as section;
SELECT 
  user_id,
  location_id,
  assigned_at,
  assigned_by
FROM user_location_assignments 
ORDER BY assigned_at DESC;

-- Check for assignments with location names
SELECT 'ASSIGNMENTS WITH LOCATION NAMES' as section;
SELECT 
  ula.user_id,
  ula.location_id,
  ula.assigned_at,
  ula.assigned_by,
  l.name as location_name,
  up.first_name || ' ' || up.last_name as staff_name,
  up.role,
  up.is_active as user_active,
  l.is_active as location_active
FROM user_location_assignments ula
JOIN locations l ON ula.location_id = l.id
JOIN user_profiles up ON ula.user_id = up.id
ORDER BY ula.assigned_at DESC;

-- Check user role distribution
SELECT 'USER ROLE DISTRIBUTION' as section;
SELECT 
  role,
  COUNT(*) as total,
  COUNT(CASE WHEN is_active = true OR is_active IS NULL THEN 1 END) as active
FROM user_profiles 
GROUP BY role 
ORDER BY role;

-- Check for orphaned assignments (assignments without valid users or locations)
SELECT 'ORPHANED ASSIGNMENTS CHECK' as section;
SELECT 
  'Missing User' as issue_type,
  ula.user_id,
  ula.location_id,
  ula.assigned_at
FROM user_location_assignments ula
LEFT JOIN user_profiles up ON ula.user_id = up.id
WHERE up.id IS NULL

UNION ALL

SELECT 
  'Missing Location' as issue_type,
  ula.user_id,
  ula.location_id,
  ula.assigned_at
FROM user_location_assignments ula
LEFT JOIN locations l ON ula.location_id = l.id
WHERE l.id IS NULL;

-- Check for duplicate assignments
SELECT 'DUPLICATE ASSIGNMENTS CHECK' as section;
SELECT 
  user_id,
  location_id,
  COUNT(*) as assignment_count
FROM user_location_assignments
GROUP BY user_id, location_id
HAVING COUNT(*) > 1;

-- Summary statistics
SELECT 'SUMMARY STATISTICS' as section;
SELECT 
  'Total Locations' as metric,
  COUNT(*) as value
FROM locations
WHERE is_active = true

UNION ALL

SELECT 
  'Total Users' as metric,
  COUNT(*) as value
FROM user_profiles
WHERE (is_active = true OR is_active IS NULL)

UNION ALL

SELECT 
  'Total Assignments' as metric,
  COUNT(*) as value
FROM user_location_assignments

UNION ALL

SELECT 
  'Aestheticians/Consultants' as metric,
  COUNT(*) as value
FROM user_profiles
WHERE role IN ('aesthetician', 'consultant')
AND (is_active = true OR is_active IS NULL)

UNION ALL

SELECT 
  'Assigned Staff' as metric,
  COUNT(DISTINCT user_id) as value
FROM user_location_assignments;
