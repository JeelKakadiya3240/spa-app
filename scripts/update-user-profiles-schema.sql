-- Update user_profiles table schema to add missing columns
DO $$
DECLARE
    rec RECORD;
BEGIN
    RAISE NOTICE '=== UPDATING USER PROFILES SCHEMA ===';
    
    -- Add missing columns if they don't exist
    
    -- Add first_name column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'first_name'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN first_name TEXT;
        RAISE NOTICE '✅ Added first_name column';
    ELSE
        RAISE NOTICE '⏭️ first_name column already exists';
    END IF;
    
    -- Add last_name column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'last_name'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN last_name TEXT;
        RAISE NOTICE '✅ Added last_name column';
    ELSE
        RAISE NOTICE '⏭️ last_name column already exists';
    END IF;
    
    -- Add full_name column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'full_name'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE '✅ Added full_name column';
    ELSE
        RAISE NOTICE '⏭️ full_name column already exists';
    END IF;
    
    -- Add location_ids column (JSON array)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'location_ids'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN location_ids JSONB DEFAULT '[]'::jsonb;
        RAISE NOTICE '✅ Added location_ids column';
    ELSE
        RAISE NOTICE '⏭️ location_ids column already exists';
    END IF;
    
    -- Add primary_location_id column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'primary_location_id'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN primary_location_id UUID REFERENCES locations(id);
        RAISE NOTICE '✅ Added primary_location_id column';
    ELSE
        RAISE NOTICE '⏭️ primary_location_id column already exists';
    END IF;
    
    -- Add current_location_id column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'current_location_id'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN current_location_id UUID REFERENCES locations(id);
        RAISE NOTICE '✅ Added current_location_id column';
    ELSE
        RAISE NOTICE '⏭️ current_location_id column already exists';
    END IF;
    
    -- Add view_all_locations column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'view_all_locations'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN view_all_locations BOOLEAN DEFAULT FALSE;
        RAISE NOTICE '✅ Added view_all_locations column';
    ELSE
        RAISE NOTICE '⏭️ view_all_locations column already exists';
    END IF;
    
    -- Add phone column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'phone'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN phone TEXT;
        RAISE NOTICE '✅ Added phone column';
    ELSE
        RAISE NOTICE '⏭️ phone column already exists';
    END IF;
    
    -- Update existing admin users to have view_all_locations = true
    UPDATE user_profiles 
    SET view_all_locations = TRUE 
    WHERE role = 'admin' AND (view_all_locations IS NULL OR view_all_locations = FALSE);
    
    GET DIAGNOSTICS rec = ROW_COUNT;
    RAISE NOTICE '✅ Updated % admin users to have view_all_locations = true', rec;
    
    -- Update full_name for existing users if it's empty
    UPDATE user_profiles 
    SET full_name = COALESCE(first_name || ' ' || last_name, email)
    WHERE full_name IS NULL OR full_name = '';
    
    GET DIAGNOSTICS rec = ROW_COUNT;
    RAISE NOTICE '✅ Updated full_name for % existing users', rec;
    
    RAISE NOTICE '=== SCHEMA UPDATE COMPLETE ===';
END $$;
