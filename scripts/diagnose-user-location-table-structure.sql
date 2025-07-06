-- Comprehensive diagnosis of user and location table structure

-- 1. Check user_profiles table structure
SELECT 'USER_PROFILES TABLE STRUCTURE:' as section;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;

-- 2. Check user_location_assignments table structure
SELECT 'USER_LOCATION_ASSIGNMENTS TABLE STRUCTURE:' as section;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
ORDER BY ordinal_position;

-- 3. Check user_locations table structure
SELECT 'USER_LOCATIONS TABLE STRUCTURE:' as section;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_locations'
ORDER BY ordinal_position;

-- 4. Check locations table structure
SELECT 'LOCATIONS TABLE STRUCTURE:' as section;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'locations'
ORDER BY ordinal_position;

-- 5. Show ALL data from user_profiles
SELECT 'USER PROFILES OVERVIEW' as section;

SELECT 
    CONCAT(first_name, ' ', last_name) as full_name,
    email,
    role,
    view_all_locations,
    current_location_id,
    is_active,
    created_at::date as created_date
FROM user_profiles 
ORDER BY role, first_name;

-- 6. Show ALL data from user_location_assignments
SELECT 'LOCATION ASSIGNMENTS OVERVIEW' as section;

SELECT 
    up.first_name || ' ' || up.last_name as user_name,
    up.email,
    up.role,
    l.name as location_name,
    ula.assigned_at::date as assigned_date,
    assigned_by_user.first_name || ' ' || assigned_by_user.last_name as assigned_by
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
LEFT JOIN user_profiles assigned_by_user ON ula.assigned_by = assigned_by_user.id
ORDER BY up.first_name, l.name;

-- 7. Show sample data from user_locations
SELECT 'SAMPLE USER_LOCATIONS DATA:' as section;
SELECT 
    id,
    user_id,
    location_id,
    created_at
FROM user_locations 
ORDER BY created_at
LIMIT 10;

-- 8. Show ALL data from locations
SELECT 'LOCATIONS OVERVIEW' as section;

SELECT 
    l.name,
    l.address,
    l.is_active,
    COUNT(ula.user_id) as users_assigned
FROM locations l
LEFT JOIN user_location_assignments ula ON l.id = ula.location_id
GROUP BY l.id, l.name, l.address, l.is_active
ORDER BY l.name;

-- 9. Count records in each table
SELECT 'RECORD COUNTS:' as section;
SELECT 'user_profiles' as table_name, COUNT(*) as record_count FROM user_profiles
UNION ALL
SELECT 'user_location_assignments' as table_name, COUNT(*) as record_count FROM user_location_assignments
UNION ALL
SELECT 'user_locations' as table_name, COUNT(*) as record_count FROM user_locations
UNION ALL
SELECT 'locations' as table_name, COUNT(*) as record_count FROM locations;

-- 10. Check for foreign key relationships
SELECT 'FOREIGN KEY CONSTRAINTS:' as section;
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND (tc.table_name LIKE '%user%' OR tc.table_name LIKE '%location%')
ORDER BY tc.table_name;

-- 11. Show which users have location assignments
SELECT 'USERS WITH LOCATION ASSIGNMENTS:' as section;
SELECT 
    up.first_name,
    up.last_name,
    up.email,
    up.role,
    l.name as location_name,
    ula.assigned_at
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY up.first_name, l.name;

-- 12. Show users without location assignments
SELECT 'USERS WITHOUT LOCATION ASSIGNMENTS' as section;

SELECT 
    up.first_name || ' ' || up.last_name as user_name,
    up.email,
    up.role,
    up.view_all_locations,
    CASE 
        WHEN up.view_all_locations = true THEN 'OK - Has all location access'
        ELSE 'NEEDS ATTENTION - No location access'
    END as status
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE ula.user_id IS NULL
ORDER BY up.role, up.first_name;

-- 13. Show detailed user access summary
SELECT 'USER ACCESS SUMMARY:' as section;
SELECT 
    up.first_name || ' ' || up.last_name as full_name,
    up.email,
    up.role,
    up.view_all_locations,
    up.current_location_id,
    CASE 
        WHEN up.view_all_locations = true THEN 'ALL_LOCATIONS'
        ELSE COALESCE(
            (SELECT string_agg(l.name, ', ' ORDER BY l.name) 
             FROM user_location_assignments ula 
             JOIN locations l ON ula.location_id = l.id 
             WHERE ula.user_id = up.id), 
            'NO_ASSIGNMENTS'
        )
    END as location_access
FROM user_profiles up
ORDER BY up.first_name;

-- 14. Admin Users Analysis
SELECT 'ADMIN USERS ANALYSIS' as section;

SELECT 
    up.first_name || ' ' || up.last_name as admin_name,
    up.email,
    up.view_all_locations,
    COUNT(ula.location_id) as specific_locations_assigned,
    CASE 
        WHEN up.view_all_locations = true THEN 'CORRECT - Admin has all location access'
        WHEN up.view_all_locations = false AND COUNT(ula.location_id) > 0 THEN 'UNUSUAL - Admin has specific locations instead of all access'
        ELSE 'PROBLEM - Admin has no location access'
    END as recommendation
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.role = 'admin'
GROUP BY up.id, up.first_name, up.last_name, up.email, up.view_all_locations
ORDER BY up.first_name;
