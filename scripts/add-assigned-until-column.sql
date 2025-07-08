-- Add assigned_until column to user_location_assignments table
-- This column tracks when a location assignment ends (for audit trail)

-- Check if the column already exists
DO $$
BEGIN
    -- Add assigned_until column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'assigned_until'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN assigned_until TIMESTAMP WITH TIME ZONE;
        
        RAISE NOTICE 'Added assigned_until column to user_location_assignments table';
    ELSE
        RAISE NOTICE 'assigned_until column already exists in user_location_assignments table';
    END IF;
    
    -- Ensure is_active column exists and has proper default
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
        
        RAISE NOTICE 'Added is_active column to user_location_assignments table';
    ELSE
        RAISE NOTICE 'is_active column already exists in user_location_assignments table';
    END IF;
    
    -- Ensure assigned_at column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'assigned_at'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        
        -- Update existing records to have assigned_at = created_at if available
        UPDATE user_location_assignments 
        SET assigned_at = COALESCE(created_at, NOW())
        WHERE assigned_at IS NULL;
        
        RAISE NOTICE 'Added assigned_at column to user_location_assignments table';
    ELSE
        RAISE NOTICE 'assigned_at column already exists in user_location_assignments table';
    END IF;
    
    -- Add assigned_by column for audit trail
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'assigned_by'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN assigned_by UUID REFERENCES auth.users(id);
        
        RAISE NOTICE 'Added assigned_by column to user_location_assignments table';
    ELSE
        RAISE NOTICE 'assigned_by column already exists in user_location_assignments table';
    END IF;
END $$;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_active 
ON user_location_assignments(user_id, is_active) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_user_location_assignments_dates 
ON user_location_assignments(assigned_at, assigned_until);

-- Show the updated table structure
SELECT 
    'Updated Table Structure' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'user_location_assignments'
AND column_name IN ('assigned_at', 'assigned_until', 'is_active', 'assigned_by')
ORDER BY column_name;

-- Show current assignment counts
SELECT 
    'Assignment Counts' as info,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE is_active = true) as active_assignments,
    COUNT(*) FILTER (WHERE is_active = false) as ended_assignments,
    COUNT(*) FILTER (WHERE assigned_until IS NOT NULL) as with_end_date
FROM user_location_assignments;
