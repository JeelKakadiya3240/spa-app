-- Diagnose current user_location_assignments table structure
-- This will help us understand what columns are available

-- Check table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
ORDER BY ordinal_position;

-- Show sample data
SELECT * FROM user_location_assignments LIMIT 5;

-- Check if we need to add the assigned_until column
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_location_assignments' 
            AND column_name = 'assigned_until'
        ) 
        THEN 'assigned_until column EXISTS'
        ELSE 'assigned_until column MISSING - need to add it'
    END as column_status;
