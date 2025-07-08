-- Fix deactivated users that don't have deactivation dates
-- This ensures data integrity for historical tracking

DO $$
DECLARE
    user_record RECORD;
    admin_user_id UUID;
    fixed_count INTEGER := 0;
BEGIN
    -- Get an admin user to use as the "deactivated_by" for historical records
    SELECT id INTO admin_user_id
    FROM user_profiles 
    WHERE role = 'admin' 
    AND is_active = true 
    LIMIT 1;
    
    RAISE NOTICE 'Fixing deactivated users without deactivation dates...';
    RAISE NOTICE 'Using admin user ID: % for historical records', admin_user_id;
    
    -- Find and fix deactivated users without deactivation tracking
    FOR user_record IN 
        SELECT id, email, full_name, updated_at
        FROM user_profiles 
        WHERE is_active = false 
        AND deactivated_at IS NULL
    LOOP
        -- Use the user's updated_at as the deactivation date if available
        -- Otherwise use a reasonable historical date
        UPDATE user_profiles 
        SET 
            deactivated_at = COALESCE(user_record.updated_at, '2025-01-01'::timestamp),
            deactivated_by = admin_user_id
        WHERE id = user_record.id;
        
        fixed_count := fixed_count + 1;
        
        RAISE NOTICE 'Fixed deactivation tracking for user: % (%)', 
            user_record.email, user_record.full_name;
    END LOOP;
    
    RAISE NOTICE 'Fixed % deactivated users without deactivation dates', fixed_count;
    
    -- Also fix any inactive location assignments without end dates
    UPDATE user_location_assignments 
    SET assigned_until = COALESCE(
        (SELECT deactivated_at FROM user_profiles WHERE id = user_location_assignments.user_id),
        '2025-01-01'::timestamp
    )
    WHERE is_active = false 
    AND assigned_until IS NULL;
    
    GET DIAGNOSTICS fixed_count = ROW_COUNT;
    RAISE NOTICE 'Fixed % location assignments without end dates', fixed_count;
    
END $$;

-- Verify the fixes
SELECT 
    'Data Integrity After Fix' as report_type,
    'Deactivated users without deactivation date' as issue_type,
    COUNT(*) as count
FROM user_profiles
WHERE is_active = false AND deactivated_at IS NULL

UNION ALL

SELECT 
    'Data Integrity After Fix' as report_type,
    'Inactive assignments without end date' as issue_type,
    COUNT(*) as count
FROM user_location_assignments
WHERE is_active = false AND assigned_until IS NULL;

-- Show summary of all deactivated users
SELECT 
    'Deactivated Users Summary' as report_type,
    email,
    full_name,
    deactivated_at,
    CASE 
        WHEN deactivated_by IS NOT NULL THEN 'Has deactivated_by'
        ELSE 'Missing deactivated_by'
    END as tracking_status
FROM user_profiles
WHERE is_active = false
ORDER BY deactivated_at DESC;
