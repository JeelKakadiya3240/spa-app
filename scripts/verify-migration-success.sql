-- Verification script to check the migration results
-- This will show us the current state of location assignments

-- 1. Show all user location assignments with details
SELECT 
    'User Location Assignments' as section,
    up.full_name,
    up.email,
    up.role,
    l.name as location_name,
    l.city,
    ula.assigned_at,
    CASE 
        WHEN ula.assigned_by IS NULL THEN 'System Migration'
        ELSE ab.full_name
    END as assigned_by
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
LEFT JOIN user_profiles ab ON ula.assigned_by = ab.id
ORDER BY up.full_name, l.name;

-- 2. Show users and their computed location_ids (for backward compatibility)
SELECT 
    'Computed Location IDs' as section,
    up.full_name,
    up.email,
    up.role,
    COALESCE(
        (
            SELECT json_agg(ula.location_id)
            FROM user_location_assignments ula
            WHERE ula.user_id = up.id
        ),
        '[]'::json
    ) as computed_location_ids,
    up.view_all_locations
FROM user_profiles up
WHERE up.is_active = true
ORDER BY up.full_name;

-- 3. Show location assignment statistics
SELECT 
    'Assignment Statistics' as section,
    COUNT(DISTINCT ula.user_id) as users_with_assignments,
    COUNT(*) as total_assignments,
    COUNT(DISTINCT ula.location_id) as locations_in_use,
    COUNT(DISTINCT CASE WHEN up.role = 'admin' THEN up.id END) as admin_users,
    COUNT(DISTINCT CASE WHEN up.view_all_locations = true THEN up.id END) as all_location_users
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id;

-- 4. Test the new helper functions
SELECT 
    'Function Test' as section,
    'Testing get_user_effective_locations function' as test_description;

-- Test for a specific user (replace with actual user ID)
SELECT 
    'Sample User Locations' as section,
    gel.*
FROM user_profiles up
CROSS JOIN LATERAL get_user_effective_locations(up.id) gel
WHERE up.is_active = true
LIMIT 10;

-- 5. Show any users without location assignments (excluding admins)
SELECT 
    'Users Without Assignments' as section,
    up.full_name,
    up.email,
    up.role,
    up.view_all_locations
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.is_active = true
    AND ula.user_id IS NULL
    AND up.role != 'admin'
    AND up.view_all_locations != true
ORDER BY up.full_name;
