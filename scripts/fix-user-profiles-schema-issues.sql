-- Fix any potential issues with user_profiles table

-- Ensure all required columns exist with correct types
DO $$ 
BEGIN
    -- Add first_name if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'first_name'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN first_name TEXT;
    END IF;

    -- Add last_name if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'last_name'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN last_name TEXT;
    END IF;

    -- Add current_location_id if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'current_location_id'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN current_location_id UUID REFERENCES locations(id);
    END IF;

    -- Ensure updated_at has a default
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'updated_at'
        AND column_default IS NOT NULL
    ) THEN
        ALTER TABLE user_profiles ALTER COLUMN updated_at SET DEFAULT NOW();
    END IF;

    -- Add reactivated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'reactivated_at'
    ) THEN
        ALTER TABLE user_profiles 
        ADD COLUMN reactivated_at TIMESTAMPTZ;
        
        COMMENT ON COLUMN user_profiles.reactivated_at IS 
        'Timestamp when the user was last reactivated after being deactivated';
        
        RAISE NOTICE '✅ Added reactivated_at column to user_profiles';
    ELSE
        RAISE NOTICE 'ℹ️ reactivated_at column already exists';
    END IF;
    
    -- Add reactivated_by column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'reactivated_by'
    ) THEN
        ALTER TABLE user_profiles 
        ADD COLUMN reactivated_by UUID REFERENCES user_profiles(id);
        
        COMMENT ON COLUMN user_profiles.reactivated_by IS 
        'ID of the user who reactivated this user';
        
        RAISE NOTICE '✅ Added reactivated_by column to user_profiles';
    ELSE
        RAISE NOTICE 'ℹ️ reactivated_by column already exists';
    END IF;
    
    -- Ensure deactivated_at column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'deactivated_at'
    ) THEN
        ALTER TABLE user_profiles 
        ADD COLUMN deactivated_at TIMESTAMPTZ;
        
        COMMENT ON COLUMN user_profiles.deactivated_at IS 
        'Timestamp when the user was deactivated';
        
        RAISE NOTICE '✅ Added deactivated_at column to user_profiles';
    ELSE
        RAISE NOTICE 'ℹ️ deactivated_at column already exists';
    END IF;
    
    -- Ensure deactivated_by column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'deactivated_by'
    ) THEN
        ALTER TABLE user_profiles 
        ADD COLUMN deactivated_by UUID REFERENCES user_profiles(id);
        
        COMMENT ON COLUMN user_profiles.deactivated_by IS 
        'ID of the user who deactivated this user';
        
        RAISE NOTICE '✅ Added deactivated_by column to user_profiles';
    ELSE
        RAISE NOTICE 'ℹ️ deactivated_by column already exists';
    END IF;
    
END $$;

-- Update any existing records that might have null full_name
UPDATE user_profiles 
SET full_name = COALESCE(first_name || ' ' || last_name, email)
WHERE full_name IS NULL OR full_name = '';

-- Ensure full_name is not null
ALTER TABLE user_profiles ALTER COLUMN full_name SET NOT NULL;

-- Create or replace function to automatically update full_name
CREATE OR REPLACE FUNCTION update_user_full_name()
RETURNS TRIGGER AS $$
BEGIN
    -- Update full_name when first_name or last_name changes
    IF TG_OP = 'UPDATE' AND (
        OLD.first_name IS DISTINCT FROM NEW.first_name OR 
        OLD.last_name IS DISTINCT FROM NEW.last_name
    ) THEN
        NEW.full_name := COALESCE(
            TRIM(COALESCE(NEW.first_name, '') || ' ' || COALESCE(NEW.last_name, '')),
            NEW.email
        );
    END IF;
    
    -- Set full_name on insert
    IF TG_OP = 'INSERT' THEN
        NEW.full_name := COALESCE(
            TRIM(COALESCE(NEW.first_name, '') || ' ' || COALESCE(NEW.last_name, '')),
            NEW.email
        );
    END IF;
    
    -- Always update updated_at
    NEW.updated_at := NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS trigger_update_user_full_name ON user_profiles;
CREATE TRIGGER trigger_update_user_full_name
    BEFORE INSERT OR UPDATE ON user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_user_full_name();

-- Verify the schema
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show the updated user_profiles structure
SELECT 
    'User Profiles Structure' as report_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles'
AND column_name IN ('is_active', 'deactivated_at', 'deactivated_by', 'reactivated_at', 'reactivated_by')
ORDER BY column_name;
