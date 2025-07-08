-- Add assigned_until column to track when location assignments end
-- This provides a complete audit trail for user location assignments

DO $$ 
BEGIN
    -- Check if assigned_until column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'assigned_until'
        AND table_schema = 'public'
    ) THEN
        -- Add the column
        ALTER TABLE user_location_assignments 
        ADD COLUMN assigned_until TIMESTAMPTZ;
        
        RAISE NOTICE '✅ Added assigned_until column to user_location_assignments table';
        
        -- Add comment to document the column purpose
        COMMENT ON COLUMN user_location_assignments.assigned_until IS 
        'Timestamp when the location assignment ended. NULL for active assignments.';
        
        -- Update any existing inactive assignments to have an end date
        -- Use the assigned_at timestamp if available, otherwise use assigned_at + 1 day as fallback
        UPDATE user_location_assignments 
        SET assigned_until = COALESCE(assigned_until, assigned_at)
        WHERE is_active = false AND assigned_until IS NULL;
        
        -- Get count of updated records
        GET DIAGNOSTICS updated_count = ROW_COUNT;
        
        IF updated_count > 0 THEN
            RAISE NOTICE '✅ Updated % inactive assignments with missing end dates', updated_count;
        ELSE
            RAISE NOTICE '✅ All inactive assignments already have proper end dates';
        END IF;
        
        -- Create index for better query performance on assignment tracking
        CREATE INDEX IF NOT EXISTS idx_user_location_assignments_assigned_until 
        ON user_location_assignments (assigned_until, is_active);
        
        RAISE NOTICE '✅ Created performance index for assignment tracking';
        
    ELSE
        RAISE NOTICE 'ℹ️ assigned_until column already exists in user_location_assignments table';
    END IF;
    
    -- Ensure we have proper indexes for performance
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_active'
    ) THEN
        CREATE INDEX idx_user_location_assignments_active 
        ON user_location_assignments (user_id, is_active, assigned_at);
        
        RAISE NOTICE '✅ Created performance index for active assignments';
    END IF;
    
    -- Add index for audit queries
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_audit'
    ) THEN
        CREATE INDEX idx_user_location_assignments_audit 
        ON user_location_assignments (assigned_until, is_active);
        
        RAISE NOTICE '✅ Created audit trail index';
    END IF;
    
    -- Verify the column structure
    SELECT 
        column_name,
        data_type,
        is_nullable,
        column_default
    FROM information_schema.columns 
    WHERE table_name = 'user_location_assignments' 
    AND column_name IN ('assigned_at', 'assigned_until', 'is_active', 'updated_at')
    ORDER BY column_name;
    
END $$;

-- Show the current structure and some sample data
SELECT 
    'Column Verification' as report_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments' 
AND column_name IN ('assigned_at', 'assigned_until', 'is_active', 'updated_at')
ORDER BY column_name;

-- Show sample assignment data to verify the column is working
SELECT 
    'Sample Assignment Data' as report_type,
    up.email as user_email,
    l.name as location_name,
    ula.assigned_at,
    ula.assigned_until,
    ula.is_active,
    CASE 
        WHEN ula.is_active = true THEN 'Currently Active'
        WHEN ula.is_active = false AND ula.assigned_until IS NOT NULL THEN 'Properly Ended'
        ELSE 'Missing End Date'
    END as status
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY ula.assigned_at DESC
LIMIT 10;
