-- Comprehensive Locations Table Diagnostic Script
-- This script will check everything related to the locations table

-- 1. Check if locations table exists
SELECT 
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') 
        THEN '✅ locations table EXISTS'
        ELSE '❌ locations table DOES NOT EXIST'
    END as table_existence_check;

-- 2. Show table structure
SELECT 
    'Table Structure:' as info_type,
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'locations'
ORDER BY ordinal_position;

-- 3. Show table constraints
SELECT 
    'Table Constraints:' as info_type,
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_schema = 'public' AND tc.table_name = 'locations';

-- 4. Show indexes
SELECT 
    'Table Indexes:' as info_type,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'locations' AND schemaname = 'public';

-- 5. Count total records (only if table exists)
SELECT 
    'Record Counts:' as info_type,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations')
        THEN (SELECT COUNT(*)::text FROM locations)
        ELSE 'Table does not exist'
    END as total_locations,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations')
        THEN (SELECT COUNT(*)::text FROM locations WHERE is_active = true)
        ELSE 'N/A'
    END as active_locations,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations')
        THEN (SELECT COUNT(*)::text FROM locations WHERE is_active = false)
        ELSE 'N/A'
    END as inactive_locations;

-- 6. Show sample data (first 5 records) - only if table exists
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') THEN
        RAISE NOTICE 'Sample Data Check: Table exists, checking records...';
    ELSE
        RAISE NOTICE 'Sample Data Check: Table does not exist';
    END IF;
END $$;

-- Show actual sample data if table exists
SELECT 
    'Sample Data:' as info_type,
    id,
    name,
    slug,
    city,
    state,
    is_active,
    created_at
FROM locations 
ORDER BY created_at DESC 
LIMIT 5;

-- 7. Check for duplicate slugs (only if table exists)
SELECT 
    'Duplicate Slugs Check:' as info_type,
    slug,
    COUNT(*) as duplicate_count
FROM locations 
GROUP BY slug 
HAVING COUNT(*) > 1;

-- 8. Check RLS (Row Level Security) status - compatible version
SELECT 
    'RLS Status:' as info_type,
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'locations' AND schemaname = 'public';

-- 9. Show RLS policies if they exist
SELECT 
    'RLS Policies:' as info_type,
    policyname,
    permissive,
    roles,
    cmd as command
FROM pg_policies 
WHERE tablename = 'locations';

-- 10. Check table permissions
SELECT 
    'Table Permissions:' as info_type,
    grantee,
    privilege_type,
    is_grantable
FROM information_schema.role_table_grants 
WHERE table_schema = 'public' AND table_name = 'locations'
ORDER BY grantee, privilege_type;

-- 11. Check for data quality issues (only if table exists)
DO $$
DECLARE
    null_names INTEGER := 0;
    null_slugs INTEGER := 0;
    empty_names INTEGER := 0;
    empty_slugs INTEGER := 0;
    table_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'locations'
    ) INTO table_exists;
    
    IF table_exists THEN
        SELECT COUNT(*) INTO null_names FROM locations WHERE name IS NULL;
        SELECT COUNT(*) INTO null_slugs FROM locations WHERE slug IS NULL;
        SELECT COUNT(*) INTO empty_names FROM locations WHERE name = '';
        SELECT COUNT(*) INTO empty_slugs FROM locations WHERE slug = '';
        
        RAISE NOTICE 'Data Quality Check:';
        RAISE NOTICE '  - NULL names: %', null_names;
        RAISE NOTICE '  - NULL slugs: %', null_slugs;
        RAISE NOTICE '  - Empty names: %', empty_names;
        RAISE NOTICE '  - Empty slugs: %', empty_slugs;
    ELSE
        RAISE NOTICE 'Data Quality Check: Cannot check - table does not exist';
    END IF;
END $$;

-- 12. Check related tables existence
SELECT 
    'Related Tables Check:' as info_type,
    'location_treatments' as table_name,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'location_treatments')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status
UNION ALL
SELECT 
    'Related Tables Check:' as info_type,
    'location_addons' as table_name,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'location_addons')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status
UNION ALL
SELECT 
    'Related Tables Check:' as info_type,
    'user_location_assignments' as table_name,
    CASE 
        WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_location_assignments')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status;

-- 13. Database connection info
SELECT 
    'Database Info:' as info_type,
    current_database() as database_name,
    current_user as current_user,
    session_user as session_user,
    current_setting('server_version') as postgres_version;

-- 14. Final diagnostic summary
DO $$
DECLARE
    table_exists BOOLEAN;
    record_count INTEGER := 0;
    active_count INTEGER := 0;
BEGIN
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'locations'
    ) INTO table_exists;
    
    RAISE NOTICE '📊 DIAGNOSTIC SUMMARY:';
    
    IF table_exists THEN
        SELECT COUNT(*) INTO record_count FROM locations;
        SELECT COUNT(*) INTO active_count FROM locations WHERE is_active = true;
        
        RAISE NOTICE '   ✅ Table exists: YES';
        RAISE NOTICE '   📊 Total records: %', record_count;
        RAISE NOTICE '   📊 Active records: %', active_count;
        
        IF record_count = 0 THEN
            RAISE NOTICE '   ⚠️  Status: Table is empty - run create-sample-locations.sql';
        ELSIF active_count = 0 THEN
            RAISE NOTICE '   ⚠️  Status: No active locations found';
        ELSE
            RAISE NOTICE '   ✅ Status: Table looks healthy';
        END IF;
    ELSE
        RAISE NOTICE '   ❌ Table exists: NO';
        RAISE NOTICE '   ❌ Status: Table needs to be created - run fix-locations-table-issues.sql';
    END IF;
END $$;
