-- Verify user profiles setup
DO $$
DECLARE
    total_auth_users INTEGER;
    total_profiles INTEGER;
    missing_profiles INTEGER;
    admin_count INTEGER;
    active_count INTEGER;
    profile_rec RECORD;
BEGIN
    RAISE NOTICE '=== USER PROFILES VERIFICATION ===';
    
    -- Count auth users
    SELECT COUNT(*) INTO total_auth_users FROM auth.users;
    RAISE NOTICE 'Total auth users: %', total_auth_users;
    
    -- Count user profiles
    SELECT COUNT(*) INTO total_profiles FROM user_profiles;
    RAISE NOTICE 'Total user profiles: %', total_profiles;
    
    -- Count missing profiles
    SELECT COUNT(*) INTO missing_profiles 
    FROM auth.users au
    LEFT JOIN user_profiles up ON au.id = up.id
    WHERE up.id IS NULL;
    RAISE NOTICE 'Missing profiles: %', missing_profiles;
    
    -- Count admin users
    SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role = 'admin';
    RAISE NOTICE 'Admin users: %', admin_count;
    
    -- Count active users
    SELECT COUNT(*) INTO active_count FROM user_profiles WHERE is_active = TRUE;
    RAISE NOTICE 'Active users: %', active_count;
    
    RAISE NOTICE '';
    RAISE NOTICE '=== USER PROFILES LIST ===';
    
    -- List all user profiles
    FOR profile_rec IN 
        SELECT id, email, first_name, last_name, full_name, role, is_active, 
               view_all_locations, location_ids, created_at
        FROM user_profiles 
        ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'User: % | Name: % | Role: % | Active: % | All Locations: % | Location IDs: %', 
                     profile_rec.email,
                     COALESCE(profile_rec.full_name, 'No name'),
                     profile_rec.role,
                     profile_rec.is_active,
                     profile_rec.view_all_locations,
                     profile_rec.location_ids;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '=== VERIFICATION COMPLETE ===';
    
    IF missing_profiles = 0 THEN
        RAISE NOTICE '✅ All auth users have profiles!';
    ELSE
        RAISE NOTICE '❌ % auth users are missing profiles', missing_profiles;
    END IF;
END $$;
