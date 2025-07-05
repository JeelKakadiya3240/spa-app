-- Fix location management functions - only deactivation allowed, no deletion
-- Locations can only be deactivated to preserve data integrity

-- Drop and recreate the location deletion trigger function with proper column qualification
DROP FUNCTION IF EXISTS public.handle_location_deletion() CASCADE;

-- This function is kept for referential integrity but locations should only be deactivated
CREATE OR REPLACE FUNCTION public.handle_location_deletion()
RETURNS TRIGGER AS $$
BEGIN
    -- This should rarely be called since we only deactivate locations
    -- But kept for data integrity if direct database deletion occurs
    
    -- Update users who had this as their current location
    UPDATE public.user_profiles 
    SET current_location_id = NULL 
    WHERE current_location_id = OLD.id;
    
    -- Remove location assignments
    DELETE FROM public.user_location_assignments 
    WHERE user_location_assignments.location_id = OLD.id;
    
    -- Log activity for affected users
    INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
    SELECT 
        up.id,
        NULL,
        'location_removed',
        'Location "' || OLD.name || '" was removed from system'
    FROM public.user_profiles up
    WHERE EXISTS (
        SELECT 1 FROM public.user_location_assignments ula 
        WHERE ula.user_id = up.id AND ula.location_id = OLD.id
    );
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
DROP TRIGGER IF EXISTS trigger_handle_location_deletion ON public.locations;
CREATE TRIGGER trigger_handle_location_deletion
    BEFORE DELETE ON public.locations
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_location_deletion();

-- Fix the safely_deactivate_location function with proper column qualification
DROP FUNCTION IF EXISTS public.safely_deactivate_location(UUID);

CREATE OR REPLACE FUNCTION public.safely_deactivate_location(target_location_id UUID)
RETURNS JSON AS $$
DECLARE
    affected_users INTEGER;
    location_name TEXT;
BEGIN
    -- Get location name for logging
    SELECT l.name INTO location_name 
    FROM public.locations l 
    WHERE l.id = target_location_id;
    
    IF location_name IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Location not found');
    END IF;
    
    -- Count affected users
    SELECT COUNT(*) INTO affected_users 
    FROM public.user_profiles up
    WHERE up.current_location_id = target_location_id;
    
    -- Deactivate the location instead of deleting
    UPDATE public.locations 
    SET is_active = false, 
        updated_at = NOW()
    WHERE id = target_location_id;
    
    -- Clear current location for affected users
    UPDATE public.user_profiles 
    SET current_location_id = NULL,
        view_all_locations = CASE 
            WHEN role IN ('admin', 'office') THEN true 
            ELSE false 
        END
    WHERE current_location_id = target_location_id;
    
    -- Log the deactivation for users who were assigned to this location
    INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
    SELECT 
        ula.user_id,
        target_location_id,
        'location_deactivated',
        'Location "' || location_name || '" was deactivated'
    FROM public.user_location_assignments ula
    WHERE ula.location_id = target_location_id;
    
    RETURN json_build_object(
        'success', true, 
        'affected_users', affected_users,
        'location_name', location_name,
        'action', 'deactivated'
    );
END;
$$ LANGUAGE plpgsql;

-- Remove the entire safely_delete_location function
-- DROP FUNCTION IF EXISTS public.safely_delete_location(UUID);
-- CREATE OR REPLACE FUNCTION public.safely_delete_location... (remove this entire section)

-- Also fix any other functions that might have similar issues
-- Update the set_user_location_context function to be more robust
DROP FUNCTION IF EXISTS public.set_user_location_context(UUID, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.set_user_location_context(
    target_user_id UUID,
    target_location_id TEXT,
    user_role TEXT
)
RETURNS JSON AS $$
BEGIN
    -- Handle "all locations" case for admin/office users
    IF target_location_id = 'all' AND user_role IN ('admin', 'office') THEN
        UPDATE public.user_profiles 
        SET view_all_locations = true,
            current_location_id = NULL
        WHERE id = target_user_id;
        
        RETURN json_build_object('success', true, 'context', 'all_locations');
    END IF;
    
    -- Handle specific location selection
    IF target_location_id != 'all' THEN
        -- Validate that the location exists and is active
        IF NOT EXISTS (
            SELECT 1 FROM public.locations l 
            WHERE l.id = target_location_id::UUID AND l.is_active = true
        ) THEN
            RETURN json_build_object('success', false, 'error', 'Location not found or inactive');
        END IF;
        
        -- For staff users, validate they have access to this location
        IF user_role IN ('aesthetician', 'consultant') THEN
            IF NOT EXISTS (
                SELECT 1 FROM public.user_location_assignments ula
                WHERE ula.user_id = target_user_id AND ula.location_id = target_location_id::UUID
            ) THEN
                RETURN json_build_object('success', false, 'error', 'Access denied to this location');
            END IF;
        END IF;
        
        -- Set the specific location
        UPDATE public.user_profiles 
        SET current_location_id = target_location_id::UUID,
            view_all_locations = false
        WHERE id = target_user_id;
        
        RETURN json_build_object('success', true, 'context', 'specific_location');
    END IF;
    
    RETURN json_build_object('success', false, 'error', 'Invalid location selection');
END;
$$ LANGUAGE plpgsql;

-- Update the get_user_location_context function to be more robust
DROP FUNCTION IF EXISTS public.get_user_location_context(UUID);

CREATE OR REPLACE FUNCTION public.get_user_location_context(target_user_id UUID)
RETURNS JSON AS $$
DECLARE
    user_record RECORD;
    location_record RECORD;
BEGIN
    -- Get user profile
    SELECT * INTO user_record 
    FROM public.user_profiles up 
    WHERE up.id = target_user_id;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'User not found');
    END IF;
    
    -- Check if user is in "all locations" mode
    IF user_record.view_all_locations = true THEN
        RETURN json_build_object(
            'success', true,
            'context', 'all_locations',
            'location', json_build_object(
                'id', 'all',
                'name', 'All Locations',
                'isAllLocations', true
            )
        );
    END IF;
    
    -- Get specific location if set
    IF user_record.current_location_id IS NOT NULL THEN
        SELECT * INTO location_record 
        FROM public.locations l 
        WHERE l.id = user_record.current_location_id;
        
        IF FOUND THEN
            RETURN json_build_object(
                'success', true,
                'context', 'specific_location',
                'location', row_to_json(location_record)
            );
        END IF;
    END IF;
    
    -- No location context set
    RETURN json_build_object(
        'success', true,
        'context', 'none',
        'location', null
    );
END;
$$ LANGUAGE plpgsql;

-- Verification
SELECT 'Location Deletion Functions Fixed' as status;

-- Test the functions to make sure they work
SELECT 'Testing get_user_location_context...' as test;
SELECT public.get_user_location_context(
    (SELECT id FROM public.user_profiles LIMIT 1)
) as test_result;

SELECT 'All functions updated successfully' as status;
