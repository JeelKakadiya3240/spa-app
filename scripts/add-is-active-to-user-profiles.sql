-- Script to add is_active column to user_profiles table
-- This script is idempotent and can be run multiple times safely

BEGIN;

-- Check if the column already exists
DO $$ 
BEGIN
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE user_profiles 
        ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        
        RAISE NOTICE 'Added is_active column to user_profiles table';
    ELSE
        RAISE NOTICE 'is_active column already exists in user_profiles table';
    END IF;
END $$;

-- Ensure all existing users are marked as active
UPDATE user_profiles 
SET is_active = true 
WHERE is_active IS NULL;

-- Add index for performance on is_active queries
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_active 
ON user_profiles(is_active);

-- Add composite index for role and is_active queries
CREATE INDEX IF NOT EXISTS idx_user_profiles_role_active 
ON user_profiles(role, is_active);

-- Verify the changes
SELECT 
    'user_profiles' as table_name,
    COUNT(*) as total_users,
    COUNT(*) FILTER (WHERE is_active = true) as active_users,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_users,
    COUNT(*) FILTER (WHERE role IN ('aesthetician', 'consultant')) as staff_users,
    COUNT(*) FILTER (WHERE role IN ('aesthetician', 'consultant') AND is_active = true) as active_staff
FROM user_profiles;

-- Show the updated table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
ORDER BY ordinal_position;

COMMIT;
