-- Add is_active column to user_location_assignments table
-- This script will safely add the missing column

DO $$
DECLARE
    table_exists BOOLEAN := FALSE;
    column_exists BOOLEAN := FALSE;
    record_count INTEGER;
BEGIN
    RAISE NOTICE '=== ADDING IS_ACTIVE COLUMN TO USER_LOCATION_ASSIGNMENTS ===';
    
    -- Check if table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_location_assignments'
    ) INTO table_exists;
    
    IF NOT table_exists THEN
        RAISE NOTICE '❌ Table user_location_assignments does not exist';
        RAISE NOTICE '📝 Creating the table first...';
        
        -- Create the table with all necessary columns
        CREATE TABLE user_location_assignments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
            location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
            is_active BOOLEAN NOT NULL DEFAULT true,
            assigned_by UUID REFERENCES user_profiles(id),
            assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(user_id, location_id)
        );
        
        -- Add indexes
        CREATE INDEX idx_user_location_assignments_user_id ON user_location_assignments(user_id);
        CREATE INDEX idx_user_location_assignments_location_id ON user_location_assignments(location_id);
        CREATE INDEX idx_user_location_assignments_active ON user_location_assignments(is_active);
        
        RAISE NOTICE '✅ Created user_location_assignments table with is_active column';
        RAISE NOTICE '✅ Created indexes for performance';
        
        -- Show the created table structure
        DECLARE
            col_rec RECORD;
        BEGIN
            RAISE NOTICE '';
            RAISE NOTICE '📋 Created table structure:';
            FOR col_rec IN 
                SELECT 
                    column_name,
                    data_type,
                    is_nullable,
                    column_default
                FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = 'user_location_assignments'
                ORDER BY ordinal_position
            LOOP
                RAISE NOTICE '  - % | % | Nullable: % | Default: %', 
                    col_rec.column_name, 
                    col_rec.data_type, 
                    col_rec.is_nullable, 
                    COALESCE(col_rec.column_default, 'NULL');
            END LOOP;
        END;
        
        RETURN;
    END IF;
    
    RAISE NOTICE '✅ Table user_location_assignments exists';
    
    -- Check if is_active column already exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'user_location_assignments'
        AND column_name = 'is_active'
    ) INTO column_exists;
    
    IF column_exists THEN
        RAISE NOTICE '✅ is_active column already exists - no action needed';
        
        -- Show current data distribution
        EXECUTE 'SELECT COUNT(*) FROM user_location_assignments' INTO record_count;
        RAISE NOTICE '📊 Total records: %', record_count;
        
        IF record_count > 0 THEN
            DECLARE
                active_count INTEGER;
                inactive_count INTEGER;
            BEGIN
                EXECUTE 'SELECT COUNT(*) FROM user_location_assignments WHERE is_active = true' INTO active_count;
                EXECUTE 'SELECT COUNT(*) FROM user_location_assignments WHERE is_active = false' INTO inactive_count;
                RAISE NOTICE '📊 Active records: %, Inactive records: %', active_count, inactive_count;
            END;
        END IF;
        
    ELSE
        RAISE NOTICE '❌ is_active column does not exist - adding it now';
        
        -- Get current record count before modification
        EXECUTE 'SELECT COUNT(*) FROM user_location_assignments' INTO record_count;
        RAISE NOTICE '📊 Current records before adding column: %', record_count;
        
        -- Add the is_active column with default value true
        ALTER TABLE user_location_assignments 
        ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        
        RAISE NOTICE '✅ Added is_active column with default value true';
        
        -- Create index for better performance
        CREATE INDEX IF NOT EXISTS idx_user_location_assignments_is_active 
        ON user_location_assignments(is_active);
        
        RAISE NOTICE '✅ Created index on is_active column';
        
        -- Verify the column was added successfully
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'user_location_assignments'
            AND column_name = 'is_active'
        ) INTO column_exists;
        
        IF column_exists THEN
            RAISE NOTICE '✅ Column successfully added and verified';
            
            -- Show updated record count and status
            EXECUTE 'SELECT COUNT(*) FROM user_location_assignments' INTO record_count;
            RAISE NOTICE '📊 Total records after adding column: %', record_count;
            
            IF record_count > 0 THEN
                DECLARE
                    active_count INTEGER;
                BEGIN
                    EXECUTE 'SELECT COUNT(*) FROM user_location_assignments WHERE is_active = true' INTO active_count;
                    RAISE NOTICE '📊 All % records set to active (is_active = true)', active_count;
                END;
            END IF;
            
        ELSE
            RAISE NOTICE '❌ Failed to add column - please check for errors';
        END IF;
    END IF;
    
    -- Show final table structure
    RAISE NOTICE '';
    RAISE NOTICE '📋 Final table structure:';
    DECLARE
        col_rec RECORD;
    BEGIN
        FOR col_rec IN 
            SELECT 
                column_name,
                data_type,
                is_nullable,
                column_default
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'user_location_assignments'
            ORDER BY ordinal_position
        LOOP
            RAISE NOTICE '  - % | % | Nullable: % | Default: %', 
                col_rec.column_name, 
                col_rec.data_type, 
                col_rec.is_nullable, 
                COALESCE(col_rec.column_default, 'NULL');
        END LOOP;
    END;
    
    RAISE NOTICE '';
    RAISE NOTICE '=== COLUMN ADDITION COMPLETE ===';
END $$;

-- Show sample data if any exists
DO $$
DECLARE
    record_count INTEGER;
    sample_rec RECORD;
BEGIN
    EXECUTE 'SELECT COUNT(*) FROM user_location_assignments' INTO record_count;
    
    IF record_count > 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE '📋 Sample data (first 5 rows):';
        FOR sample_rec IN 
            SELECT 
                id,
                user_id,
                location_id,
                is_active,
                assigned_at
            FROM user_location_assignments 
            LIMIT 5
        LOOP
            RAISE NOTICE '  ID: % | User: % | Location: % | Active: % | Assigned: %',
                sample_rec.id,
                sample_rec.user_id,
                sample_rec.location_id,
                sample_rec.is_active,
                sample_rec.assigned_at;
        END LOOP;
    ELSE
        RAISE NOTICE '';
        RAISE NOTICE '📋 No data in table yet';
    END IF;
END $$;

-- Final verification queries
SELECT 'FINAL VERIFICATION' as status;

-- Show table exists
SELECT 
    'user_location_assignments' as table_name,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'user_location_assignments'
    ) THEN 'EXISTS' ELSE 'MISSING' END as table_status;

-- Show is_active column exists
SELECT 
    'is_active column' as column_name,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_location_assignments' 
        AND column_name = 'is_active'
    ) THEN 'EXISTS' ELSE 'MISSING' END as column_status;

-- Show current data count
SELECT 
    COUNT(*) as total_records,
    COUNT(*) FILTER (WHERE is_active = true) as active_records,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_records
FROM user_location_assignments;
