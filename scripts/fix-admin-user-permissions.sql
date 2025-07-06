-- Fix Admin User to have proper all-location access
UPDATE user_profiles 
SET 
    view_all_locations = true,
    updated_at = NOW()
WHERE role = 'admin' AND view_all_locations = false;

-- Remove any specific location assignments for admin users since they should have all access
DELETE FROM user_location_assignments 
WHERE user_id IN (
    SELECT id FROM user_profiles WHERE role = 'admin'
);

-- Verify the changes
SELECT 'ADMIN USERS AFTER FIX' as section;

SELECT 
    up.first_name || ' ' || up.last_name as admin_name,
    up.email,
    up.view_all_locations,
    COUNT(ula.location_id) as specific_locations_assigned,
    CASE 
        WHEN up.view_all_locations = true AND COUNT(ula.location_id) = 0 THEN 'CORRECT - Admin has all location access'
        ELSE 'STILL NEEDS ATTENTION'
    END as status
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.role = 'admin'
GROUP BY up.id, up.first_name, up.last_name, up.email, up.view_all_locations
ORDER BY up.first_name;
