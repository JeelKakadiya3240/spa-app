-- Add is_active column to user_profiles table if it doesn't exist
-- This ensures backward compatibility and proper user status tracking

-- Check if the column exists and add it if it doesn't
DO $$
BEGIN
    -- Try to add the column
    BEGIN
        ALTER TABLE user_profiles ADD COLUMN is_active BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added is_active column to user_profiles table';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'is_active column already exists in user_profiles table';
    END;
    
    -- Update any NULL values to true (default active state)
    UPDATE user_profiles 
    SET is_active = true 
    WHERE is_active IS NULL;
    
    RAISE NOTICE 'Updated NULL is_active values to true';
    
    -- Create an index on is_active for better query performance
    BEGIN
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_profiles_is_active 
        ON user_profiles(is_active);
        RAISE NOTICE 'Created index on is_active column';
    EXCEPTION
        WHEN duplicate_table THEN
            RAISE NOTICE 'Index on is_active already exists';
    END;
    
END $$;

-- Verify the column exists and show current status
SELECT 
    'USER STATUS SUMMARY' as section,
    is_active,
    COUNT(*) as user_count
FROM user_profiles 
GROUP BY is_active
ORDER BY is_active DESC;
