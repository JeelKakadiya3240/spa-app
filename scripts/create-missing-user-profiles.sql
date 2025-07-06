-- Create user profiles for auth users that don't have profiles
DO $$
DECLARE
    auth_user RECORD;
    user_count INTEGER := 0;
    created_count INTEGER := 0;
BEGIN
    RAISE NOTICE 'Starting to create missing user profiles...';
    
    -- Get count of auth users
    SELECT COUNT(*) INTO user_count FROM auth.users;
    RAISE NOTICE 'Found % auth users', user_count;
    
    -- Loop through auth users and create profiles for those missing them
    FOR auth_user IN 
        SELECT au.id, au.email, au.raw_user_meta_data, au.created_at
        FROM auth.users au
        LEFT JOIN user_profiles up ON au.id = up.id
        WHERE up.id IS NULL
    LOOP
        INSERT INTO user_profiles (
            id,
            email,
            first_name,
            last_name,
            full_name,
            role,
            is_active,
            view_all_locations,
            location_ids,
            created_at,
            updated_at
        ) VALUES (
            auth_user.id,
            auth_user.email,
            COALESCE((auth_user.raw_user_meta_data->>'first_name'), 
                     SPLIT_PART(auth_user.email, '@', 1)),
            COALESCE((auth_user.raw_user_meta_data->>'last_name'), ''),
            COALESCE((auth_user.raw_user_meta_data->>'first_name') || ' ' || 
                     (auth_user.raw_user_meta_data->>'last_name'),
                     SPLIT_PART(auth_user.email, '@', 1)),
            CASE 
                WHEN auth_user.email LIKE '%admin%' THEN 'admin'
                WHEN auth_user.email LIKE '%office%' THEN 'office'
                WHEN auth_user.email LIKE '%manager%' THEN 'office'
                ELSE 'consultant'
            END,
            TRUE,
            CASE 
                WHEN auth_user.email LIKE '%admin%' THEN TRUE
                WHEN auth_user.email LIKE '%office%' THEN TRUE
                WHEN auth_user.email LIKE '%manager%' THEN TRUE
                ELSE FALSE
            END,
            '[]'::jsonb,
            auth_user.created_at,
            NOW()
        );
        
        created_count := created_count + 1;
        RAISE NOTICE 'Created profile for user: % (role: %)', 
                     auth_user.email, 
                     CASE 
                         WHEN auth_user.email LIKE '%admin%' THEN 'admin'
                         WHEN auth_user.email LIKE '%office%' THEN 'office'
                         WHEN auth_user.email LIKE '%manager%' THEN 'office'
                         ELSE 'consultant'
                     END;
    END LOOP;
    
    RAISE NOTICE 'Created % new user profiles', created_count;
    RAISE NOTICE 'User profile creation completed!';
END $$;
