-- Verify user profiles setup
DO $$
DECLARE
    rec RECORD;
    total_users INTEGER;
    total_auth_users INTEGER;
    admin_users INTEGER;
BEGIN
    RAISE NOTICE '=== USER PROFILES VERIFICATION ===';
    
    -- Count auth users
    SELECT COUNT(*) INTO total_auth_users FROM auth.users;
    RAISE NOTICE '👥 Total auth users: %', total_auth_users;
    
    -- Count user profiles
    SELECT COUNT(*) INTO total_users FROM user_profiles;
    RAISE NOTICE '👤 Total user profiles: %', total_users;
    
    -- Count admin users
    SELECT COUNT(*) INTO admin_users FROM user_profiles WHERE role = 'admin';
    RAISE NOTICE '👑 Admin users: %', admin_users;
    
    -- Show all users
    RAISE NOTICE '📋 All user profiles:';
    FOR rec IN 
        SELECT id, email, first_name, last_name, full_name, role, is_active, view_all_locations
        FROM user_profiles 
        ORDER BY created_at DESC
    LOOP
        RAISE NOTICE '  - %: % (%) - Active: %, All Locations: %', 
            rec.full_name, rec.email, rec.role, rec.is_active, rec.view_all_locations;
    END LOOP;
    
    -- Check for orphaned auth users
    FOR rec IN 
        SELECT au.id, au.email
        FROM auth.users au
        LEFT JOIN user_profiles up ON au.id = up.id
        WHERE up.id IS NULL
        LIMIT 3
    LOOP
        RAISE NOTICE '⚠️ Auth user without profile: %', rec.email;
    END LOOP;
    
    RAISE NOTICE '=== VERIFICATION COMPLETE ===';
END $$;
