-- Add is_active column to user_profiles table if it doesn't exist
-- This ensures all users have an active status

BEGIN;

-- Check if the column already exists
DO $$
BEGIN
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN is_active BOOLEAN DEFAULT true;
        
        -- Update existing records to be active by default
        UPDATE user_profiles SET is_active = true WHERE is_active IS NULL;
        
        -- Make the column NOT NULL
        ALTER TABLE user_profiles ALTER COLUMN is_active SET NOT NULL;
        
        RAISE NOTICE 'Added is_active column to user_profiles table';
    ELSE
        RAISE NOTICE 'is_active column already exists in user_profiles table';
    END IF;
END
$$;

-- Ensure all existing users are marked as active if they don't have a status
UPDATE user_profiles 
SET is_active = true 
WHERE is_active IS NULL;

-- Verify the column exists and has data
SELECT 'Column verification:' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' AND column_name = 'is_active';

-- Show current user status distribution
SELECT 'User status distribution:' as info;
SELECT 
    role,
    is_active,
    COUNT(*) as count
FROM user_profiles 
GROUP BY role, is_active 
ORDER BY role, is_active;

COMMIT;
