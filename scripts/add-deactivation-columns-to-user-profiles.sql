-- Add deactivation tracking columns to user_profiles table
DO $$ 
DECLARE
    column_info RECORD;
BEGIN
    -- Add deactivated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'deactivated_at'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN deactivated_at TIMESTAMPTZ;
        RAISE NOTICE 'Added deactivated_at column to user_profiles';
    ELSE
        RAISE NOTICE 'deactivated_at column already exists in user_profiles';
    END IF;

    -- Add deactivated_by column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'deactivated_by'
    ) THEN
        ALTER TABLE user_profiles ADD COLUMN deactivated_by UUID REFERENCES auth.users(id);
        RAISE NOTICE 'Added deactivated_by column to user_profiles';
    ELSE
        RAISE NOTICE 'deactivated_by column already exists in user_profiles';
    END IF;

    -- Verify the columns were added
    RAISE NOTICE 'Checking user_profiles table structure...';
    FOR column_info IN 
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name IN ('deactivated_at', 'deactivated_by')
        ORDER BY column_name
    LOOP
        RAISE NOTICE 'Column: %, Type: %, Nullable: %', 
            column_info.column_name, 
            column_info.data_type, 
            column_info.is_nullable;
    END LOOP;

END $$;

-- Verify the final table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
ORDER BY ordinal_position;
