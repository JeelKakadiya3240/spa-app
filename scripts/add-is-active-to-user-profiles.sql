-- Add is_active column to user_profiles table
-- This script adds the missing is_active column that the application expects

BEGIN;

-- Add is_active column to user_profiles table
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- Update any existing records to be active by default
UPDATE user_profiles 
SET is_active = true 
WHERE is_active IS NULL;

-- Add comment to document the column
COMMENT ON COLUMN user_profiles.is_active IS 'Indicates whether the user profile is active and can be assigned to locations';

-- Add index for performance on queries filtering by is_active
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_active 
ON user_profiles(is_active);

-- Add index for combined queries on is_active and role
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_active_role 
ON user_profiles(is_active, role);

-- Verify the column was added successfully
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'is_active'
    ) THEN
        RAISE NOTICE 'SUCCESS: is_active column added to user_profiles table';
    ELSE
        RAISE EXCEPTION 'FAILED: is_active column was not added to user_profiles table';
    END IF;
END $$;

COMMIT;

-- Display current structure of user_profiles table
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
ORDER BY ordinal_position;
