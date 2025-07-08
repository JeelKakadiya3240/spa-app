-- Fix deactivated users without proper timestamps
-- Ensures all deactivated users have proper audit trail information

DO $$
DECLARE
    admin_user_id UUID;
    updated_user_count INTEGER := 0;
    updated_assignment_count INTEGER := 0;
BEGIN
    RAISE NOTICE '🔧 Starting fix for deactivated users without proper timestamps...';
    
    -- Get an admin user to use as the deactivated_by for historical records
    SELECT id INTO admin_user_id 
    FROM user_profiles 
    WHERE role = 'admin' AND is_active = true 
    LIMIT 1;
    
    IF admin_user_id IS NULL THEN
        RAISE NOTICE '⚠️ No active admin user found - using first available user for historical deactivations';
        SELECT id INTO admin_user_id FROM user_profiles WHERE is_active = true LIMIT 1;
        
        IF admin_user_id IS NULL THEN
            RAISE NOTICE '⚠️ No active users found - using any user for historical tracking';
            SELECT id INTO admin_user_id FROM user_profiles LIMIT 1;
        END IF;
    END IF;
    
    -- Fix deactivated users without deactivation timestamps
    RAISE NOTICE '📝 Fixing deactivated users missing timestamps...';
    
    UPDATE user_profiles 
    SET 
        deactivated_at = COALESCE(deactivated_at, updated_at, created_at),
        deactivated_by = COALESCE(deactivated_by, admin_user_id),
        updated_at = now()
    WHERE is_active = false 
    AND (deactivated_at IS NULL OR deactivated_by IS NULL);
    
    GET DIAGNOSTICS updated_user_count = ROW_COUNT;
    
    IF updated_user_count > 0 THEN
        RAISE NOTICE '✅ Fixed % deactivated users with missing timestamps', updated_user_count;
    ELSE
        RAISE NOTICE '✅ All deactivated users already have proper timestamps';
    END IF;
    
    -- Fix inactive location assignments without end dates
    RAISE NOTICE '📝 Fixing inactive assignments missing end dates...';
    
    UPDATE user_location_assignments 
    SET 
        assigned_until = COALESCE(assigned_until, updated_at, assigned_at),
        updated_at = now()
    WHERE is_active = false AND assigned_until IS NULL;
    
    GET DIAGNOSTICS updated_assignment_count = ROW_COUNT;
    
    IF updated_assignment_count > 0 THEN
        RAISE NOTICE '✅ Fixed % inactive assignments with missing end dates', updated_assignment_count;
    ELSE
        RAISE NOTICE '✅ All inactive assignments already have proper end dates';
    END IF;
    
    -- Ensure consistency: users who are deactivated should not have active assignments
    RAISE NOTICE '🔄 Ensuring consistency between user status and assignments...';
    
    UPDATE user_location_assignments 
    SET 
        is_active = false,
        assigned_until = COALESCE(assigned_until, now()),
        updated_at = now()
    WHERE user_id IN (
        SELECT id FROM user_profiles WHERE is_active = false
    ) AND is_active = true;
    
    GET DIAGNOSTICS updated_assignment_count = ROW_COUNT;
    
    IF updated_assignment_count > 0 THEN
        RAISE NOTICE '✅ Ended % active assignments for deactivated users', updated_assignment_count;
    ELSE
        RAISE NOTICE '✅ No active assignments found for deactivated users';
    END IF;
    
    RAISE NOTICE '🎉 Deactivation timestamp fix completed successfully!';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Fix Summary:';
    RAISE NOTICE '   • Fixed % user deactivation records', updated_user_count;
    RAISE NOTICE '   • Fixed assignment end dates';
    RAISE NOTICE '   • Ensured data consistency';
    
END $$;

-- Verify the fixes were applied correctly
SELECT 
    'Fix Verification Results' as report_type,
    COUNT(*) FILTER (WHERE is_active = false) as total_deactivated_users,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NOT NULL) as users_with_deactivation_date,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_by IS NOT NULL) as users_with_deactivation_tracking,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NULL) as users_missing_deactivation_date,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_by IS NULL) as users_missing_deactivation_tracking
FROM user_profiles;

-- Show assignment fix results
SELECT 
    'Assignment Fix Results' as report_type,
    COUNT(*) FILTER (WHERE is_active = false) as total_inactive_assignments,
    COUNT(*) FILTER (WHERE is_active = false AND assigned_until IS NOT NULL) as assignments_with_end_date,
    COUNT(*) FILTER (WHERE is_active = false AND assigned_until IS NULL) as assignments_missing_end_date
FROM user_location_assignments;

-- Show any remaining data integrity issues
SELECT 
    'Remaining Issues Check' as report_type,
    'Deactivated users with active assignments' as issue_type,
    COUNT(*) as count
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.is_active = false AND ula.is_active = true

UNION ALL

SELECT 
    'Remaining Issues Check' as report_type,
    'Active users with ended assignments marked as active' as issue_type,
    COUNT(*) as count
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE up.is_active = true AND ula.is_active = true AND ula.assigned_until IS NOT NULL;
