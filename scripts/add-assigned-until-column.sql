-- Add assigned_until column to user_location_assignments table
-- This tracks when a location assignment ended

DO $$ 
BEGIN
    -- Check if assigned_until column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'assigned_until'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD COLUMN assigned_until TIMESTAMPTZ;
        
        RAISE NOTICE 'Added assigned_until column to user_location_assignments table';
    ELSE
        RAISE NOTICE 'assigned_until column already exists in user_location_assignments table';
    END IF;
END $$;

-- Update existing inactive assignments to have an end date if they don't have one
UPDATE user_location_assignments 
SET assigned_until = updated_at 
WHERE is_active = false 
AND assigned_until IS NULL 
AND updated_at IS NOT NULL;

-- For records without updated_at, use created_at + 1 day as a fallback
UPDATE user_location_assignments 
SET assigned_until = assigned_at + INTERVAL '1 day'
WHERE is_active = false 
AND assigned_until IS NULL 
AND updated_at IS NULL;

-- Add comment to document the column
COMMENT ON COLUMN user_location_assignments.assigned_until IS 'Timestamp when the location assignment ended (for inactive assignments)';

-- Verify the changes
SELECT 
    'Assignment Summary' as report_type,
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE is_active = true) as active_assignments,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_assignments,
    COUNT(*) FILTER (WHERE assigned_until IS NOT NULL) as assignments_with_end_date
FROM user_location_assignments;
