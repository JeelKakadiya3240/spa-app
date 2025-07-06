-- Diagnose user_profiles table structure and data (safe version)
DO $$
DECLARE
    rec RECORD;
    user_count INTEGER;
    has_full_name BOOLEAN := FALSE;
    has_first_name BOOLEAN := FALSE;
    has_last_name BOOLEAN := FALSE;
    has_location_ids BOOLEAN := FALSE;
    has_view_all_locations BOOLEAN := FALSE;
    has_primary_location_id BOOLEAN := FALSE;
BEGIN
    RAISE NOTICE '=== USER PROFILES TABLE DIAGNOSIS ===';
    
    -- Check if table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        RAISE NOTICE '✅ user_profiles table exists';
        
        -- Check which columns exist
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'full_name'
        ) INTO has_full_name;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'first_name'
        ) INTO has_first_name;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'last_name'
        ) INTO has_last_name;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'location_ids'
        ) INTO has_location_ids;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'view_all_locations'
        ) INTO has_view_all_locations;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'primary_location_id'
        ) INTO has_primary_location_id;
        
        -- Show table structure
        RAISE NOTICE '📋 Table structure:';
        FOR rec IN 
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'user_profiles' 
            ORDER BY ordinal_position
        LOOP
            RAISE NOTICE '  - %: % (nullable: %, default: %)', 
                rec.column_name, rec.data_type, rec.is_nullable, COALESCE(rec.column_default, 'none');
        END LOOP;
        
        -- Show column existence status
        RAISE NOTICE '🔍 Column existence check:';
        RAISE NOTICE '  - full_name: %', CASE WHEN has_full_name THEN '✅ EXISTS' ELSE '❌ MISSING' END;
        RAISE NOTICE '  - first_name: %', CASE WHEN has_first_name THEN '✅ EXISTS' ELSE '❌ MISSING' END;
        RAISE NOTICE '  - last_name: %', CASE WHEN has_last_name THEN '✅ EXISTS' ELSE '❌ MISSING' END;
        RAISE NOTICE '  - location_ids: %', CASE WHEN has_location_ids THEN '✅ EXISTS' ELSE '❌ MISSING' END;
        RAISE NOTICE '  - view_all_locations: %', CASE WHEN has_view_all_locations THEN '✅ EXISTS' ELSE '❌ MISSING' END;
        RAISE NOTICE '  - primary_location_id: %', CASE WHEN has_primary_location_id THEN '✅ EXISTS' ELSE '❌ MISSING' END;
        
        -- Count total records
        SELECT COUNT(*) INTO user_count FROM user_profiles;
        RAISE NOTICE '📊 Total records: %', user_count;
        
        -- Show sample data (only with existing columns)
        RAISE NOTICE '📄 Sample records:';
        FOR rec IN 
            SELECT id, email, role, is_active, created_at
            FROM user_profiles 
            ORDER BY created_at DESC 
            LIMIT 5
        LOOP
            RAISE NOTICE '  - ID: %, Email: %, Role: %, Active: %, Created: %', 
                rec.id, rec.email, rec.role, rec.is_active, rec.created_at;
        END LOOP;
        
        -- Check for auth users without profiles
        RAISE NOTICE '🔍 Checking auth.users vs user_profiles:';
        FOR rec IN 
            SELECT au.id, au.email, au.created_at
            FROM auth.users au
            LEFT JOIN user_profiles up ON au.id = up.id
            WHERE up.id IS NULL
            LIMIT 5
        LOOP
            RAISE NOTICE '  - Auth user without profile: ID: %, Email: %, Created: %', 
                rec.id, rec.email, rec.created_at;
        END LOOP;
        
    ELSE
        RAISE NOTICE '❌ user_profiles table does not exist';
    END IF;
    
    RAISE NOTICE '=== END DIAGNOSIS ===';
END $$;
