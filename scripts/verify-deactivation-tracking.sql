-- Verify deactivation tracking functionality
-- This script checks the deactivation columns and shows recent deactivations

-- Check the structure of user_profiles table
SELECT 
    'User Profiles Structure' as report_type,
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
AND column_name IN ('is_active', 'deactivated_at', 'deactivated_by')
ORDER BY column_name;

-- Check user_location_assignments table structure
SELECT 
    'Location Assignments Structure' as report_type,
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
AND column_name IN ('is_active', 'assigned_at', 'assigned_until')
ORDER BY column_name;

-- Show all users with their activation status
SELECT 
    'All Users Status' as report_type,
    id,
    email,
    full_name,
    role,
    is_active,
    created_at,
    deactivated_at,
    deactivated_by,
    CASE 
        WHEN is_active THEN 'Active'
        ELSE 'Deactivated'
    END as status
FROM user_profiles
ORDER BY is_active DESC, created_at DESC;

-- Show recent deactivations (if any)
SELECT 
    'Recent Deactivations' as report_type,
    up.email,
    up.full_name,
    up.role,
    up.deactivated_at,
    deactivator.email as deactivated_by_email,
    EXTRACT(EPOCH FROM (NOW() - up.deactivated_at))/3600 as hours_since_deactivation
FROM user_profiles up
LEFT JOIN auth.users deactivator ON up.deactivated_by = deactivator.id
WHERE up.is_active = false 
AND up.deactivated_at IS NOT NULL
ORDER BY up.deactivated_at DESC
LIMIT 10;

-- Count users by status
SELECT 
    'User Count Summary' as report_type,
    is_active,
    COUNT(*) as user_count,
    COUNT(*) FILTER (WHERE deactivated_at IS NOT NULL) as with_deactivation_date,
    COUNT(*) FILTER (WHERE deactivated_by IS NOT NULL) as with_deactivated_by
FROM user_profiles
GROUP BY is_active
ORDER BY is_active DESC;

-- Show location assignments for deactivated users (using assigned_until column)
SELECT 
    'Deactivated User Assignments' as report_type,
    up.email,
    up.full_name,
    ula.location_id,
    l.name as location_name,
    ula.assigned_at,
    ula.assigned_until,
    ula.is_active as assignment_active,
    CASE 
        WHEN ula.is_active THEN 'ACTIVE'
        WHEN ula.assigned_until IS NOT NULL THEN 'ENDED WITH DATE'
        ELSE 'ENDED WITHOUT DATE'
    END as assignment_status
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
LEFT JOIN locations l ON ula.location_id = l.id
WHERE up.is_active = false
ORDER BY up.email, ula.assigned_at DESC;

-- Show assignment history summary
SELECT 
    'Assignment Summary' as report_type,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE is_active = true) as active_assignments,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_assignments,
    COUNT(*) FILTER (WHERE assigned_until IS NOT NULL) as assignments_with_end_date
FROM user_location_assignments;

-- Show users with location assignment counts
SELECT 
    'User Assignment Counts' as report_type,
    up.email,
    up.full_name,
    up.is_active as user_active,
    COUNT(ula.id) as total_assignments,
    COUNT(ula.id) FILTER (WHERE ula.is_active = true) as active_assignments,
    COUNT(ula.id) FILTER (WHERE ula.is_active = false) as ended_assignments
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
GROUP BY up.id, up.email, up.full_name, up.is_active
ORDER BY up.is_active DESC, total_assignments DESC;

-- Show all deactivated users with their tracking info
SELECT 
    'Deactivated Users Summary' as report_type,
    up.email,
    up.full_name,
    up.deactivated_at,
    CASE 
        WHEN up.deactivated_by IS NOT NULL THEN 'Has deactivated_by'
        ELSE 'Missing deactivated_by'
    END as tracking_status
FROM user_profiles up
WHERE up.is_active = false
ORDER BY up.deactivated_at DESC;

-- Final verification - check for any data integrity issues
SELECT 
    'Data Integrity Check' as report_type,
    'Users with assignments but no profile' as issue_type,
    COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN user_profiles up ON ula.user_id = up.id
WHERE up.id IS NULL

UNION ALL

SELECT 
    'Data Integrity Check' as report_type,
    'Inactive assignments without end date' as issue_type,
    COUNT(*) as count
FROM user_location_assignments 
WHERE is_active = false AND assigned_until IS NULL

UNION ALL

SELECT 
    'Data Integrity Check' as report_type,
    'Active assignments with end date' as issue_type,
    COUNT(*) as count
FROM user_location_assignments 
WHERE is_active = true AND assigned_until IS NOT NULL

UNION ALL

SELECT 
    'Data Integrity Check' as report_type,
    'Deactivated users without deactivation date' as issue_type,
    COUNT(*) as count
FROM user_profiles 
WHERE is_active = false AND deactivated_at IS NULL;

-- Show recent deactivation activity (last 30 days)
SELECT 
    'Recent Deactivations' as report_type,
    up.email,
    up.full_name,
    up.deactivated_at,
    deactivator.email as deactivated_by_email,
    COUNT(ula.*) as ended_assignments
FROM user_profiles up
LEFT JOIN user_profiles deactivator ON up.deactivated_by = deactivator.id
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id AND ula.is_active = false
WHERE up.is_active = false 
AND up.deactivated_at >= NOW() - INTERVAL '30 days'
GROUP BY up.id, up.email, up.full_name, up.deactivated_at, deactivator.email
ORDER BY up.deactivated_at DESC;

-- Assignment audit trail for recently deactivated users
SELECT 
    'Assignment Audit Trail' as report_type,
    up.email as user_email,
    l.name as location_name,
    ula.assigned_at,
    ula.assigned_until,
    ula.is_active,
    assigner.email as assigned_by_email
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
LEFT JOIN user_profiles assigner ON ula.assigned_by = assigner.id
WHERE up.is_active = false 
AND up.deactivated_at >= NOW() - INTERVAL '30 days'
ORDER BY up.email, ula.assigned_at DESC;
