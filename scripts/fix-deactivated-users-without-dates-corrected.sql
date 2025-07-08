-- Fix deactivated users without proper timestamps (corrected version)
-- This version handles the actual database schema properly

DO $$
DECLARE
    admin_user_id UUID;
    updated_count INTEGER := 0;
BEGIN
    RAISE NOTICE '🔧 Fixing deactivated users without proper timestamps...';
    
    -- Get an admin user to use as the deactivated_by for historical records
    SELECT id INTO admin_user_id 
    FROM user_profiles 
    WHERE role = 'admin' AND is_active = true 
    LIMIT 1;
    
    IF admin_user_id IS NULL THEN
        RAISE NOTICE '⚠️ No admin user found - using first available user for historical deactivations';
        SELECT id INTO admin_user_id FROM user_profiles LIMIT 1;
    END IF;
    
    -- Update deactivated users without deactivation timestamps
    UPDATE user_profiles 
    SET 
        deactivated_at = COALESCE(deactivated_at, updated_at, created_at),
        deactivated_by = COALESCE(deactivated_by, admin_user_id),
        updated_at = now()
    WHERE is_active = false 
    AND (deactivated_at IS NULL OR deactivated_by IS NULL);
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    IF updated_count > 0 THEN
        RAISE NOTICE '✅ Fixed % deactivated users with missing timestamps', updated_count;
    ELSE
        RAISE NOTICE '✅ All deactivated users already have proper timestamps';
    END IF;
    
    -- Fix inactive location assignments without end dates (only if updated_at column exists)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' AND column_name = 'updated_at'
    ) THEN
        UPDATE user_location_assignments 
        SET assigned_until = COALESCE(assigned_until, updated_at, assigned_at)
        WHERE is_active = false AND assigned_until IS NULL;
        
        GET DIAGNOSTICS updated_count = ROW_COUNT;
        
        IF updated_count > 0 THEN
            RAISE NOTICE '✅ Fixed % inactive assignments with missing end dates', updated_count;
        ELSE
            RAISE NOTICE '✅ All inactive assignments already have proper end dates';
        END IF;
    ELSE
        -- Fallback if updated_at doesn't exist
        UPDATE user_location_assignments 
        SET assigned_until = COALESCE(assigned_until, assigned_at)
        WHERE is_active = false AND assigned_until IS NULL;
        
        GET DIAGNOSTICS updated_count = ROW_COUNT;
        
        IF updated_count > 0 THEN
            RAISE NOTICE '✅ Fixed % inactive assignments with missing end dates (using assigned_at)', updated_count;
        ELSE
            RAISE NOTICE '✅ All inactive assignments already have proper end dates';
        END IF;
    END IF;
    
    RAISE NOTICE '🎉 Deactivation timestamp fix completed successfully!';
    
END $$;

-- Verify the fixes
SELECT 
    'Fix Verification' as report_type,
    COUNT(*) FILTER (WHERE is_active = false) as total_deactivated_users,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NOT NULL) as users_with_deactivation_date,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_by IS NOT NULL) as users_with_deactivation_tracking,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_at IS NULL) as users_missing_deactivation_date,
    COUNT(*) FILTER (WHERE is_active = false AND deactivated_by IS NULL) as users_missing_deactivation_tracking
FROM user_profiles;
