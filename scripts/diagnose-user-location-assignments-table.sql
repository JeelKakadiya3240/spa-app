-- Diagnose user_location_assignments table structure
-- This script will check if the table exists and what columns it has

DO $$
DECLARE
    rec RECORD;
    table_exists BOOLEAN := FALSE;
    column_exists BOOLEAN := FALSE;
BEGIN
    RAISE NOTICE '=== USER LOCATION ASSIGNMENTS TABLE DIAGNOSIS ===';
    
    -- Check if table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_location_assignments'
    ) INTO table_exists;
    
    IF table_exists THEN
        RAISE NOTICE '✅ Table user_location_assignments exists';
        
        -- Show current table structure
        RAISE NOTICE '';
        RAISE NOTICE '📋 Current table structure:';
        
        FOR rec IN 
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
                rec.column_name, 
                rec.data_type, 
                rec.is_nullable, 
                COALESCE(rec.column_default, 'NULL');
        END LOOP;
        
        -- Check if is_active column exists
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'user_location_assignments'
            AND column_name = 'is_active'
        ) INTO column_exists;
        
        IF column_exists THEN
            RAISE NOTICE '';
            RAISE NOTICE '✅ is_active column already exists';
        ELSE
            RAISE NOTICE '';
            RAISE NOTICE '❌ is_active column is MISSING';
            RAISE NOTICE '📝 Need to add is_active column';
        END IF;
        
        -- Show row count
        EXECUTE 'SELECT COUNT(*) FROM user_location_assignments' INTO rec;
        RAISE NOTICE '';
        RAISE NOTICE '📈 Total rows: %', rec.count;
        
    ELSE
        RAISE NOTICE '❌ Table user_location_assignments does NOT exist';
        RAISE NOTICE '📝 Need to create the table first';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '=== DIAGNOSIS COMPLETE ===';
END $$;

-- Also check related tables for context
SELECT 'RELATED TABLES CHECK' as info;

-- Check user_profiles table
SELECT 
    'user_profiles' as table_name,
    COUNT(*) as row_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_users
FROM user_profiles;

-- Check locations table  
SELECT 
    'locations' as table_name,
    COUNT(*) as row_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_locations
FROM locations;

-- Check if user_profiles has location_ids column (old system)
SELECT 
    'user_profiles.location_ids' as column_check,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'location_ids'
    ) THEN 'EXISTS' ELSE 'MISSING' END as status;
