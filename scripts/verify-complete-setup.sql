-- Comprehensive verification of the complete setup
DO $$
DECLARE
    auth_count INTEGER;
    profile_count INTEGER;
    location_count INTEGER;
    admin_count INTEGER;
    active_count INTEGER;
    rec RECORD;
BEGIN
    RAISE NOTICE '=== COMPLETE SETUP VERIFICATION ===';
    
    -- Count everything
    SELECT COUNT(*) INTO auth_count FROM auth.users;
    SELECT COUNT(*) INTO profile_count FROM user_profiles;
    SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role = 'admin';
    SELECT COUNT(*) INTO active_count FROM user_profiles WHERE is_active = TRUE;
    
    -- Check if locations table exists and count
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'locations') THEN
        SELECT COUNT(*) INTO location_count FROM locations;
    ELSE
        location_count := 0;
    END IF;
    
    RAISE NOTICE 'VERIFICATION SUMMARY';
    RAISE NOTICE 'Auth Users: %', auth_count;
    RAISE NOTICE 'User Profiles: %', profile_count;
    RAISE NOTICE 'Admin Users: %', admin_count;
    RAISE NOTICE 'Active Users: %', active_count;
    RAISE NOTICE 'Locations: %', location_count;
    
    -- Check for missing profiles
    RAISE NOTICE 'MISSING PROFILES';
    FOR rec IN 
        SELECT au.id, au.email
        FROM auth.users au
        LEFT JOIN user_profiles up ON au.id = up.id
        WHERE up.id IS NULL
    LOOP
        RAISE NOTICE '  - % (%)', rec.email, rec.id;
    END LOOP;
    
    -- Show all profiles with details
    RAISE NOTICE 'ALL USER PROFILES';
    FOR rec IN 
        SELECT 
            up.id,
            up.email,
            COALESCE(up.full_name, 'NULL') as full_name,
            up.role,
            up.is_active::text as active,
            up.view_all_locations::text as view_all,
            COALESCE(up.location_ids::text, 'NULL') as locations,
            COALESCE(up.primary_location_id::text, 'NULL') as primary_location,
            COALESCE(up.current_location_id::text, 'NULL') as current_location
        FROM user_profiles up
        ORDER BY up.role, up.full_name
    LOOP
        RAISE NOTICE '👤 % | % | % | Role: % | Active: % | View All: % | Locations: % | Primary: % | Current: %', 
            rec.full_name,
            rec.email,
            rec.id,
            rec.role,
            rec.active,
            rec.view_all,
            rec.locations,
            rec.primary_location,
            rec.current_location;
    END LOOP;
    
    -- Check table structure
    RAISE NOTICE '=== TABLE STRUCTURE CHECK ===';
    FOR rec IN 
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        ORDER BY ordinal_position
    LOOP
        RAISE NOTICE 'Column: % (%)', rec.column_name, rec.data_type;
    END LOOP;
    
    -- Final verification status
    RAISE NOTICE 'VERIFICATION STATUS';
    IF auth_count = profile_count AND profile_count > 0 THEN
        RAISE NOTICE '✅ PASSED - All systems ready!';
    ELSE
        RAISE NOTICE '❌ FAILED - Issues detected';
    END IF;
    
    RAISE NOTICE '=== VERIFICATION COMPLETE ===';
END $$;
