-- Fix user_location_assignments table schema issues
-- Add missing columns for proper assignment tracking

DO $$
BEGIN
    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
        
        -- Update existing records to have updated_at = assigned_at
        UPDATE user_location_assignments 
        SET updated_at = COALESCE(assigned_at, now())
        WHERE updated_at IS NULL;
        
        COMMENT ON COLUMN user_location_assignments.updated_at IS 
        'Timestamp when the assignment was last updated';
        
        RAISE NOTICE '✅ Added updated_at column to user_location_assignments';
    ELSE
        RAISE NOTICE 'ℹ️ updated_at column already exists';
    END IF;
    
    -- Ensure assigned_until column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'assigned_until'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN assigned_until TIMESTAMPTZ;
        
        COMMENT ON COLUMN user_location_assignments.assigned_until IS 
        'Timestamp when the assignment ended. NULL for active assignments';
        
        RAISE NOTICE '✅ Added assigned_until column to user_location_assignments';
    ELSE
        RAISE NOTICE 'ℹ️ assigned_until column already exists';
    END IF;
    
    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_user_location_assignments_active 
    ON user_location_assignments (user_id, is_active, assigned_at);
    
    CREATE INDEX IF NOT EXISTS idx_user_location_assignments_audit 
    ON user_location_assignments (assigned_until, is_active);
    
    RAISE NOTICE '✅ Created performance indexes';
    
END $$;

-- Show the updated user_location_assignments structure
SELECT 
    'User Location Assignments Structure' as report_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
AND column_name IN ('assigned_at', 'assigned_until', 'updated_at', 'is_active')
ORDER BY column_name;
