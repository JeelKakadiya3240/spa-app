-- Comprehensive fix for user location permission issues

-- 1. Clean up inconsistent data
SELECT 'Cleaning up inconsistent data...' as status;

-- Remove location assignments for admin/office users
DELETE FROM public.user_location_assignments 
WHERE user_id IN (
    SELECT id FROM public.user_profiles 
    WHERE role IN ('admin', 'office')
);

-- Set proper view_all_locations flags
UPDATE public.user_profiles 
SET view_all_locations = true,
    current_location_id = NULL
WHERE role IN ('admin', 'office');

UPDATE public.user_profiles 
SET view_all_locations = false
WHERE role IN ('aesthetician', 'consultant');

-- 2. Fix the role change trigger to prevent conflicts
DROP TRIGGER IF EXISTS trigger_handle_user_role_change ON public.user_profiles;
DROP FUNCTION IF EXISTS public.handle_user_role_change();

CREATE OR REPLACE FUNCTION public.handle_user_role_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only handle role changes, not other updates
    IF OLD.role IS DISTINCT FROM NEW.role THEN
        -- When user role changes to admin or office
        IF NEW.role IN ('admin', 'office') AND OLD.role NOT IN ('admin', 'office') THEN
            -- Set view_all_locations to true and clear current location
            NEW.view_all_locations := true;
            NEW.current_location_id := NULL;
            
        -- When user role changes from admin/office to staff
        ELSIF NEW.role IN ('aesthetician', 'consultant') AND OLD.role IN ('admin', 'office') THEN
            -- Set view_all_locations to false and clear current location
            NEW.view_all_locations := false;
            NEW.current_location_id := NULL;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger to run BEFORE update
CREATE TRIGGER trigger_handle_user_role_change
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_user_role_change();

-- 3. Create a function to handle location assignment cleanup after role changes
CREATE OR REPLACE FUNCTION public.cleanup_location_assignments_after_role_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Clean up location assignments after role changes
    IF OLD.role IS DISTINCT FROM NEW.role THEN
        -- Remove location assignments for admin/office users
        IF NEW.role IN ('admin', 'office') THEN
            DELETE FROM public.user_location_assignments WHERE user_id = NEW.id;
            
            -- Log the change
            INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
            VALUES (NEW.id, NULL, 'role_changed', 'Role changed to ' || NEW.role || ' - location assignments removed');
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the cleanup trigger to run AFTER update
DROP TRIGGER IF EXISTS trigger_cleanup_location_assignments ON public.user_profiles;
CREATE TRIGGER trigger_cleanup_location_assignments
    AFTER UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.cleanup_location_assignments_after_role_change();

-- 4. Improve the get_user_effective_locations function
CREATE OR REPLACE FUNCTION public.get_user_effective_locations(target_user_id UUID)
RETURNS JSON AS $$
DECLARE
    user_record RECORD;
    assigned_locations JSON;
    all_locations JSON;
    location_count INTEGER;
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
        SELECT json_agg(row_to_json(l.*)), COUNT(*) 
        INTO all_locations, location_count
        FROM public.locations l
        WHERE l.is_active = true;
        
        RETURN json_build_object(
            'access_type', 'all',
            'locations', COALESCE(all_locations, '[]'::json),
            'count', COALESCE(location_count, 0),
            'has_all_access', true
        );
    ELSE
        -- Get assigned locations only
        SELECT json_agg(row_to_json(l.*)), COUNT(*) 
        INTO assigned_locations, location_count
        FROM public.user_location_assignments ula
        JOIN public.locations l ON ula.location_id = l.id
        WHERE ula.user_id = target_user_id AND l.is_active = true;
        
        RETURN json_build_object(
            'access_type', 'limited',
            'locations', COALESCE(assigned_locations, '[]'::json),
            'count', COALESCE(location_count, 0),
            'has_all_access', false
        );
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 5. Create a function to validate user location assignments
CREATE OR REPLACE FUNCTION public.validate_user_location_assignments()
RETURNS TABLE(
    user_id UUID,
    email TEXT,
    role TEXT,
    issue TEXT,
    recommendation TEXT
) AS $$
BEGIN
    RETURN QUERY
    -- Find admin/office users with location assignments
    SELECT 
        up.id,
        up.email,
        up.role,
        'Has location assignments but should have all access'::TEXT as issue,
        'Remove location assignments'::TEXT as recommendation
    FROM public.user_profiles up
    JOIN public.user_location_assignments ula ON up.id = ula.user_id
    WHERE up.role IN ('admin', 'office')
    
    UNION ALL
    
    -- Find staff users without location assignments
    SELECT 
        up.id,
        up.email,
        up.role,
        'No location assignments'::TEXT as issue,
        'Assign to at least one location'::TEXT as recommendation
    FROM public.user_profiles up
    LEFT JOIN public.user_location_assignments ula ON up.id = ula.user_id
    WHERE up.role IN ('aesthetician', 'consultant')
      AND ula.user_id IS NULL
    
    UNION ALL
    
    -- Find users with incorrect view_all_locations setting
    SELECT 
        up.id,
        up.email,
        up.role,
        'Incorrect view_all_locations setting'::TEXT as issue,
        CASE 
            WHEN up.role IN ('admin', 'office') THEN 'Set view_all_locations to true'
            ELSE 'Set view_all_locations to false'
        END::TEXT as recommendation
    FROM public.user_profiles up
    WHERE (up.role IN ('admin', 'office') AND up.view_all_locations != true)
       OR (up.role IN ('aesthetician', 'consultant') AND up.view_all_locations = true);
END;
$$ LANGUAGE plpgsql;

-- 6. Run validation and show results
SELECT 'Validation Results:' as section;
SELECT * FROM public.validate_user_location_assignments();

-- 7. Show current state after fixes
SELECT 'Current User State After Fixes:' as section;
SELECT 
    up.email,
    up.role,
    up.view_all_locations,
    up.current_location_id,
    COUNT(ula.location_id) as assigned_locations_count,
    public.get_user_effective_locations(up.id) as effective_access
FROM public.user_profiles up
LEFT JOIN public.user_location_assignments ula ON up.id = ula.user_id
GROUP BY up.id, up.email, up.role, up.view_all_locations, up.current_location_id
ORDER BY up.role, up.email;

SELECT 'Database fixes completed successfully!' as status;
