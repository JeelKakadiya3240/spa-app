-- Comprehensive System Test Runner
-- This script tests all major components and reports their status

-- Test 1: Check user profiles relationship
DO $$
DECLARE
    constraint_count INTEGER;
    orphaned_assignments INTEGER;
BEGIN
    -- Check foreign key constraints exist
    SELECT COUNT(*) INTO constraint_count
    FROM information_schema.table_constraints 
    WHERE table_name = 'user_location_assignments' 
      AND constraint_type = 'FOREIGN KEY';
    
    -- Check for orphaned records
    SELECT COUNT(*) INTO orphaned_assignments
    FROM user_location_assignments ula
    LEFT JOIN user_profiles up ON ula.user_id = up.id
    LEFT JOIN locations l ON ula.location_id = l.id
    WHERE up.id IS NULL OR l.id IS NULL;
    
    RAISE NOTICE 'TEST 1 - User Profiles Relationship:';
    RAISE NOTICE '   Foreign Key Constraints: %', constraint_count;
    RAISE NOTICE '   Orphaned Records: %', orphaned_assignments;
    
    IF constraint_count >= 2 AND orphaned_assignments = 0 THEN
        RAISE NOTICE '   STATUS: PASSED';
    ELSE
        RAISE NOTICE '   STATUS: FAILED';
    END IF;
END $$;

-- Test 2: Check feature flags system
DO $$
DECLARE
    table_exists BOOLEAN;
    flag_count INTEGER;
    function_exists BOOLEAN;
BEGIN
    -- Check if feature_flags table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'feature_flags'
    ) INTO table_exists;
    
    -- Count feature flags if table exists
    IF table_exists THEN
        SELECT COUNT(*) INTO flag_count FROM feature_flags WHERE is_active = true;
    ELSE
        flag_count := 0;
    END IF;
    
    -- Check if function exists
    SELECT EXISTS (
        SELECT FROM information_schema.routines 
        WHERE routine_schema = 'public' AND routine_name = 'is_feature_enabled'
    ) INTO function_exists;
    
    RAISE NOTICE 'TEST 2 - Feature Flags System:';
    RAISE NOTICE '   Table Exists: %', table_exists;
    RAISE NOTICE '   Active Flags: %', flag_count;
    RAISE NOTICE '   Function Exists: %', function_exists;
    
    IF table_exists AND flag_count >= 5 AND function_exists THEN
        RAISE NOTICE '   STATUS: PASSED';
    ELSE
        RAISE NOTICE '   STATUS: FAILED - Need to run create-feature-flags-table.sql';
    END IF;
END $$;

-- Test 3: Check core tables structure
DO $$
DECLARE
    current_table TEXT;
    table_count INTEGER := 0;
    missing_tables TEXT[] := '{}';
    required_tables TEXT[] := ARRAY[
        'user_profiles', 'locations', 'treatments', 'rooms', 'equipment',
        'room_bookings', 'appointments', 'treatment_categories', 'products'
    ];
BEGIN
    RAISE NOTICE 'TEST 3 - Core Tables Structure:';
    
    FOREACH current_table IN ARRAY required_tables
    LOOP
        IF EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = current_table
        ) THEN
            table_count := table_count + 1;
            RAISE NOTICE '   % EXISTS', current_table;
        ELSE
            missing_tables := array_append(missing_tables, current_table);
            RAISE NOTICE '   % MISSING', current_table;
        END IF;
    END LOOP;
    
    RAISE NOTICE '   Tables Found: %/%', table_count, array_length(required_tables, 1);
    
    IF table_count = array_length(required_tables, 1) THEN
        RAISE NOTICE '   STATUS: PASSED';
    ELSE
        RAISE NOTICE '   STATUS: PARTIAL - Missing: %', array_to_string(missing_tables, ', ');
    END IF;
END $$;

-- Test 4: Check sample data
DO $$
DECLARE
    user_count INTEGER;
    location_count INTEGER;
    treatment_count INTEGER;
    room_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM user_profiles WHERE is_active = true;
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    
    -- Check treatments table exists before counting
    IF EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'treatments'
    ) THEN
        SELECT COUNT(*) INTO treatment_count FROM treatments WHERE is_active = true;
    ELSE
        treatment_count := 0;
    END IF;
    
    -- Check rooms table exists before counting
    IF EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'rooms'
    ) THEN
        SELECT COUNT(*) INTO room_count FROM rooms WHERE is_active = true;
    ELSE
        room_count := 0;
    END IF;
    
    RAISE NOTICE 'TEST 4 - Sample Data:';
    RAISE NOTICE '   Active Users: %', user_count;
    RAISE NOTICE '   Active Locations: %', location_count;
    RAISE NOTICE '   Active Treatments: %', treatment_count;
    RAISE NOTICE '   Active Rooms: %', room_count;
    
    IF user_count > 0 AND location_count > 0 THEN
        RAISE NOTICE '   STATUS: PASSED';
    ELSE
        RAISE NOTICE '   STATUS: FAILED - Need sample data';
    END IF;
END $$;

-- Summary
DO $$
BEGIN
    RAISE NOTICE 'SYSTEM TEST SUMMARY COMPLETE';
    RAISE NOTICE 'Next steps if any tests failed:';
    RAISE NOTICE '1. Run: scripts/create-feature-flags-table.sql';
    RAISE NOTICE '2. Check API endpoints: /api/system/health';
    RAISE NOTICE '3. Run system audit: /system-audit';
END $$;
