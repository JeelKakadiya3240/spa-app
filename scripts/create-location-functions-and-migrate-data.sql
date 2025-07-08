-- Create Location Functions and Migrate Data
-- This script creates the necessary database functions and migrates existing data

DO $$
DECLARE
    migration_count INTEGER := 0;
    user_rec RECORD;
    location_rec RECORD;
    location_ids_data JSONB;
    location_id_text TEXT;
    location_uuid UUID;
BEGIN
    RAISE NOTICE '🔄 Starting location functions creation and data migration...';
    
    -- Step 1: Create get_user_effective_locations function
    RAISE NOTICE '📝 Creating get_user_effective_locations function...';
    
    DROP FUNCTION IF EXISTS get_user_effective_locations(UUID);
    
    CREATE OR REPLACE FUNCTION get_user_effective_locations(target_user_id UUID)
    RETURNS TABLE(
        id UUID,
        name TEXT,
        city TEXT,
        state TEXT
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            l.id,
            l.name,
            l.city,
            l.state
        FROM locations l
        INNER JOIN user_location_assignments ula ON l.id = ula.location_id
        WHERE ula.user_id = target_user_id 
        AND ula.is_active = true
        AND l.is_active = true
        ORDER BY l.name;
    END;
    $func$ LANGUAGE plpgsql;
    
    RAISE NOTICE '✅ get_user_effective_locations function created successfully';
    
    -- Step 2: Create get_location_stats function
    RAISE NOTICE '📝 Creating get_location_stats function...';
    
    DROP FUNCTION IF EXISTS get_location_stats(UUID);
    
    CREATE OR REPLACE FUNCTION get_location_stats(target_location_id UUID)
    RETURNS TABLE(
        totaltreaments BIGINT,
        activetreaments BIGINT,
        totalstaff BIGINT,
        activestaff BIGINT
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            COALESCE(
                (SELECT COUNT(*) 
                 FROM location_treatments lt 
                 WHERE lt.location_id = target_location_id), 0
            ) as totaltreaments,
            COALESCE(
                (SELECT COUNT(*) 
                 FROM location_treatments lt 
                 WHERE lt.location_id = target_location_id 
                 AND lt.is_active = true), 0
            ) as activetreaments,
            COALESCE(
                (SELECT COUNT(*) 
                 FROM user_location_assignments ula 
                 WHERE ula.location_id = target_location_id), 0
            ) as totalstaff,
            COALESCE(
                (SELECT COUNT(*) 
                 FROM user_location_assignments ula 
                 INNER JOIN user_profiles up ON ula.user_id = up.id
                 WHERE ula.location_id = target_location_id 
                 AND ula.is_active = true 
                 AND up.is_active = true), 0
            ) as activestaff;
    END;
    $func$ LANGUAGE plpgsql;
    
    RAISE NOTICE '✅ get_location_stats function created successfully';
    
    -- Step 3: Check current assignment count
    SELECT COUNT(*) INTO migration_count FROM user_location_assignments;
    RAISE NOTICE '📊 Current user_location_assignments count: %', migration_count;
    
    -- Step 4: Migrate data from user_profiles.location_ids if needed
    IF migration_count < 5 THEN
        RAISE NOTICE '🔄 Starting data migration from user_profiles.location_ids...';
        
        FOR user_rec IN 
            SELECT id, email, role, location_ids 
            FROM user_profiles 
            WHERE is_active = true 
            ORDER BY email
        LOOP
            RAISE NOTICE '👤 Processing user: % (role: %)', user_rec.email, user_rec.role;
            
            -- Handle location_ids migration
            IF user_rec.location_ids IS NOT NULL THEN
                BEGIN
                    -- Try to parse as JSONB array
                    location_ids_data := user_rec.location_ids;
                    
                    IF jsonb_typeof(location_ids_data) = 'array' THEN
                        -- Handle JSONB array
                        FOR location_id_text IN 
                            SELECT jsonb_array_elements_text(location_ids_data)
                        LOOP
                            BEGIN
                                location_uuid := location_id_text::UUID;
                                
                                -- Check if location exists
                                IF EXISTS(SELECT 1 FROM locations WHERE id = location_uuid) THEN
                                    -- Insert assignment if not exists
                                    INSERT INTO user_location_assignments (user_id, location_id, is_active, assigned_at)
                                    VALUES (user_rec.id, location_uuid, true, NOW())
                                    ON CONFLICT (user_id, location_id) DO NOTHING;
                                    
                                    RAISE NOTICE '  ✅ Assigned to location: %', location_uuid;
                                ELSE
                                    RAISE NOTICE '  ⚠️ Location not found: %', location_uuid;
                                END IF;
                            EXCEPTION WHEN OTHERS THEN
                                RAISE NOTICE '  ❌ Error processing location ID: % - %', location_id_text, SQLERRM;
                            END;
                        END LOOP;
                    ELSE
                        -- Handle single UUID string
                        BEGIN
                            location_uuid := (location_ids_data #>> '{}')::UUID;
                            
                            IF EXISTS(SELECT 1 FROM locations WHERE id = location_uuid) THEN
                                INSERT INTO user_location_assignments (user_id, location_id, is_active, assigned_at)
                                VALUES (user_rec.id, location_uuid, true, NOW())
                                ON CONFLICT (user_id, location_id) DO NOTHING;
                                
                                RAISE NOTICE '  ✅ Assigned to location: %', location_uuid;
                            END IF;
                        EXCEPTION WHEN OTHERS THEN
                            RAISE NOTICE '  ❌ Error processing single location ID: %', SQLERRM;
                        END;
                    END IF;
                EXCEPTION WHEN OTHERS THEN
                    RAISE NOTICE '  ❌ Error parsing location_ids for user %: %', user_rec.email, SQLERRM;
                END;
            END IF;
            
            -- Create default assignments for users without any
            IF NOT EXISTS(SELECT 1 FROM user_location_assignments WHERE user_id = user_rec.id) THEN
                IF user_rec.role = 'admin' THEN
                    -- Assign admin to all locations
                    FOR location_rec IN SELECT id, name FROM locations WHERE is_active = true ORDER BY name LOOP
                        INSERT INTO user_location_assignments (user_id, location_id, is_active, assigned_at)
                        VALUES (user_rec.id, location_rec.id, true, NOW())
                        ON CONFLICT (user_id, location_id) DO NOTHING;
                        
                        RAISE NOTICE '  ✅ Admin assigned to all locations: %', location_rec.name;
                    END LOOP;
                ELSE
                    -- Assign regular user to first location
                    SELECT id, name INTO location_rec FROM locations WHERE is_active = true ORDER BY name LIMIT 1;
                    
                    IF location_rec.id IS NOT NULL THEN
                        INSERT INTO user_location_assignments (user_id, location_id, is_active, assigned_at)
                        VALUES (user_rec.id, location_rec.id, true, NOW())
                        ON CONFLICT (user_id, location_id) DO NOTHING;
                        
                        RAISE NOTICE '  ✅ User assigned to first location: %', location_rec.name;
                    END IF;
                END IF;
            END IF;
        END LOOP;
        
        RAISE NOTICE '✅ Data migration completed';
    ELSE
        RAISE NOTICE '✅ Sufficient assignments exist, skipping migration';
    END IF;
    
    -- Step 5: Test the functions
    RAISE NOTICE '🧪 Testing functions...';
    
    -- Test get_location_stats for each location
    FOR location_rec IN SELECT id, name FROM locations ORDER BY name LIMIT 3 LOOP
        DECLARE
            test_stats RECORD;
        BEGIN
            SELECT * INTO test_stats FROM get_location_stats(location_rec.id);
            RAISE NOTICE '📊 Stats for %: treatments=%/%, staff=%/%', 
                location_rec.name, 
                test_stats.activetreaments, 
                test_stats.totaltreaments,
                test_stats.activestaff,
                test_stats.totalstaff;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '❌ Error testing stats for %: %', location_rec.name, SQLERRM;
        END;
    END LOOP;
    
    -- Test get_user_effective_locations for first few users
    FOR user_rec IN 
        SELECT id, email FROM user_profiles 
        WHERE is_active = true 
        ORDER BY email 
        LIMIT 3 
    LOOP
        DECLARE
            location_count INTEGER;
        BEGIN
            SELECT COUNT(*) INTO location_count 
            FROM get_user_effective_locations(user_rec.id);
            
            RAISE NOTICE '👤 User % has access to % locations', user_rec.email, location_count;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '❌ Error testing locations for %: %', user_rec.email, SQLERRM;
        END;
    END LOOP;
    
    -- Step 6: Final summary
    DECLARE
        final_assignments INTEGER;
        total_users INTEGER;
        total_locations INTEGER;
    BEGIN
        SELECT COUNT(*) INTO final_assignments FROM user_location_assignments;
        SELECT COUNT(*) INTO total_users FROM user_profiles WHERE is_active = true;
        SELECT COUNT(*) INTO total_locations FROM locations WHERE is_active = true;
        
        RAISE NOTICE '';
        RAISE NOTICE '📋 MIGRATION SUMMARY:';
        RAISE NOTICE '==================';
        RAISE NOTICE '✅ Functions created: get_user_effective_locations, get_location_stats';
        RAISE NOTICE '📊 Total user location assignments: %', final_assignments;
        RAISE NOTICE '👥 Total active users: %', total_users;
        RAISE NOTICE '🏢 Total active locations: %', total_locations;
        RAISE NOTICE '✅ Migration completed successfully!';
        RAISE NOTICE '';
    END;
    
END $$;

-- Verify the functions exist
SELECT 
    'get_user_effective_locations' as function_name,
    CASE WHEN EXISTS(
        SELECT 1 FROM pg_proc p 
        JOIN pg_namespace n ON p.pronamespace = n.oid 
        WHERE p.proname = 'get_user_effective_locations' 
        AND n.nspname = 'public'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 
    'get_location_stats' as function_name,
    CASE WHEN EXISTS(
        SELECT 1 FROM pg_proc p 
        JOIN pg_namespace n ON p.pronamespace = n.oid 
        WHERE p.proname = 'get_location_stats' 
        AND n.nspname = 'public'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status;
