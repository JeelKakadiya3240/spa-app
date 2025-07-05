-- Comprehensive diagnostic script for user location access issues

-- 1. Check current user profiles and their location settings
SELECT 'Current User Profiles State' as section;
SELECT 
    id,
    email,
    role,
    current_location_id,
    view_all_locations,
    created_at,
    updated_at
FROM public.user_profiles 
ORDER BY role, email;

-- 2. Check user location assignments
SELECT 'User Location Assignments' as section;
SELECT 
    ula.user_id,
    up.email,
    up.role,
    ula.location_id,
    l.name as location_name,
    ula.assigned_at
FROM public.user_location_assignments ula
JOIN public.user_profiles up ON ula.user_id = up.id
JOIN public.locations l ON ula.location_id = l.id
ORDER BY up.email, l.name;

-- 3. Check for orphaned assignments (assignments for admin/office users)
SELECT 'Orphaned Assignments (Admin/Office with location assignments)' as section;
SELECT 
    ula.user_id,
    up.email,
    up.role,
    COUNT(ula.location_id) as assignment_count
FROM public.user_location_assignments ula
JOIN public.user_profiles up ON ula.user_id = up.id
WHERE up.role IN ('admin', 'office')
GROUP BY ula.user_id, up.email, up.role;

-- 4. Check for staff users without assignments
SELECT 'Staff Users Without Location Assignments' as section;
SELECT 
    up.id,
    up.email,
    up.role,
    up.current_location_id,
    up.view_all_locations
FROM public.user_profiles up
LEFT JOIN public.user_location_assignments ula ON up.id = ula.user_id
WHERE up.role IN ('aesthetician', 'consultant')
  AND ula.user_id IS NULL;

-- 5. Check inconsistent view_all_locations settings
SELECT 'Inconsistent view_all_locations Settings' as section;
SELECT 
    id,
    email,
    role,
    view_all_locations,
    CASE 
        WHEN role IN ('admin', 'office') AND view_all_locations != true THEN 'Should be true'
        WHEN role IN ('aesthetician', 'consultant') AND view_all_locations = true THEN 'Should be false'
        ELSE 'Correct'
    END as expected_setting
FROM public.user_profiles
WHERE (role IN ('admin', 'office') AND view_all_locations != true)
   OR (role IN ('aesthetician', 'consultant') AND view_all_locations = true);

-- 6. Check recent user activity related to location changes
SELECT 'Recent Location-Related Activity' as section;
SELECT 
    ua.user_id,
    up.email,
    ua.activity_type,
    ua.activity_description,
    ua.created_at
FROM public.user_activity ua
JOIN public.user_profiles up ON ua.user_id = up.id
WHERE ua.activity_type IN ('role_changed', 'locations_updated', 'location_selected', 'user_created')
ORDER BY ua.created_at DESC
LIMIT 20;

-- 7. Test the get_user_effective_locations function
SELECT 'Testing get_user_effective_locations function' as section;
SELECT 
    up.email,
    up.role,
    public.get_user_effective_locations(up.id) as effective_locations
FROM public.user_profiles up
LIMIT 5;
