-- Fix foreign key constraints to allow proper location management

-- First, let's see what constraints exist
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name = 'user_profiles'
    AND kcu.column_name = 'current_location_id';

-- Drop the existing foreign key constraint
ALTER TABLE public.user_profiles 
DROP CONSTRAINT IF EXISTS user_profiles_current_location_id_fkey;

-- Recreate the constraint with SET NULL on delete
ALTER TABLE public.user_profiles 
ADD CONSTRAINT user_profiles_current_location_id_fkey 
FOREIGN KEY (current_location_id) 
REFERENCES public.locations(id) 
ON DELETE SET NULL 
ON UPDATE CASCADE;

-- Also check and fix the location_id constraint if it still exists
ALTER TABLE public.user_profiles 
DROP CONSTRAINT IF EXISTS user_profiles_location_id_fkey;

-- Create a function to handle location deletion safely
CREATE OR REPLACE FUNCTION public.handle_location_deletion()
RETURNS TRIGGER AS $$
BEGIN
    -- When a location is deleted, we need to:
    -- 1. Set current_location_id to NULL for affected users
    -- 2. Remove location assignments
    -- 3. Log the activity
    
    -- Update users who had this as their current location
    UPDATE public.user_profiles 
    SET current_location_id = NULL 
    WHERE current_location_id = OLD.id;
    
    -- Remove location assignments (this should cascade automatically)
    DELETE FROM public.user_location_assignments 
    WHERE location_id = OLD.id;
    
    -- Log activity for affected users
    INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
    SELECT 
        up.id,
        NULL,
        'location_removed',
        'Location "' || OLD.name || '" was deleted and removed from user assignments'
    FROM public.user_profiles up
    WHERE up.current_location_id IS NULL 
      AND EXISTS (
          SELECT 1 FROM public.user_location_assignments ula 
          WHERE ula.user_id = up.id AND ula.location_id = OLD.id
      );
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for location deletion
DROP TRIGGER IF EXISTS trigger_handle_location_deletion ON public.locations;
CREATE TRIGGER trigger_handle_location_deletion
    BEFORE DELETE ON public.locations
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_location_deletion();

-- Create a function to safely deactivate locations instead of deleting
CREATE OR REPLACE FUNCTION public.safely_deactivate_location(location_id UUID)
RETURNS JSON AS $$
DECLARE
    affected_users INTEGER;
    location_name TEXT;
BEGIN
    -- Get location name for logging
    SELECT name INTO location_name FROM public.locations WHERE id = location_id;
    
    IF location_name IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Location not found');
    END IF;
    
    -- Count affected users
    SELECT COUNT(*) INTO affected_users 
    FROM public.user_profiles 
    WHERE current_location_id = location_id;
    
    -- Deactivate the location instead of deleting
    UPDATE public.locations 
    SET is_active = false, 
        updated_at = NOW()
    WHERE id = location_id;
    
    -- Clear current location for affected users
    UPDATE public.user_profiles 
    SET current_location_id = NULL 
    WHERE current_location_id = location_id;
    
    -- Log the deactivation
    INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
    SELECT 
        up.id,
        location_id,
        'location_deactivated',
        'Location "' || location_name || '" was deactivated'
    FROM public.user_profiles up
    JOIN public.user_location_assignments ula ON up.id = ula.user_id
    WHERE ula.location_id = location_id;
    
    RETURN json_build_object(
        'success', true, 
        'affected_users', affected_users,
        'location_name', location_name,
        'action', 'deactivated'
    );
END;
$$ LANGUAGE plpgsql;

-- Create a function to safely delete locations (only if no users assigned)
CREATE OR REPLACE FUNCTION public.safely_delete_location(location_id UUID)
RETURNS JSON AS $$
DECLARE
    assigned_users INTEGER;
    current_users INTEGER;
    location_name TEXT;
BEGIN
    -- Get location name for logging
    SELECT name INTO location_name FROM public.locations WHERE id = location_id;
    
    IF location_name IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Location not found');
    END IF;
    
    -- Count users with assignments
    SELECT COUNT(*) INTO assigned_users 
    FROM public.user_location_assignments 
    WHERE location_id = location_id;
    
    -- Count users with this as current location
    SELECT COUNT(*) INTO current_users 
    FROM public.user_profiles 
    WHERE current_location_id = location_id;
    
    -- If users are assigned, suggest deactivation instead
    IF assigned_users > 0 OR current_users > 0 THEN
        RETURN json_build_object(
            'success', false, 
            'error', 'Cannot delete location with assigned users. Consider deactivating instead.',
            'assigned_users', assigned_users,
            'current_users', current_users,
            'suggestion', 'deactivate'
        );
    END IF;
    
    -- Safe to delete - no users assigned
    DELETE FROM public.locations WHERE id = location_id;
    
    RETURN json_build_object(
        'success', true, 
        'location_name', location_name,
        'action', 'deleted'
    );
END;
$$ LANGUAGE plpgsql;

-- Update RLS policies to handle the new constraints
DROP POLICY IF EXISTS "Admins can manage locations" ON public.locations;
CREATE POLICY "Admins can manage locations" ON public.locations
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Verification
SELECT 'Foreign Key Constraints Fixed' as status;

-- Show current constraints
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS references_table,
    ccu.column_name AS references_field,
    rc.delete_rule,
    rc.update_rule
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu 
    ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints rc 
    ON tc.constraint_name = rc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name = 'user_profiles'
    AND kcu.column_name = 'current_location_id';
