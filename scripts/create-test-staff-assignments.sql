-- Script to create test staff assignments for debugging
-- This will help verify that the staff management dialog works correctly

BEGIN;

-- First, let's see what users and locations we have
SELECT 'Available Users' as info_type;
SELECT 
    id,
    first_name,
    last_name,
    email,
    role,
    is_active
FROM user_profiles 
WHERE role IN ('aesthetician', 'consultant')
ORDER BY role, last_name;

SELECT 'Available Locations' as info_type;
SELECT 
    id,
    name,
    is_active
FROM locations 
WHERE is_active = true
ORDER BY name;

-- Create some test assignments if we have users and locations
-- This is a safe operation that won't create duplicates
DO $$
DECLARE
    test_user_id uuid;
    test_location_id uuid;
    assignment_count integer;
BEGIN
    -- Get the first aesthetician
    SELECT id INTO test_user_id 
    FROM user_profiles 
    WHERE role = 'aesthetician' 
    AND is_active = true 
    LIMIT 1;
    
    -- Get the first active location
    SELECT id INTO test_location_id 
    FROM locations 
    WHERE is_active = true 
    LIMIT 1;
    
    -- Check if we have both user and location
    IF test_user_id IS NOT NULL AND test_location_id IS NOT NULL THEN
        -- Check if assignment already exists
        SELECT COUNT(*) INTO assignment_count
        FROM user_location_assignments
        WHERE user_id = test_user_id AND location_id = test_location_id;
        
        IF assignment_count = 0 THEN
            -- Create the test assignment
            INSERT INTO user_location_assignments (user_id, location_id, assigned_at)
            VALUES (test_user_id, test_location_id, NOW());
            
            RAISE NOTICE 'Created test assignment for user % to location %', test_user_id, test_location_id;
        ELSE
            RAISE NOTICE 'Test assignment already exists';
        END IF;
    ELSE
        RAISE NOTICE 'No suitable user or location found for test assignment';
        RAISE NOTICE 'User ID: %, Location ID: %', test_user_id, test_location_id;
    END IF;
END $$;

-- Show the current assignments after our test
SELECT 'Current Assignments After Test' as info_type;
SELECT 
    l.name as location_name,
    up.first_name || ' ' || up.last_name as staff_name,
    up.email,
    up.role,
    ula.assigned_at
FROM user_location_assignments ula
JOIN locations l ON l.id = ula.location_id
JOIN user_profiles up ON up.id = ula.user_id
ORDER BY l.name, up.last_name;

COMMIT;
