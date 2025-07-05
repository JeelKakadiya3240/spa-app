-- Fix user role transitions and location access updates

-- Update the trigger function to handle role changes properly
CREATE OR REPLACE FUNCTION public.handle_user_role_change()
RETURNS TRIGGER AS $$
BEGIN
    -- When user role changes to admin or office
    IF NEW.role IN ('admin', 'office') AND OLD.role NOT IN ('admin', 'office') THEN
        -- Set view_all_locations to true
        NEW.view_all_locations := true;
        NEW.current_location_id := NULL;
        
        -- Log the role change
        INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
        VALUES (NEW.id, NULL, 'role_changed', 'Role changed to ' || NEW.role || ' - granted all locations access');
        
    -- When user role changes from admin/office to staff
    ELSIF NEW.role IN ('aesthetician', 'consultant') AND OLD.role IN ('admin', 'office') THEN
        -- Set view_all_locations to false
        NEW.view_all_locations := false;
        NEW.current_location_id := NULL;
        
        -- Log the role change
        INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
        VALUES (NEW.id, NULL, 'role_changed', 'Role changed to ' || NEW.role || ' - removed all locations access');
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_handle_user_role_change ON public.user_profiles;
CREATE TRIGGER trigger_handle_user_role_change
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    WHEN (OLD.role IS DISTINCT FROM NEW.role)
    EXECUTE FUNCTION public.handle_user_role_change();

-- Create a function to get user's effective location access
CREATE OR REPLACE FUNCTION public.get_user_effective_locations(target_user_id UUID)
RETURNS JSON AS $$
DECLARE
    user_record RECORD;
    assigned_locations JSON;
    all_locations JSON;
BEGIN
    -- Get user profile
    SELECT * INTO user_record 
    FROM public.user_profiles 
    WHERE id = target_user_id;
    
    IF NOT FOUND THEN
        RETURN json_build_object('error', 'User not found');
    END IF;
    
    -- Check if user has all locations access
    IF user_record.role IN ('admin', 'office') OR user_record.view_all_locations = true THEN
        -- Get all active locations
        SELECT json_agg(row_to_json(l.*)) INTO all_locations
        FROM public.locations l
        WHERE l.is_active = true;
        
        RETURN json_build_object(
            'access_type', 'all',
            'locations', all_locations,
            'count', (SELECT COUNT(*) FROM public.locations WHERE is_active = true)
        );
    ELSE
        -- Get assigned locations only
        SELECT json_agg(row_to_json(l.*)) INTO assigned_locations
        FROM public.user_location_assignments ula
        JOIN public.locations l ON ula.location_id = l.id
        WHERE ula.user_id = target_user_id AND l.is_active = true;
        
        RETURN json_build_object(
            'access_type', 'limited',
            'locations', COALESCE(assigned_locations, '[]'::json),
            'count', COALESCE((
                SELECT COUNT(*) 
                FROM public.user_location_assignments ula
                JOIN public.locations l ON ula.location_id = l.id
                WHERE ula.user_id = target_user_id AND l.is_active = true
            ), 0)
        );
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Update existing admin/office users to have proper view_all_locations setting
UPDATE public.user_profiles 
SET view_all_locations = true 
WHERE role IN ('admin', 'office') AND (view_all_locations IS NULL OR view_all_locations = false);

-- Update existing aesthetician/consultant users to have proper view_all_locations setting
UPDATE public.user_profiles 
SET view_all_locations = false 
WHERE role IN ('aesthetician', 'consultant') AND view_all_locations = true;

-- Verification
SELECT 'User role transition handling updated' as status;
SELECT role, COUNT(*) as count, bool_and(view_all_locations) as all_have_correct_view_setting
FROM public.user_profiles 
GROUP BY role;
