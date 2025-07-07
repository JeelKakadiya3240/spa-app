-- Drop all existing functions first to avoid parameter conflicts
DROP FUNCTION IF EXISTS get_user_effective_locations(uuid);
DROP FUNCTION IF EXISTS assign_user_to_location(uuid, uuid, uuid);
DROP FUNCTION IF EXISTS remove_user_from_location(uuid, uuid);

-- Create the get_user_effective_locations function with correct TEXT return types
CREATE OR REPLACE FUNCTION get_user_effective_locations(target_user_id UUID)
RETURNS TABLE (
    location_id UUID,
    location_name TEXT,
    location_city TEXT,
    location_state TEXT,
    assigned_at TIMESTAMPTZ,
    has_all_access BOOLEAN
) AS $$
BEGIN
    -- Check if user has view_all_locations permission
    IF EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = target_user_id 
        AND (view_all_locations = TRUE OR role = 'admin')
        AND is_active = TRUE
    ) THEN
        -- Return all active locations with has_all_access = TRUE
        RETURN QUERY
        SELECT 
            l.id,
            l.name::TEXT,
            l.city::TEXT,
            l.state::TEXT,
            NOW()::TIMESTAMPTZ,
            TRUE as has_all_access
        FROM locations l
        WHERE l.is_active = TRUE
        ORDER BY l.name;
    ELSE
        -- Return only assigned locations with has_all_access = FALSE
        RETURN QUERY
        SELECT 
            l.id,
            l.name::TEXT,
            l.city::TEXT,
            l.state::TEXT,
            ula.assigned_at::TIMESTAMPTZ,
            FALSE as has_all_access
        FROM user_location_assignments ula
        JOIN locations l ON l.id = ula.location_id
        WHERE ula.user_id = target_user_id
        AND l.is_active = TRUE
        ORDER BY l.name;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the assign_user_to_location function
CREATE OR REPLACE FUNCTION assign_user_to_location(
    target_user_id UUID,
    target_location_id UUID,
    assigner_id UUID DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    assignment_exists BOOLEAN;
BEGIN
    -- Check if assignment already exists
    SELECT EXISTS(
        SELECT 1 FROM user_location_assignments 
        WHERE user_id = target_user_id 
        AND location_id = target_location_id
    ) INTO assignment_exists;
    
    -- If assignment doesn't exist, create it
    IF NOT assignment_exists THEN
        INSERT INTO user_location_assignments (
            user_id, 
            location_id, 
            assigned_at, 
            assigned_by
        ) VALUES (
            target_user_id, 
            target_location_id, 
            NOW(), 
            assigner_id
        );
        
        RAISE NOTICE 'User % assigned to location %', target_user_id, target_location_id;
        RETURN TRUE;
    ELSE
        RAISE NOTICE 'User % already assigned to location %', target_user_id, target_location_id;
        RETURN FALSE;
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Error assigning user to location: %', SQLERRM;
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the remove_user_from_location function
CREATE OR REPLACE FUNCTION remove_user_from_location(
    target_user_id UUID,
    target_location_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
    rows_deleted INTEGER;
BEGIN
    -- Remove the assignment
    DELETE FROM user_location_assignments 
    WHERE user_id = target_user_id 
    AND location_id = target_location_id;
    
    GET DIAGNOSTICS rows_deleted = ROW_COUNT;
    
    IF rows_deleted > 0 THEN
        RAISE NOTICE 'User % removed from location %', target_user_id, target_location_id;
        RETURN TRUE;
    ELSE
        RAISE NOTICE 'No assignment found for user % at location %', target_user_id, target_location_id;
        RETURN FALSE;
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Error removing user from location: %', SQLERRM;
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_user_effective_locations(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION assign_user_to_location(UUID, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION remove_user_from_location(UUID, UUID) TO authenticated;

-- Test the functions
DO $$
DECLARE
    test_user_id UUID;
    test_location_id UUID;
    result_record RECORD;
    function_result BOOLEAN;
BEGIN
    -- Get a test user and location
    SELECT id INTO test_user_id FROM user_profiles WHERE is_active = TRUE LIMIT 1;
    SELECT id INTO test_location_id FROM locations WHERE is_active = TRUE LIMIT 1;
    
    IF test_user_id IS NOT NULL AND test_location_id IS NOT NULL THEN
        RAISE NOTICE 'Testing with user: % and location: %', test_user_id, test_location_id;
        
        -- Test get_user_effective_locations
        RAISE NOTICE 'Testing get_user_effective_locations...';
        FOR result_record IN 
            SELECT * FROM get_user_effective_locations(test_user_id) LIMIT 3
        LOOP
            RAISE NOTICE 'Location: % (%) - %', 
                result_record.location_name, 
                result_record.location_city, 
                CASE WHEN result_record.has_all_access THEN 'All Access' ELSE 'Assigned' END;
        END LOOP;
        
        -- Test assign_user_to_location
        RAISE NOTICE 'Testing assign_user_to_location...';
        SELECT assign_user_to_location(test_user_id, test_location_id, NULL) INTO function_result;
        RAISE NOTICE 'Assignment result: %', function_result;
        
        -- Test remove_user_from_location
        RAISE NOTICE 'Testing remove_user_from_location...';
        SELECT remove_user_from_location(test_user_id, test_location_id) INTO function_result;
        RAISE NOTICE 'Removal result: %', function_result;
        
        RAISE NOTICE 'All function tests completed successfully!';
    ELSE
        RAISE NOTICE 'No test data available - skipping function tests';
    END IF;
END;
$$;
