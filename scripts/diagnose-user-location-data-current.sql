-- Comprehensive diagnosis of current user location data
-- This script shows the current state of all user location assignments

-- 1. Show all users with their basic info and location access settings
SELECT 
    'USER PROFILES OVERVIEW' as section;

SELECT 
    id,
    email,
    role,
    first_name,
    last_name,
    created_at,
    updated_at,
    current_location_id,
    view_all_locations,
    is_active,
    full_name,
    primary_location_id,
    phone,
    location_ids,
    deactivated_at,
    deactivated_by,
    reactivated_at,
    reactivated_by
FROM user_profiles
ORDER BY email;

-- 2. Show all active location assignments with location details
SELECT 
    'ACTIVE LOCATION ASSIGNMENTS' as section;

SELECT 
    up.email,
    up.role,
    up.is_active as user_active,
    l.name as location_name,
    l.city as location_city,
    l.state as location_state,
    l.is_active as location_active,
    ula.assigned_at,
    ula.assigned_until,
    ula.is_active as assignment_active
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
WHERE ula.is_active = true
ORDER BY up.email, l.name;

-- 3. Show computed active assignments per user (what the API should return)
SELECT 
    'COMPUTED ACTIVE ASSIGNMENTS' as section;

WITH active_assignments AS (
    SELECT 
        ula.user_id,
        ula.location_id,
        ula.assigned_at,
        ula.is_active,
        l.name as location_name,
        l.city as location_city,
        l.state as location_state,
        JSON_BUILD_OBJECT(
            'id', ula.id,
            'location_id', ula.location_id,
            'assigned_at', ula.assigned_at,
            'is_active', ula.is_active,
            'location_name', l.name,
            'location_city', l.city,
            'location_state', l.state
        ) as assignment_json
    FROM user_location_assignments ula
    JOIN locations l ON ula.location_id = l.id
    WHERE ula.is_active = true AND l.is_active = true
)
SELECT 
    up.email,
    up.role,
    up.is_active,
    up.view_all_locations,
    COUNT(aa.location_id) as active_assignment_count,
    ARRAY_AGG(aa.location_id) as location_ids,
    STRING_AGG(aa.location_name, ', ') as assigned_locations,
    JSON_AGG(aa.assignment_json) as active_assignments
FROM user_profiles up
LEFT JOIN active_assignments aa ON up.id = aa.user_id
GROUP BY up.id, up.email, up.role, up.is_active, up.view_all_locations
ORDER BY up.email;

-- 4. Show all assignment history (including inactive)
SELECT 
    'ASSIGNMENT HISTORY' as section;

SELECT 
    up.email,
    l.name as location_name,
    ula.assigned_at,
    ula.assigned_until,
    ula.is_active,
    CASE 
        WHEN ula.is_active = true THEN 'ACTIVE'
        WHEN ula.assigned_until IS NOT NULL THEN 'ENDED'
        ELSE 'INACTIVE'
    END as status
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY up.email, ula.assigned_at DESC;

-- 5. Show locations and their assigned users
SELECT 
    'LOCATIONS WITH USERS' as section;

SELECT 
    l.name as location_name,
    l.city,
    l.state,
    l.is_active as location_active,
    COUNT(ula.id) FILTER (WHERE ula.is_active = true) as active_user_count,
    STRING_AGG(up.email, ', ') FILTER (WHERE ula.is_active = true) as assigned_users
FROM locations l
LEFT JOIN user_location_assignments ula ON l.id = ula.location_id AND ula.is_active = true
LEFT JOIN user_profiles up ON ula.user_id = up.id
GROUP BY l.id, l.name, l.city, l.state, l.is_active
ORDER BY l.name;

-- 6. Data consistency checks
SELECT 
    'DATA CONSISTENCY CHECKS' as section;

-- Check for users with no location access (excluding admins)
SELECT 
    'Users with no location access (non-admin)' as check_type,
    COUNT(*) as count,
    STRING_AGG(email, ', ') as affected_users
FROM user_profiles up
WHERE up.is_active = true
AND up.role != 'admin'
AND up.view_all_locations != true
AND NOT EXISTS (
    SELECT 1 FROM user_location_assignments ula 
    WHERE ula.user_id = up.id AND ula.is_active = true
)

UNION ALL

-- Check for assignments to inactive locations
SELECT 
    'Active assignments to inactive locations' as check_type,
    COUNT(*) as count,
    STRING_AGG(up.email || ' -> ' || l.name, ', ') as affected_assignments
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
WHERE ula.is_active = true AND l.is_active = false

UNION ALL

-- Check for inactive users with active assignments
SELECT 
    'Inactive users with active assignments' as check_type,
    COUNT(*) as count,
    STRING_AGG(up.email, ', ') as affected_users
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.is_active = false AND ula.is_active = true;
