-- Comprehensive verification of the deactivation tracking system
-- This script provides a complete audit of user and assignment tracking

-- Overall System Health Check
SELECT 
    'System Health Overview' as report_type,
    'Current Status' as category,
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE is_active = true) as active_users,
    COUNT(*) FILTER (WHERE is_active = false) as deactivated_users,
    ROUND(
        (COUNT(*) FILTER (WHERE is_active = true)::DECIMAL / COUNT(*)) * 100, 
        2
    ) as active_percentage
FROM user_profiles;

-- User Profile Tracking Verification
SELECT 
    'User Profile Tracking' as report_type,
    'Deactivation Audit' as detail_type,
    COUNT(*) FILTER (WHERE is_active = false) as total_deactivated,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NOT NULL) as with_deactivation_date,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_by IS NOT NULL) as with_deactivation_actor,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NOT NULL AND deactivated_by IS NOT NULL) as fully_tracked,
    COUNT(*) FILTER (WHERE reactivated_at IS NOT NULL) as reactivation_history
FROM user_profiles;

-- Assignment Tracking Verification
SELECT 
    'Assignment Tracking' as report_type,
    'Assignment Audit' as detail_type,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE is_active = true) as currently_active,
    COUNT(*) FILTER (WHERE is_active = false) as ended_assignments,
    COUNT(*) FILTER (WHERE is_active = false AND assigned_until IS NOT NULL) as properly_ended,
    COUNT(*) FILTER (WHERE assigned_by IS NOT NULL) as with_assignment_actor
FROM user_location_assignments;

-- Data Integrity Checks
SELECT 
    'Data Integrity Check' as report_type,
    'Orphaned assignments (no user profile)' as issue_type,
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
    'Deactivated users with active assignments' as issue_type,
    COUNT(*) as count
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.is_active = false AND ula.is_active = true;

-- Recent Activity Summary (Last 30 Days)
SELECT 
    'Recent Activity (30 Days)' as report_type,
    up.email as user_email,
    up.full_name as user_name,
    up.role,
    up.deactivated_at,
    deactivator.email as deactivated_by_email,
    CASE 
        WHEN up.reactivated_at IS NOT NULL THEN 'Reactivated'
        WHEN up.is_active = false THEN 'Currently Deactivated'
        ELSE 'Active'
    END as current_status
FROM user_profiles up
LEFT JOIN user_profiles deactivator ON up.deactivated_by = deactivator.id
WHERE up.deactivated_at >= now() - interval '30 days'
   OR up.reactivated_at >= now() - interval '30 days'
ORDER BY COALESCE(up.deactivated_at, up.reactivated_at) DESC;

-- Assignment History Audit Trail
SELECT 
    'Assignment Audit Trail' as report_type,
    up.email as user_email,
    l.name as location_name,
    ula.assigned_at,
    ula.assigned_until,
    ula.is_active,
    assigner.email as assigned_by_email,
    CASE 
        WHEN ula.is_active = true THEN 'Currently Active'
        WHEN ula.is_active = false AND ula.assigned_until IS NOT NULL THEN 
            'Ended (' || EXTRACT(days FROM (ula.assigned_until - ula.assigned_at)) || ' days)'
        ELSE 'Status Unknown'
    END as assignment_status
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
LEFT JOIN user_profiles assigner ON ula.assigned_by = assigner.id
ORDER BY ula.assigned_at DESC
LIMIT 15;

-- Location Assignment Statistics
SELECT 
    'Location Statistics' as report_type,
    l.name as location_name,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE ula.is_active = true) as current_active_staff,
    COUNT(*) FILTER (WHERE ula.is_active = false) as historical_assignments,
    COALESCE(
        ROUND(
            AVG(
                CASE 
                    WHEN ula.is_active = false AND ula.assigned_until IS NOT NULL 
                    THEN EXTRACT(days FROM (ula.assigned_until - ula.assigned_at))
                    ELSE NULL
                END
            ), 1
        ), 0
    ) as avg_assignment_duration_days
FROM locations l
LEFT JOIN user_location_assignments ula ON l.id = ula.location_id
WHERE l.is_active = true
GROUP BY l.id, l.name
ORDER BY current_active_staff DESC, total_assignments DESC;

-- User Role Distribution and Activity
SELECT 
    'User Role Analysis' as report_type,
    role,
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE is_active = true) as active_users,
    COUNT(*) FILTER (WHERE is_active = false) as deactivated_users,
    COUNT(*) FILTER (WHERE deactivated_at IS NOT NULL) as with_deactivation_tracking,
    COUNT(*) FILTER (WHERE reactivated_at IS NOT NULL) as with_reactivation_history
FROM user_profiles
GROUP BY role
ORDER BY total_users DESC;

-- System Configuration Verification
SELECT 
    'System Configuration' as report_type,
    'Database Schema' as category,
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name IN ('user_profiles', 'user_location_assignments')
AND column_name IN (
    'is_active', 'deactivated_at', 'deactivated_by', 'reactivated_at', 'reactivated_by',
    'assigned_at', 'assigned_until', 'updated_at'
)
ORDER BY table_name, column_name;

-- Final System Status Summary
SELECT 
    'Final System Status' as report_type,
    'Overall Health' as category,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM user_profiles 
            WHERE is_active = false AND deactivated_at IS NULL
        ) = 0 
        AND (
            SELECT COUNT(*) FROM user_location_assignments 
            WHERE is_active = false AND assigned_until IS NULL
        ) = 0
        AND (
            SELECT COUNT(*) FROM user_profiles up
            JOIN user_location_assignments ula ON up.id = ula.user_id
            WHERE up.is_active = false AND ula.is_active = true
        ) = 0
        THEN '✅ All tracking systems operational - No data integrity issues detected'
        ELSE '⚠️ Some tracking issues detected - Review data integrity checks above'
    END as system_status,
    now() as verification_timestamp;
