-- Diagnostic script to troubleshoot staff assignment issues
-- Run this to understand the current state of the database

BEGIN;

-- Check if required tables exist
SELECT 'Table Existence Check' as check_type;
SELECT 
    table_name,
    CASE WHEN table_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.tables 
WHERE table_name IN ('user_profiles', 'locations', 'user_location_assignments')
ORDER BY table_name;

-- Check user_profiles structure
SELECT 'User Profiles Structure' as check_type;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
ORDER BY ordinal_position;

-- Check locations structure  
SELECT 'Locations Structure' as check_type;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
ORDER BY ordinal_position;

-- Check user_location_assignments structure
SELECT 'User Location Assignments Structure' as check_type;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments' 
ORDER BY ordinal_position;

-- Check data counts
SELECT 'Data Counts' as check_type;
SELECT 
    'user_profiles' as table_name,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE role IN ('aesthetician', 'consultant')) as staff_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM user_profiles
UNION ALL
SELECT 
    'locations' as table_name,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count,
    NULL as staff_count
FROM locations
UNION ALL
SELECT 
    'user_location_assignments' as table_name,
    COUNT(*) as total_count,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT location_id) as unique_locations
FROM user_location_assignments;

-- Check specific staff assignments
SELECT 'Current Staff Assignments' as check_type;
SELECT 
    l.name as location_name,
    up.first_name,
    up.last_name,
    up.email,
    up.role,
    up.is_active,
    ula.assigned_at
FROM user_location_assignments ula
JOIN locations l ON l.id = ula.location_id
JOIN user_profiles up ON up.id = ula.user_id
ORDER BY l.name, up.last_name;

-- Check unassigned staff
SELECT 'Unassigned Staff' as check_type;
SELECT 
    up.first_name,
    up.last_name,
    up.email,
    up.role,
    up.is_active
FROM user_profiles up
WHERE up.role IN ('aesthetician', 'consultant')
AND up.id NOT IN (SELECT user_id FROM user_location_assignments)
ORDER BY up.last_name;

-- Check for potential issues
SELECT 'Potential Issues' as check_type;
SELECT 
    'Inactive users with assignments' as issue_type,
    COUNT(*) as count
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.is_active = false
UNION ALL
SELECT 
    'Assignments to inactive locations' as issue_type,
    COUNT(*) as count
FROM locations l
JOIN user_location_assignments ula ON l.id = ula.location_id
WHERE l.is_active = false
UNION ALL
SELECT 
    'Orphaned assignments (no user)' as issue_type,
    COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN user_profiles up ON up.id = ula.user_id
WHERE up.id IS NULL
UNION ALL
SELECT 
    'Orphaned assignments (no location)' as issue_type,
    COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN locations l ON l.id = ula.location_id
WHERE l.id IS NULL;

COMMIT;
