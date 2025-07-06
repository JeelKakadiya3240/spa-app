-- Create missing user profiles for auth users
DO $$
DECLARE
    auth_user RECORD;
    profile_count INTEGER := 0;
    user_role TEXT;
    user_first_name TEXT;
    user_last_name TEXT;
    user_full_name TEXT;
BEGIN
    RAISE NOTICE '=== CREATING MISSING USER PROFILES ===';
    
    -- Loop through auth users that don't have profiles
    FOR auth_user IN 
        SELECT au.id, au.email, au.created_at, au.raw_user_meta_data
        FROM auth.users au
        LEFT JOIN user_profiles up ON au.id = up.id
        WHERE up.id IS NULL
    LOOP
        -- Determine role based on email or default to 'office'
        IF auth_user.email LIKE '%admin%' OR auth_user.email = 'admin@jsospa.com' THEN
            user_role := 'admin';
        ELSIF auth_user.email LIKE '%manager%' THEN
            user_role := 'office';
        ELSIF auth_user.email LIKE '%aesthetician%' THEN
            user_role := 'aesthetician';
        ELSIF auth_user.email LIKE '%consultant%' THEN
            user_role := 'consultant';
        ELSE
            user_role := 'office'; -- Default role
        END IF;
        
        -- Extract names from metadata if available
        user_first_name := COALESCE(
            auth_user.raw_user_meta_data->>'first_name',
            auth_user.raw_user_meta_data->>'firstName',
            split_part(auth_user.email, '@', 1)
        );
        
        user_last_name := COALESCE(
            auth_user.raw_user_meta_data->>'last_name',
            auth_user.raw_user_meta_data->>'lastName',
            'User'
        );
        
        user_full_name := user_first_name || ' ' || user_last_name;
        
        -- Insert user profile
        INSERT INTO user_profiles (
            id,
            email,
            first_name,
            last_name,
            full_name,
            role,
            is_active,
            location_ids,
            view_all_locations,
            created_at,
            updated_at
        ) VALUES (
            auth_user.id,
            auth_user.email,
            user_first_name,
            user_last_name,
            user_full_name,
            user_role,
            TRUE,
            '[]'::jsonb,
            (user_role = 'admin'),
            auth_user.created_at,
            NOW()
        );
        
        profile_count := profile_count + 1;
        
        RAISE NOTICE '✅ Created profile for: % (%, %)', 
            auth_user.email, user_role, user_full_name;
    END LOOP;
    
    RAISE NOTICE '📊 Created % user profiles', profile_count;
    
    -- Show final count
    SELECT COUNT(*) INTO profile_count FROM user_profiles;
    RAISE NOTICE '📊 Total user profiles now: %', profile_count;
    
    RAISE NOTICE '=== PROFILE CREATION COMPLETE ===';
END $$;
