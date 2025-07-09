-- Comprehensive verification of the user location assignment system
-- This script verifies that all components are working correctly

-- 1. Show all users with their computed location data
SELECT 
    'USER PROFILES WITH LOCATIONS' as section;

SELECT 
    up.email,
    up.role,
    up.is_active,
    up.view_all_locations,
    COUNT(ula.id) FILTER (WHERE ula.is_active = true) as active_assignments,
    STRING_AGG(l.name, ', ') as assigned_locations,
    -- Show what the API should return for location_ids
    ARRAY_AGG(ula.location_id) FILTER (WHERE ula.is_active = true) as location_ids_array
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id AND ula.is_active = true
LEFT JOIN locations l ON ula.location_id = l.id AND l.is_active = true
GROUP BY up.id, up.email, up.role, up.is_active, up.view_all_locations
ORDER BY up.email;

-- 2. Show detailed assignment history for debugging
SELECT 
    'ASSIGNMENT HISTORY' as section;

SELECT 
    up.email,
    l.name as location_name,
    ula.is_active,
    ula.assigned_at,
    ula.assigned_until,
    CASE 
        WHEN ula.is_active = true THEN 'ACTIVE'
        WHEN ula.assigned_until IS NOT NULL THEN 'ENDED'
        ELSE 'INACTIVE'
    END as status
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY up.email, ula.assigned_at DESC;

-- 3. Simulate what the API should return (JSON format)
SELECT 
    'API SIMULATION' as section;

SELECT 
    up.id,
    up.email,
    up.role,
    up.is_active,
    up.view_all_locations,
    up.full_name,
    -- Simulate the location_ids array that should be computed
    COALESCE(
        ARRAY_AGG(ula.location_id) FILTER (WHERE ula.is_active = true AND l.is_active = true),
        ARRAY[]::uuid[]
    ) as computed_location_ids,
    -- Simulate the user_location_assignments that should be returned
    COALESCE(
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'id', ula.id,
                'location_id', ula.location_id,
                'assigned_at', ula.assigned_at,
                'is_active', ula.is_active,
                'locations', JSON_BUILD_OBJECT(
                    'id', l.id,
                    'name', l.name,
                    'city', l.city,
                    'state', l.state,
                    'is_active', l.is_active
                )
            )
        ) FILTER (WHERE ula.is_active = true AND l.is_active = true),
        '[]'::json
    ) as active_assignments_json
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
LEFT JOIN locations l ON ula.location_id = l.id
GROUP BY up.id, up.email, up.role, up.is_active, up.view_all_locations, up.full_name
ORDER BY up.email;

-- 4. Check for any data inconsistencies
SELECT 
    'DATA CONSISTENCY CHECKS' as section;

-- Users with assignments but no active ones (excluding admins)
SELECT 
    'Users with inactive assignments only' as check_type,
    COUNT(*) as count,
    STRING_AGG(up.email, ', ') as affected_users
FROM user_profiles up
WHERE EXISTS (
    SELECT 1 FROM user_location_assignments ula 
    WHERE ula.user_id = up.id
)
AND NOT EXISTS (
    SELECT 1 FROM user_location_assignments ula 
    WHERE ula.user_id = up.id AND ula.is_active = true
)
AND up.role != 'admin'
AND up.view_all_locations != true
AND up.is_active = true

UNION ALL

-- Active users with no location access
SELECT 
    'Active users with no location access' as check_type,
    COUNT(*) as count,
    STRING_AGG(up.email, ', ') as affected_users
FROM user_profiles up
WHERE up.is_active = true
AND up.role != 'admin'
AND up.view_all_locations != true
AND NOT EXISTS (
    SELECT 1 FROM user_location_assignments ula 
    WHERE ula.user_id = up.id AND ula.is_active = true
)

UNION ALL

-- Assignments to inactive locations
SELECT 
    'Assignments to inactive locations' as check_type,
    COUNT(*) as count,
    STRING_AGG(up.email || ' -> ' || l.name, ', ') as affected_assignments
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
WHERE ula.is_active = true
AND l.is_active = false;

-- 5. Summary statistics
SELECT 
    'SUMMARY STATISTICS' as section;

SELECT 
    'Total Users' as metric,
    COUNT(*) as count
FROM user_profiles
UNION ALL
SELECT 
    'Active Users',
    COUNT(*)
FROM user_profiles
WHERE is_active = true
UNION ALL
SELECT 
    'Users with All Location Access',
    COUNT(*)
FROM user_profiles
WHERE view_all_locations = true OR role = 'admin'
UNION ALL
SELECT 
    'Users with Specific Location Assignments',
    COUNT(DISTINCT ula.user_id)
FROM user_location_assignments ula
WHERE ula.is_active = true
UNION ALL
SELECT 
    'Total Active Location Assignments',
    COUNT(*)
FROM user_location_assignments
WHERE is_active = true
UNION ALL
SELECT 
    'Active Locations',
    COUNT(*)
FROM locations
WHERE is_active = true;
