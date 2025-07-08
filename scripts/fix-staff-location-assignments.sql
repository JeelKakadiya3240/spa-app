-- Fix staff location assignments
-- This script will create proper location assignments and fix the staff counting issue

-- Create temporary table to track our progress
CREATE TEMP TABLE IF NOT EXISTS fix_progress (
    step_number INTEGER,
    step_name TEXT,
    status TEXT,
    details TEXT,
    timestamp TIMESTAMP DEFAULT NOW()
);

-- Clear any existing progress
DELETE FROM fix_progress;

DO $$
DECLARE
    rec RECORD;
    step_counter INTEGER := 1;
    user_count INTEGER;
    location_count INTEGER;
    assignment_count INTEGER;
    location_ids_type TEXT;
    admin_user_id UUID;
    first_location_id UUID;
BEGIN
    INSERT INTO fix_progress VALUES (step_counter, 'Starting Fix', 'INFO', 'Beginning staff location assignment fix', NOW());
    
    -- Step 1: Create user_location_assignments table if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_location_assignments') THEN
        INSERT INTO fix_progress VALUES (step_counter, 'Creating Table', 'WORKING', 'Creating user_location_assignments table...', NOW());
        
        CREATE TABLE user_location_assignments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
            location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
            assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            assigned_by UUID REFERENCES user_profiles(id),
            is_active BOOLEAN DEFAULT true NOT NULL,
            UNIQUE(user_id, location_id)
        );
        
        -- Add indexes for performance
        CREATE INDEX idx_user_location_assignments_user_id ON user_location_assignments(user_id);
        CREATE INDEX idx_user_location_assignments_location_id ON user_location_assignments(location_id);
        CREATE INDEX idx_user_location_assignments_active ON user_location_assignments(is_active);
        
        INSERT INTO fix_progress VALUES (step_counter, 'Table Created', 'SUCCESS', 'Created user_location_assignments table with indexes', NOW());
    ELSE
        INSERT INTO fix_progress VALUES (step_counter, 'Table Check', 'INFO', 'user_location_assignments table already exists', NOW());
    END IF;
    
    step_counter := step_counter + 1;
    
    -- Step 2: Migrate data from location_ids column if it exists
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_profiles' AND column_name = 'location_ids') THEN
        INSERT INTO fix_progress VALUES (step_counter, 'Data Migration', 'WORKING', 'Migrating data from location_ids column...', NOW());
        
        -- Get the data type of location_ids column
        SELECT data_type INTO location_ids_type 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'location_ids';
        
        INSERT INTO fix_progress VALUES (step_counter, 'Column Analysis', 'INFO', 'location_ids column type: ' || location_ids_type, NOW());
        
        -- Migrate based on data type
        IF location_ids_type = 'jsonb' THEN
            -- Handle JSONB array
            INSERT INTO user_location_assignments (user_id, location_id, assigned_at)
            SELECT 
                up.id,
                (jsonb_array_elements_text(up.location_ids))::UUID,
                NOW()
            FROM user_profiles up
            WHERE up.location_ids IS NOT NULL 
            AND up.location_ids != '[]'::jsonb
            AND jsonb_array_length(up.location_ids) > 0
            ON CONFLICT (user_id, location_id) DO NOTHING;
            
        ELSIF location_ids_type LIKE '%uuid%' THEN
            -- Handle UUID array
            INSERT INTO user_location_assignments (user_id, location_id, assigned_at)
            SELECT 
                up.id,
                unnest(up.location_ids),
                NOW()
            FROM user_profiles up
            WHERE up.location_ids IS NOT NULL 
            AND array_length(up.location_ids, 1) > 0
            ON CONFLICT (user_id, location_id) DO NOTHING;
        END IF;
        
        GET DIAGNOSTICS assignment_count = ROW_COUNT;
        INSERT INTO fix_progress VALUES (step_counter, 'Migration Complete', 'SUCCESS', 
            'Migrated ' || assignment_count::TEXT || ' location assignments', NOW());
    ELSE
        INSERT INTO fix_progress VALUES (step_counter, 'Migration Skipped', 'INFO', 'No location_ids column found to migrate', NOW());
    END IF;
    
    step_counter := step_counter + 1;
    
    -- Step 3: Create default assignments for users without any
    INSERT INTO fix_progress VALUES (step_counter, 'Default Assignments', 'WORKING', 'Creating default assignments for unassigned users...', NOW());
    
    -- Get counts for analysis
    SELECT COUNT(*) INTO user_count FROM user_profiles WHERE is_active = true;
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    
    INSERT INTO fix_progress VALUES (step_counter, 'User Analysis', 'INFO', 
        'Found ' || user_count::TEXT || ' active users and ' || location_count::TEXT || ' active locations', NOW());
    
    IF location_count > 0 THEN
        -- Get first admin user for assignment tracking
        SELECT id INTO admin_user_id 
        FROM user_profiles 
        WHERE role = 'admin' AND is_active = true 
        ORDER BY created_at 
        LIMIT 1;
        
        -- Get first active location
        SELECT id INTO first_location_id 
        FROM locations 
        WHERE is_active = true 
        ORDER BY name 
        LIMIT 1;
        
        -- Assign admin users to all locations
        INSERT INTO user_location_assignments (user_id, location_id, assigned_at, assigned_by)
        SELECT 
            up.id,
            l.id,
            NOW(),
            admin_user_id
        FROM user_profiles up
        CROSS JOIN locations l
        WHERE up.is_active = true 
        AND up.role = 'admin'
        AND l.is_active = true
        AND NOT EXISTS (
            SELECT 1 FROM user_location_assignments ula 
            WHERE ula.user_id = up.id AND ula.location_id = l.id
        )
        ON CONFLICT (user_id, location_id) DO NOTHING;
        
        GET DIAGNOSTICS assignment_count = ROW_COUNT;
        INSERT INTO fix_progress VALUES (step_counter, 'Admin Assignments', 'SUCCESS', 
            'Created ' || assignment_count::TEXT || ' admin location assignments', NOW());
        
        -- Assign non-admin users to first location if they have no assignments
        INSERT INTO user_location_assignments (user_id, location_id, assigned_at, assigned_by)
        SELECT 
            up.id,
            first_location_id,
            NOW(),
            admin_user_id
        FROM user_profiles up
        WHERE up.is_active = true 
        AND up.role != 'admin'
        AND NOT EXISTS (
            SELECT 1 FROM user_location_assignments ula 
            WHERE ula.user_id = up.id
        )
        ON CONFLICT (user_id, location_id) DO NOTHING;
        
        GET DIAGNOSTICS assignment_count = ROW_COUNT;
        INSERT INTO fix_progress VALUES (step_counter, 'Staff Assignments', 'SUCCESS', 
            'Created ' || assignment_count::TEXT || ' default staff assignments', NOW());
    ELSE
        INSERT INTO fix_progress VALUES (step_counter, 'No Locations', 'WARNING', 'No active locations found to assign users to', NOW());
    END IF;
    
    step_counter := step_counter + 1;
    
    -- Step 4: Drop and recreate the get_user_effective_locations function
    INSERT INTO fix_progress VALUES (step_counter, 'Function Update', 'WORKING', 'Updating get_user_effective_locations function...', NOW());
    
    -- Drop existing function if it exists
    DROP FUNCTION IF EXISTS get_user_effective_locations(UUID);
    
    -- Create function with correct return types
    CREATE OR REPLACE FUNCTION get_user_effective_locations(target_user_id UUID)
    RETURNS TABLE (
        id UUID,
        name TEXT,
        city TEXT,
        state TEXT,
        assigned_at TIMESTAMP WITH TIME ZONE,
        has_all_access BOOLEAN
    ) AS $func$
    DECLARE
        user_role TEXT;
        user_view_all BOOLEAN;
    BEGIN
        -- Get user role and view_all_locations setting
        SELECT role, COALESCE(view_all_locations, false) 
        INTO user_role, user_view_all 
        FROM user_profiles 
        WHERE id = target_user_id AND is_active = true;
        
        IF user_role = 'admin' OR user_view_all = true THEN
            -- Admin users or users with view_all_locations get all locations
            RETURN QUERY
            SELECT 
                l.id,
                l.name::TEXT,
                COALESCE(l.city, '')::TEXT,
                COALESCE(l.state, '')::TEXT,
                NOW() as assigned_at,
                true as has_all_access
            FROM locations l
            WHERE l.is_active = true
            ORDER BY l.name;
        ELSE
            -- Regular users get assigned locations
            RETURN QUERY
            SELECT 
                l.id,
                l.name::TEXT,
                COALESCE(l.city, '')::TEXT,
                COALESCE(l.state, '')::TEXT,
                ula.assigned_at,
                false as has_all_access
            FROM user_location_assignments ula
            JOIN locations l ON ula.location_id = l.id
            WHERE ula.user_id = target_user_id
            AND ula.is_active = true
            AND l.is_active = true
            ORDER BY l.name;
        END IF;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    INSERT INTO fix_progress VALUES (step_counter, 'Function Created', 'SUCCESS', 
        'Created get_user_effective_locations function with correct types', NOW());
    
    step_counter := step_counter + 1;
    
    -- Step 5: Create location stats function
    INSERT INTO fix_progress VALUES (step_counter, 'Stats Function', 'WORKING', 'Creating location stats function...', NOW());
    
    -- Drop existing function if it exists
    DROP FUNCTION IF EXISTS get_location_staff_count(UUID);
    
    CREATE OR REPLACE FUNCTION get_location_staff_count(target_location_id UUID)
    RETURNS TABLE (
        total_staff BIGINT,
        active_staff BIGINT,
        admin_count BIGINT,
        aesthetician_count BIGINT,
        consultant_count BIGINT,
        office_count BIGINT
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            COUNT(*) as total_staff,
            COUNT(CASE WHEN up.is_active THEN 1 END) as active_staff,
            COUNT(CASE WHEN up.role = 'admin' AND up.is_active THEN 1 END) as admin_count,
            COUNT(CASE WHEN up.role = 'aesthetician' AND up.is_active THEN 1 END) as aesthetician_count,
            COUNT(CASE WHEN up.role = 'consultant' AND up.is_active THEN 1 END) as consultant_count,
            COUNT(CASE WHEN up.role = 'office' AND up.is_active THEN 1 END) as office_count
        FROM user_location_assignments ula
        JOIN user_profiles up ON ula.user_id = up.id
        WHERE ula.location_id = target_location_id
        AND ula.is_active = true;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    INSERT INTO fix_progress VALUES (step_counter, 'Stats Function Created', 'SUCCESS', 
        'Created get_location_staff_count function', NOW());
    
    step_counter := step_counter + 1;
    
    -- Step 6: Update the lib/locations.ts getLocationStats function compatibility
    INSERT INTO fix_progress VALUES (step_counter, 'Compatibility Check', 'INFO', 
        'Ensuring compatibility with existing getLocationStats function', NOW());
    
    -- Create a simplified version that matches the expected interface
    DROP FUNCTION IF EXISTS get_location_stats(UUID);
    
    CREATE OR REPLACE FUNCTION get_location_stats(target_location_id UUID)
    RETURNS TABLE (
        totalTreatments BIGINT,
        activeTreatments BIGINT,
        totalStaff BIGINT,
        activeStaff BIGINT
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            -- Treatment counts (from location_treatments table if it exists)
            COALESCE((
                SELECT COUNT(*) 
                FROM location_treatments lt 
                WHERE lt.location_id = target_location_id
            ), 0) as totalTreatments,
            COALESCE((
                SELECT COUNT(*) 
                FROM location_treatments lt 
                JOIN treatments t ON lt.treatment_id = t.id
                WHERE lt.location_id = target_location_id 
                AND t.is_active = true
            ), 0) as activeTreatments,
            -- Staff counts
            COALESCE((
                SELECT COUNT(*) 
                FROM user_location_assignments ula
                JOIN user_profiles up ON ula.user_id = up.id
                WHERE ula.location_id = target_location_id
                AND ula.is_active = true
            ), 0) as totalStaff,
            COALESCE((
                SELECT COUNT(*) 
                FROM user_location_assignments ula
                JOIN user_profiles up ON ula.user_id = up.id
                WHERE ula.location_id = target_location_id
                AND ula.is_active = true
                AND up.is_active = true
            ), 0) as activeStaff;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    INSERT INTO fix_progress VALUES (step_counter, 'Compatibility Function', 'SUCCESS', 
        'Created get_location_stats function for frontend compatibility', NOW());
    
    step_counter := step_counter + 1;
    
    -- Step 7: Final verification
    INSERT INTO fix_progress VALUES (step_counter, 'Verification', 'WORKING', 'Verifying all changes...', NOW());
    
    SELECT COUNT(*) INTO assignment_count FROM user_location_assignments;
    INSERT INTO fix_progress VALUES (step_counter, 'Assignment Count', 'INFO', 
        'Total location assignments: ' || assignment_count::TEXT, NOW());
    
    -- Test the function with each user
    FOR rec IN SELECT id, email FROM user_profiles WHERE is_active = true LIMIT 5 LOOP
        BEGIN
            EXECUTE 'SELECT COUNT(*) FROM get_user_effective_locations($1)' INTO location_count USING rec.id;
            INSERT INTO fix_progress VALUES (step_counter, 'Function Test', 'SUCCESS', 
                rec.email || ' has access to ' || location_count::TEXT || ' locations', NOW());
        EXCEPTION WHEN OTHERS THEN
            INSERT INTO fix_progress VALUES (step_counter, 'Function Test', 'ERROR', 
                rec.email || ' function failed: ' || SQLERRM, NOW());
        END;
    END LOOP;
    
    -- Test location stats function
    FOR rec IN SELECT id, name FROM locations WHERE is_active = true LIMIT 3 LOOP
        DECLARE
            stats_rec RECORD;
        BEGIN
            SELECT * INTO stats_rec FROM get_location_stats(rec.id);
            INSERT INTO fix_progress VALUES (step_counter, 'Stats Test', 'SUCCESS', 
                rec.name || ' has ' || stats_rec.totalStaff || ' total staff (' || stats_rec.activeStaff || ' active)', NOW());
        EXCEPTION WHEN OTHERS THEN
            INSERT INTO fix_progress VALUES (step_counter, 'Stats Test', 'ERROR', 
                rec.name || ' stats failed: ' || SQLERRM, NOW());
        END;
    END LOOP;
    
END $$;

-- Display the fix progress
SELECT 
    step_number as "Step",
    step_name as "Action",
    status as "Status",
    details as "Details",
    timestamp as "Time"
FROM fix_progress 
ORDER BY step_number, timestamp;

-- Show current assignments
SELECT 
    'CURRENT ASSIGNMENTS' as "Type",
    up.email as "User",
    up.role as "Role",
    l.name as "Location",
    ula.assigned_at as "Assigned At"
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
WHERE ula.is_active = true
ORDER BY up.email, l.name
LIMIT 20;

-- Test location staff counts using the new function
SELECT 
    'LOCATION STAFF COUNT TEST' as "Test Type",
    l.name as "Location",
    stats.totalStaff as "Total Staff",
    stats.activeStaff as "Active Staff",
    stats.totalTreatments as "Total Treatments",
    stats.activeTreatments as "Active Treatments"
FROM locations l
LEFT JOIN LATERAL get_location_stats(l.id) as stats ON true
WHERE l.is_active = true
ORDER BY l.name;

-- Show summary statistics
SELECT 
    'SUMMARY STATISTICS' as "Summary",
    COUNT(DISTINCT ula.user_id) as "Users with Assignments",
    COUNT(DISTINCT ula.location_id) as "Locations with Staff",
    COUNT(*) as "Total Assignments"
FROM user_location_assignments ula
WHERE ula.is_active = true;

-- Show users by role and their location access
SELECT 
    'USER LOCATION ACCESS' as "Analysis",
    up.role as "Role",
    COUNT(DISTINCT up.id) as "Users",
    AVG(location_counts.location_count) as "Avg Locations per User"
FROM user_profiles up
LEFT JOIN (
    SELECT 
        ula.user_id,
        COUNT(*) as location_count
    FROM user_location_assignments ula
    WHERE ula.is_active = true
    GROUP BY ula.user_id
) location_counts ON up.id = location_counts.user_id
WHERE up.is_active = true
GROUP BY up.role
ORDER BY up.role;

-- Clean up
DROP TABLE fix_progress;
