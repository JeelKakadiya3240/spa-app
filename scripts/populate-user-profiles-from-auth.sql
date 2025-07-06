-- Populate user_profiles table from auth.users
DO $$
DECLARE
    auth_user RECORD;
    created_count INTEGER := 0;
    updated_count INTEGER := 0;
    first_location_id UUID;
BEGIN
    -- Get first location ID if locations exist
    SELECT id INTO first_location_id 
    FROM locations 
    WHERE is_active = TRUE 
    ORDER BY created_at ASC 
    LIMIT 1;
    
    -- Process each auth user
    FOR auth_user IN 
        SELECT 
            au.id,
            au.email,
            au.raw_user_meta_data,
            au.created_at,
            au.updated_at
        FROM auth.users au
        ORDER BY au.created_at ASC
    LOOP
        -- Check if profile already exists
        IF EXISTS (SELECT 1 FROM user_profiles WHERE id = auth_user.id) THEN
            updated_count := updated_count + 1;
        ELSE
            -- Create new profile
            DECLARE
                user_role TEXT := 'consultant';
                user_first_name TEXT;
                user_last_name TEXT;
                user_full_name TEXT;
                user_view_all BOOLEAN := FALSE;
                user_location_ids JSONB := '[]'::jsonb;
            BEGIN
                -- Determine role based on email
                IF auth_user.email ILIKE '%admin%' OR auth_user.email = 'admin@jsospa.com' THEN
                    user_role := 'admin';
                    user_view_all := TRUE;
                ELSIF auth_user.email ILIKE '%office%' OR auth_user.email ILIKE '%manager%' THEN
                    user_role := 'office';
                    user_view_all := TRUE;
                ELSIF auth_user.email ILIKE '%aesthetician%' THEN
                    user_role := 'aesthetician';
                ELSE
                    user_role := 'consultant';
                END IF;
                
                -- Extract names from metadata or email
                IF auth_user.raw_user_meta_data IS NOT NULL THEN
                    user_first_name := COALESCE(
                        auth_user.raw_user_meta_data->>'first_name',
                        auth_user.raw_user_meta_data->>'given_name',
                        SPLIT_PART(auth_user.email, '@', 1)
                    );
                    user_last_name := COALESCE(
                        auth_user.raw_user_meta_data->>'last_name',
                        auth_user.raw_user_meta_data->>'family_name',
                        ''
                    );
                ELSE
                    user_first_name := SPLIT_PART(auth_user.email, '@', 1);
                    user_last_name := '';
                END IF;
                
                -- Create full name
                user_full_name := TRIM(COALESCE(user_first_name, '') || ' ' || COALESCE(user_last_name, ''));
                IF user_full_name = '' OR user_full_name IS NULL THEN
                    user_full_name := auth_user.email;
                END IF;
                
                -- Set location assignments for non-admin users
                IF NOT user_view_all AND first_location_id IS NOT NULL THEN
                    user_location_ids := jsonb_build_array(first_location_id::text);
                END IF;
                
                -- Insert the profile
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
                    primary_location_id,
                    current_location_id,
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
                    user_view_all,
                    user_location_ids,
                    CASE WHEN NOT user_view_all THEN first_location_id ELSE NULL END,
                    CASE WHEN NOT user_view_all THEN first_location_id ELSE NULL END,
                    auth_user.created_at,
                    COALESCE(auth_user.updated_at, auth_user.created_at)
                );
                
                created_count := created_count + 1;
                    
            EXCEPTION WHEN OTHERS THEN
                -- Continue with next user if this one fails
                NULL;
            END;
        END IF;
    END LOOP;
END $$;

-- Return results
SELECT 
    'POPULATION RESULTS' as section,
    'Created: ' || (
        SELECT COUNT(*) FROM user_profiles 
        WHERE created_at >= NOW() - INTERVAL '1 minute'
    )::text || ' profiles' as result;

-- Show all profiles created
SELECT 
    'CREATED PROFILES' as section,
    id::text as profile_id,
    email,
    full_name,
    role,
    is_active::text as active,
    view_all_locations::text as view_all,
    location_ids::text as locations
FROM user_profiles
ORDER BY created_at DESC;
