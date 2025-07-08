-- Comprehensive verification of the deactivation tracking system (corrected version)
-- This script checks all aspects of user and assignment tracking with proper error handling

-- User Profile Tracking Summary
SELECT 
    'User Profile Tracking' as report_type,
    'Summary' as detail_type,
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE is_active = true) as active_users,
    COUNT(*) FILTER (WHERE is_active = false) as deactivated_users,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NOT NULL) as properly_tracked_deactivations,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_by IS NOT NULL) as deactivations_with_actor
FROM user_profiles;

-- Assignment Tracking Summary
SELECT 
    'Assignment Tracking' as report_type,
    'Summary' as detail_type,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE is_active = true) as active_assignments,
    COUNT(*) FILTER (WHERE is_active = false) as ended_assignments,
    COUNT(*) FILTER (WHERE is_active = false AND assigned_until IS NOT NULL) as properly_tracked_endings,
    COUNT(*) FILTER (WHERE assigned_by IS NOT NULL) as assignments_with_creator
FROM user_location_assignments;

-- Data Integrity Checks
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
WHERE is_active = false AND deactivated_at IS NULL

UNION ALL

SELECT 
    'Data Integrity Check' as report_type,
    'Deactivated users without deactivation actor' as issue_type,
    COUNT(*) as count
FROM user_profiles
WHERE is_active = false AND deactivated_by IS NULL;

-- Deactivated Users Summary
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
ORDER BY up.deactivated_at DESC NULLS LAST;

-- Recent deactivation activity (last 30 days)
SELECT 
    'Recent Activity' as report_type,
    up.email as user_email,
    up.full_name as user_name,
    up.role as user_role,
    up.deactivated_at,
    deactivator.email as deactivated_by_email,
    deactivator.full_name as deactivated_by_name
FROM user_profiles up
LEFT JOIN user_profiles deactivator ON up.deactivated_by = deactivator.id
WHERE up.is_active = false 
AND up.deactivated_at >= now() - interval '30 days'
ORDER BY up.deactivated_at DESC;

-- Assignment Audit Trail (recent activity)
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
ORDER BY ula.assigned_at DESC
LIMIT 20;

-- Location assignment duration analysis
SELECT 
    'Assignment Duration Analysis' as report_type,
    l.name as location_name,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE ula.is_active = true) as current_active,
    COUNT(*) FILTER (WHERE ula.is_active = false) as ended_assignments,
    AVG(
        CASE 
            WHEN ula.is_active = false AND ula.assigned_until IS NOT NULL 
            THEN EXTRACT(days FROM (ula.assigned_until - ula.assigned_at))
            ELSE NULL
        END
    )::INTEGER as avg_assignment_duration_days
FROM user_location_assignments ula
JOIN locations l ON ula.location_id = l.id
GROUP BY l.id, l.name
ORDER BY total_assignments DESC;

-- System health summary
SELECT 
    'System Health Summary' as report_type,
    'Overall Status' as category,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM user_profiles WHERE is_active = false AND deactivated_at IS NULL
        ) = 0 
        AND (
            SELECT COUNT(*) FROM user_location_assignments WHERE is_active = false AND assigned_until IS NULL
        ) = 0
        THEN '✅ All tracking systems operational'
        ELSE '⚠️ Some tracking issues detected'
    END as status,
    now() as checked_at;

-- Show current table structures
SELECT 
    'User Profiles Columns' as report_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles'
AND column_name IN ('is_active', 'deactivated_at', 'deactivated_by', 'reactivated_at', 'reactivated_by')
ORDER BY column_name;

SELECT 
    'User Location Assignments Columns' as report_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
AND column_name IN ('assigned_at', 'assigned_until', 'updated_at', 'is_active')
ORDER BY column_name;
