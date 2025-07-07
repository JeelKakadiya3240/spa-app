-- Fix the function type mismatch error
-- The issue is that location columns have different types than expected

BEGIN;

-- Drop the problematic function
DROP FUNCTION IF EXISTS get_user_effective_locations(uuid);

-- Recreate the function with correct return types matching the actual table structure
CREATE OR REPLACE FUNCTION get_user_effective_locations(target_user_id UUID)
RETURNS TABLE(
    location_id UUID,
    location_name VARCHAR(100),  -- Match the actual column type
    location_city VARCHAR(50),   -- Match the actual column type  
    location_state VARCHAR(2),   -- Match the actual column type
    assigned_at TIMESTAMPTZ,
    has_all_access BOOLEAN
) AS $$
BEGIN
    -- Check if user has view_all_locations permission
    IF EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = target_user_id 
        AND (role = 'admin' OR view_all_locations = TRUE)
    ) THEN
        -- Return all active locations
        RETURN QUERY
        SELECT 
            l.id,
            l.name,
            l.city,
            l.state,
            NOW() as assigned_at,
            TRUE as has_all_access
        FROM locations l
        WHERE l.is_active = TRUE
        ORDER BY l.name;
    ELSE
        -- Return only assigned locations
        RETURN QUERY
        SELECT 
            l.id,
            l.name,
            l.city,
            l.state,
            ula.assigned_at,
            FALSE as has_all_access
        FROM user_location_assignments ula
        JOIN locations l ON l.id = ula.location_id
        WHERE ula.user_id = target_user_id
        AND l.is_active = TRUE
        ORDER BY l.name;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;
