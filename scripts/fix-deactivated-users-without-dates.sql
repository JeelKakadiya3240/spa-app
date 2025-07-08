-- Fix deactivated users that don't have proper deactivation tracking
-- This ensures all inactive users have deactivation timestamps

DO $$
DECLARE
    admin_user_id UUID;
    fixed_count INTEGER := 0;
BEGIN
    -- Get an admin user to attribute the historical deactivations to
    SELECT id INTO admin_user_id 
    FROM user_profiles 
    WHERE role = 'admin' AND is_active = true 
    LIMIT 1;
    
    -- If no admin user found, create a system placeholder
    IF admin_user_id IS NULL THEN
        RAISE NOTICE 'No active admin found, using system attribution';
    END IF;
    
    -- Fix users that are inactive but don't have deactivation tracking
    UPDATE user_profiles 
    SET 
        deactivated_at = COALESCE(updated_at, created_at),
        deactivated_by = admin_user_id,
        updated_at = NOW()
    WHERE is_active = false 
    AND deactivated_at IS NULL;
    
    GET DIAGNOSTICS fixed_count = ROW_COUNT;
    
    RAISE NOTICE 'Fixed % deactivated users without proper tracking', fixed_count;
    
    -- Also ensure their location assignments are properly ended
    UPDATE user_location_assignments 
    SET 
        is_active = false,
        assigned_until = COALESCE(
            (SELECT deactivated_at FROM user_profiles WHERE id = user_location_assignments.user_id),
            NOW()
        )
    WHERE user_id IN (
        SELECT id FROM user_profiles WHERE is_active = false
    )
    AND is_active = true;
    
    GET DIAGNOSTICS fixed_count = ROW_COUNT;
    
    RAISE NOTICE 'Fixed % active location assignments for deactivated users', fixed_count;
    
END $$;

-- Verify the fix
SELECT 
    'Data Integrity Check' as report_type,
    'Deactivated users without deactivation date' as issue_type,
    COUNT(*) as count
FROM user_profiles 
WHERE is_active = false AND deactivated_at IS NULL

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
    'Users with assignments but no profile' as issue_type,
    COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN user_profiles up ON ula.user_id = up.id
WHERE up.id IS NULL;
