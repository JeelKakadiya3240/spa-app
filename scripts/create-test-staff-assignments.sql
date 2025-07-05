-- Create test staff assignments if they don't exist
-- This script ensures we have proper test data for staff assignments

-- First, let's check if we have the required users and locations
DO $$
DECLARE
    aesthetician_id UUID;
    consultant_id UUID;
    miami_location_id UUID;
    summerlin_location_id UUID;
    honolulu_location_id UUID;
BEGIN
    -- Get or create test users
    SELECT id INTO aesthetician_id 
    FROM user_profiles 
    WHERE email = 'aesthetician@jsospa.com' 
    LIMIT 1;
    
    IF aesthetician_id IS NULL THEN
        INSERT INTO user_profiles (
            email, 
            first_name, 
            last_name, 
            role, 
            is_active
        ) VALUES (
            'aesthetician@jsospa.com',
            'Test Las Vegas',
            'Aesthetician',
            'aesthetician',
            true
        ) RETURNING id INTO aesthetician_id;
        
        RAISE NOTICE 'Created test aesthetician with ID: %', aesthetician_id;
    END IF;
    
    SELECT id INTO consultant_id 
    FROM user_profiles 
    WHERE email = 'consultant@jsospa.com' 
    LIMIT 1;
    
    IF consultant_id IS NULL THEN
        INSERT INTO user_profiles (
            email, 
            first_name, 
            last_name, 
            role, 
            is_active
        ) VALUES (
            'consultant@jsospa.com',
            'Consultant',
            'Hawaii',
            'consultant',
            true
        ) RETURNING id INTO consultant_id;
        
        RAISE NOTICE 'Created test consultant with ID: %', consultant_id;
    END IF;
    
    -- Get location IDs
    SELECT id INTO miami_location_id 
    FROM locations 
    WHERE name ILIKE '%miami%' 
    LIMIT 1;
    
    SELECT id INTO summerlin_location_id 
    FROM locations 
    WHERE name ILIKE '%summerlin%' 
    LIMIT 1;
    
    SELECT id INTO honolulu_location_id 
    FROM locations 
    WHERE name ILIKE '%honolulu%' 
    LIMIT 1;
    
    -- Create assignments if they don't exist
    IF aesthetician_id IS NOT NULL AND summerlin_location_id IS NOT NULL THEN
        INSERT INTO user_location_assignments (
            user_id,
            location_id,
            assigned_at,
            assigned_by
        ) 
        SELECT 
            aesthetician_id,
            summerlin_location_id,
            NOW(),
            NULL
        WHERE NOT EXISTS (
            SELECT 1 FROM user_location_assignments 
            WHERE user_id = aesthetician_id 
            AND location_id = summerlin_location_id
        );
        
        RAISE NOTICE 'Assigned aesthetician to Summerlin location';
    END IF;
    
    IF consultant_id IS NOT NULL AND honolulu_location_id IS NOT NULL THEN
        INSERT INTO user_location_assignments (
            user_id,
            location_id,
            assigned_at,
            assigned_by
        ) 
        SELECT 
            consultant_id,
            honolulu_location_id,
            NOW(),
            NULL
        WHERE NOT EXISTS (
            SELECT 1 FROM user_location_assignments 
            WHERE user_id = consultant_id 
            AND location_id = honolulu_location_id
        );
        
        RAISE NOTICE 'Assigned consultant to Honolulu location';
    END IF;
    
END $$;

-- Verify the assignments were created
SELECT 
    'CREATED ASSIGNMENTS' as section,
    up.first_name || ' ' || up.last_name as staff_name,
    up.role,
    l.name as location_name,
    ula.assigned_at
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY ula.assigned_at DESC;
