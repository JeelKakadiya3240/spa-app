-- Add full_name column to user_profiles table if it doesn't exist
-- This script is safe to run multiple times

DO $$ 
BEGIN
    -- Check if full_name column exists, if not add it
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'full_name'
    ) THEN
        -- Add the full_name column
        ALTER TABLE user_profiles 
        ADD COLUMN full_name TEXT;
        
        RAISE NOTICE 'Added full_name column to user_profiles table';
    ELSE
        RAISE NOTICE 'full_name column already exists in user_profiles table';
    END IF;
    
    -- Update existing records to populate full_name from first_name and last_name
    UPDATE user_profiles 
    SET full_name = TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))
    WHERE full_name IS NULL OR full_name = '';
    
    RAISE NOTICE 'Updated existing user profiles with full_name values';
    
END $$;

-- Verify the changes
SELECT 
    id,
    email,
    first_name,
    last_name,
    full_name,
    role,
    location_ids,
    current_location_id,
    view_all_locations,
    is_active
FROM user_profiles 
ORDER BY created_at;
