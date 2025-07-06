-- Update user_profiles table schema to add missing columns
DO $$
DECLARE
    row_count_var INTEGER;
BEGIN
    -- Add missing columns if they don't exist
    
    -- Add first_name column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'first_name') THEN
        ALTER TABLE user_profiles ADD COLUMN first_name TEXT;
        RAISE NOTICE 'Added first_name column';
    END IF;
    
    -- Add last_name column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'last_name') THEN
        ALTER TABLE user_profiles ADD COLUMN last_name TEXT;
        RAISE NOTICE 'Added last_name column';
    END IF;
    
    -- Add full_name column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'full_name') THEN
        ALTER TABLE user_profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE 'Added full_name column';
    END IF;
    
    -- Add location_ids column (JSON array)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'location_ids') THEN
        ALTER TABLE user_profiles ADD COLUMN location_ids JSONB DEFAULT '[]'::jsonb;
        RAISE NOTICE 'Added location_ids column';
    END IF;
    
    -- Add primary_location_id column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'primary_location_id') THEN
        ALTER TABLE user_profiles ADD COLUMN primary_location_id UUID;
        RAISE NOTICE 'Added primary_location_id column';
    END IF;
    
    -- Add current_location_id column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'current_location_id') THEN
        ALTER TABLE user_profiles ADD COLUMN current_location_id UUID;
        RAISE NOTICE 'Added current_location_id column';
    END IF;
    
    -- Add view_all_locations column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'view_all_locations') THEN
        ALTER TABLE user_profiles ADD COLUMN view_all_locations BOOLEAN DEFAULT FALSE;
        RAISE NOTICE 'Added view_all_locations column';
    END IF;
    
    -- Add phone column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'phone') THEN
        ALTER TABLE user_profiles ADD COLUMN phone TEXT;
        RAISE NOTICE 'Added phone column';
    END IF;
    
    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'updated_at') THEN
        ALTER TABLE user_profiles ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
        RAISE NOTICE 'Added updated_at column';
    END IF;
    
    -- Update existing records to set view_all_locations for admin users
    UPDATE user_profiles 
    SET view_all_locations = TRUE 
    WHERE role = 'admin' AND view_all_locations IS NULL;
    
    GET DIAGNOSTICS row_count_var = ROW_COUNT;
    RAISE NOTICE 'Updated % admin users to have view_all_locations = TRUE', row_count_var;
    
    -- Update full_name for existing records that don't have it
    UPDATE user_profiles 
    SET full_name = COALESCE(first_name || ' ' || last_name, email)
    WHERE full_name IS NULL OR full_name = '';
    
    GET DIAGNOSTICS row_count_var = ROW_COUNT;
    RAISE NOTICE 'Updated % users with full_name', row_count_var;
    
    -- Add foreign key constraints if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'user_profiles_primary_location_id_fkey') THEN
        ALTER TABLE user_profiles 
        ADD CONSTRAINT user_profiles_primary_location_id_fkey 
        FOREIGN KEY (primary_location_id) REFERENCES locations(id) ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key constraint for primary_location_id';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'user_profiles_current_location_id_fkey') THEN
        ALTER TABLE user_profiles 
        ADD CONSTRAINT user_profiles_current_location_id_fkey 
        FOREIGN KEY (current_location_id) REFERENCES locations(id) ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key constraint for current_location_id';
    END IF;
    
    RAISE NOTICE 'Schema update completed successfully!';
END $$;
