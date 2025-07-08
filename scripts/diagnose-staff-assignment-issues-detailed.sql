-- Comprehensive diagnosis of staff assignment issues
-- This script will analyze the current state and identify problems

-- Create temporary table to track diagnosis results
CREATE TEMP TABLE IF NOT EXISTS diagnosis_results (
    check_type TEXT,
    item_name TEXT,
    status TEXT,
    details TEXT,
    recommendation TEXT
);

-- Clear any existing results
DELETE FROM diagnosis_results;

DO $$
DECLARE
    rec RECORD;
    table_count INTEGER;
    user_count INTEGER;
    location_count INTEGER;
    assignment_count INTEGER;
    location_ids_type TEXT;
BEGIN
    -- Check if required tables exist
    INSERT INTO diagnosis_results VALUES ('TABLE_CHECK', 'user_profiles', 
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') 
        THEN 'EXISTS' ELSE 'MISSING' END,
        'Core user profiles table',
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') 
        THEN 'OK' ELSE 'Create user_profiles table' END);
    
    INSERT INTO diagnosis_results VALUES ('TABLE_CHECK', 'locations', 
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations') 
        THEN 'EXISTS' ELSE 'MISSING' END,
        'Locations table',
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations') 
        THEN 'OK' ELSE 'Create locations table' END);
    
    INSERT INTO diagnosis_results VALUES ('TABLE_CHECK', 'user_location_assignments', 
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_location_assignments') 
        THEN 'EXISTS' ELSE 'MISSING' END,
        'User location assignments table',
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_location_assignments') 
        THEN 'OK' ELSE 'Create user_location_assignments table' END);
    
    -- Check data counts
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        SELECT COUNT(*) INTO user_count FROM user_profiles;
        INSERT INTO diagnosis_results VALUES ('DATA_COUNT', 'user_profiles', 'INFO', 
            user_count::TEXT || ' users in system', 
            CASE WHEN user_count = 0 THEN 'Add users to system' ELSE 'OK' END);
        
        -- Check location_ids column type and data
        SELECT data_type INTO location_ids_type 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'location_ids';
        
        IF location_ids_type IS NOT NULL THEN
            INSERT INTO diagnosis_results VALUES ('COLUMN_CHECK', 'location_ids', 'EXISTS', 
                'Column type: ' || location_ids_type, 'Analyze data in this column');
            
            -- Count users with location assignments (handle both jsonb and uuid[] types)
            IF location_ids_type = 'jsonb' THEN
                EXECUTE 'SELECT COUNT(*) FROM user_profiles WHERE location_ids IS NOT NULL AND location_ids != ''[]''::jsonb AND jsonb_array_length(location_ids) > 0' INTO assignment_count;
            ELSIF location_ids_type LIKE '%uuid%' THEN
                EXECUTE 'SELECT COUNT(*) FROM user_profiles WHERE location_ids IS NOT NULL AND array_length(location_ids, 1) > 0' INTO assignment_count;
            ELSE
                assignment_count := 0;
            END IF;
            
            INSERT INTO diagnosis_results VALUES ('DATA_ANALYSIS', 'users_with_locations', 'INFO',
                assignment_count::TEXT || ' users have location assignments in location_ids column',
                CASE WHEN assignment_count = 0 THEN 'Migrate or create location assignments' ELSE 'Consider migrating to user_location_assignments table' END);
        ELSE
            INSERT INTO diagnosis_results VALUES ('COLUMN_CHECK', 'location_ids', 'MISSING', 
                'No location_ids column found', 'Create location assignment system');
        END IF;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations') THEN
        SELECT COUNT(*) INTO location_count FROM locations;
        INSERT INTO diagnosis_results VALUES ('DATA_COUNT', 'locations', 'INFO', 
            location_count::TEXT || ' locations in system', 
            CASE WHEN location_count = 0 THEN 'Add locations to system' ELSE 'OK' END);
        
        SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
        INSERT INTO diagnosis_results VALUES ('DATA_COUNT', 'active_locations', 'INFO', 
            location_count::TEXT || ' active locations', 
            CASE WHEN location_count = 0 THEN 'Activate some locations' ELSE 'OK' END);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_location_assignments') THEN
        SELECT COUNT(*) INTO assignment_count FROM user_location_assignments;
        INSERT INTO diagnosis_results VALUES ('DATA_COUNT', 'user_location_assignments', 'INFO', 
            assignment_count::TEXT || ' explicit location assignments', 
            CASE WHEN assignment_count = 0 THEN 'Create location assignments' ELSE 'OK' END);
    END IF;
    
    -- Check for functions
    INSERT INTO diagnosis_results VALUES ('FUNCTION_CHECK', 'get_user_effective_locations', 
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'get_user_effective_locations') 
        THEN 'EXISTS' ELSE 'MISSING' END,
        'Function to get user location access',
        CASE WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'get_user_effective_locations') 
        THEN 'Test function' ELSE 'Create function' END);
    
END $$;

-- Show diagnosis results
SELECT 
    check_type as "Check Type",
    item_name as "Item",
    status as "Status",
    details as "Details",
    recommendation as "Recommendation"
FROM diagnosis_results 
ORDER BY check_type, item_name;

-- Show current user data if table exists
SELECT 
    'USER ANALYSIS' as "Analysis Type",
    up.id as "User ID",
    up.email as "Email",
    up.role as "Role",
    up.is_active as "Active",
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_profiles' AND column_name = 'location_ids') THEN
            COALESCE(up.location_ids::TEXT, 'NULL')
        ELSE 'No location_ids column'
    END as "Location IDs"
FROM user_profiles up
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles')
ORDER BY up.email
LIMIT 10;

-- Show location data if table exists
SELECT 
    'LOCATION ANALYSIS' as "Analysis Type",
    l.id as "Location ID",
    l.name as "Name",
    l.city as "City",
    l.is_active as "Active"
FROM locations l
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations')
ORDER BY l.name
LIMIT 10;

-- Test function if it exists
DO $$
DECLARE
    rec RECORD;
    user_rec RECORD;
    location_count INTEGER;
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'get_user_effective_locations') THEN
        -- Test the function with each user
        FOR user_rec IN 
            SELECT id, email FROM user_profiles 
            WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles')
            LIMIT 5
        LOOP
            BEGIN
                EXECUTE 'SELECT COUNT(*) FROM get_user_effective_locations($1)' INTO location_count USING user_rec.id;
                INSERT INTO diagnosis_results VALUES ('FUNCTION_TEST', user_rec.email, 'SUCCESS', 
                    'User has access to ' || location_count::TEXT || ' locations', 'OK');
            EXCEPTION WHEN OTHERS THEN
                INSERT INTO diagnosis_results VALUES ('FUNCTION_TEST', user_rec.email, 'ERROR', 
                    'Function failed: ' || SQLERRM, 'Fix function or data');
            END;
        END LOOP;
    END IF;
END $$;

-- Show function test results
SELECT 
    'FUNCTION TEST RESULTS' as "Test Type",
    item_name as "User",
    status as "Status",
    details as "Details"
FROM diagnosis_results 
WHERE check_type = 'FUNCTION_TEST'
ORDER BY item_name;

-- Show summary
SELECT 
    'DIAGNOSIS SUMMARY' as "Summary",
    COUNT(CASE WHEN status = 'ERROR' OR status = 'MISSING' THEN 1 END) as "Critical Issues Found"
FROM diagnosis_results;

-- Clean up
DROP TABLE diagnosis_results;
