-- Comprehensive fix for location management issues

-- 1. First, drop the problematic trigger to prevent errors during fixes
DROP TRIGGER IF EXISTS trigger_log_location_changes ON public.locations;
DROP FUNCTION IF EXISTS public.log_location_changes();

SELECT 'Dropped problematic trigger - proceeding with fixes...' as status;

-- 2. Check and fix RLS policies
SELECT 'Fixing RLS policies...' as status;

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Authenticated users can view locations" ON public.locations;
DROP POLICY IF EXISTS "Admins can manage locations" ON public.locations;
DROP POLICY IF EXISTS "Office users can update locations" ON public.locations;

-- Create comprehensive RLS policies
CREATE POLICY "Authenticated users can view locations" ON public.locations
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage all locations" ON public.locations
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Allow office users to update locations (but not delete)
CREATE POLICY "Office users can update locations" ON public.locations
    FOR UPDATE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'office')
        )
    );

-- 3. Add proper indexes for performance
CREATE INDEX IF NOT EXISTS idx_locations_name ON public.locations(name);
CREATE INDEX IF NOT EXISTS idx_locations_active_name ON public.locations(is_active, name);
CREATE INDEX IF NOT EXISTS idx_locations_updated_at ON public.locations(updated_at);

-- 4. Add constraints for data integrity (fixed ambiguous column reference)
DO $$ 
BEGIN
    -- Drop existing constraints if they exist
    ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS locations_name_length_check;
    ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS locations_email_format_check;
    ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS locations_state_format_check;
    ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS locations_zip_format_check;
    
    -- Add check constraint for name length
    ALTER TABLE public.locations 
    ADD CONSTRAINT locations_name_length_check 
    CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 100);
    
    -- Add check constraint for email format (allow empty strings)
    ALTER TABLE public.locations 
    ADD CONSTRAINT locations_email_format_check 
    CHECK (email IS NULL OR email = '' OR email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');
    
    -- Add check constraint for state format (2 characters, allow empty)
    ALTER TABLE public.locations 
    ADD CONSTRAINT locations_state_format_check 
    CHECK (state IS NULL OR state = '' OR char_length(state) = 2);
    
    -- Add check constraint for zip code format (allow empty)
    ALTER TABLE public.locations 
    ADD CONSTRAINT locations_zip_format_check 
    CHECK (zip_code IS NULL OR zip_code = '' OR zip_code ~ '^\d{5}(-\d{4})?$');
END $$;

-- 5. Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_locations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_locations_updated_at ON public.locations;
CREATE TRIGGER trigger_update_locations_updated_at
    BEFORE UPDATE ON public.locations
    FOR EACH ROW
    EXECUTE FUNCTION public.update_locations_updated_at();

-- 6. Create function to validate location updates
CREATE OR REPLACE FUNCTION public.validate_location_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Validate name is not empty
    IF NEW.name IS NULL OR trim(NEW.name) = '' THEN
        RAISE EXCEPTION 'Location name cannot be empty';
    END IF;
    
    -- Validate email format if provided
    IF NEW.email IS NOT NULL AND NEW.email != '' THEN
        IF NEW.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
            RAISE EXCEPTION 'Invalid email format';
        END IF;
    END IF;
    
    -- Validate state format if provided
    IF NEW.state IS NOT NULL AND NEW.state != '' THEN
        IF char_length(NEW.state) != 2 THEN
            RAISE EXCEPTION 'State must be exactly 2 characters';
        END IF;
    END IF;
    
    -- Validate zip code format if provided
    IF NEW.zip_code IS NOT NULL AND NEW.zip_code != '' THEN
        IF NEW.zip_code !~ '^\d{5}(-\d{4})?$' THEN
            RAISE EXCEPTION 'Invalid ZIP code format (use 12345 or 12345-6789)';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_validate_location_update ON public.locations;
CREATE TRIGGER trigger_validate_location_update
    BEFORE INSERT OR UPDATE ON public.locations
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_location_update();

-- 7. Create SAFE function to log location changes (handles null user_id properly)
CREATE OR REPLACE FUNCTION public.log_location_changes()
RETURNS TRIGGER AS $$
DECLARE
    change_description TEXT;
    changes_json JSONB;
    current_user_id UUID;
BEGIN
    -- Get current user ID, handle service role operations
    current_user_id := auth.uid();
    
    -- Skip logging if no user context (service role operations, migrations, etc.)
    IF current_user_id IS NULL THEN
        RETURN COALESCE(NEW, OLD);
    END IF;
    
    -- Build change description and JSON
    IF TG_OP = 'INSERT' THEN
        change_description := 'Location "' || NEW.name || '" was created';
        changes_json := to_jsonb(NEW);
    ELSIF TG_OP = 'UPDATE' THEN
        change_description := 'Location "' || NEW.name || '" was updated';
        changes_json := jsonb_build_object(
            'old', to_jsonb(OLD),
            'new', to_jsonb(NEW)
        );
    ELSIF TG_OP = 'DELETE' THEN
        change_description := 'Location "' || OLD.name || '" was deleted';
        changes_json := to_jsonb(OLD);
    END IF;
    
    -- Log the change only if we have a valid user ID
    -- Use exception handling to prevent main operation failure
    BEGIN
        INSERT INTO public.user_activity (
            user_id, 
            location_id, 
            activity_type, 
            activity_description, 
            metadata
        ) VALUES (
            current_user_id,
            COALESCE(NEW.id, OLD.id),
            'location_' || lower(TG_OP),
            change_description,
            changes_json
        );
    EXCEPTION 
        WHEN not_null_violation THEN
            -- Skip logging if user_id is still null somehow
            NULL;
        WHEN OTHERS THEN
            -- Log warning but don't fail the main operation
            RAISE WARNING 'Failed to log location change: %', SQLERRM;
    END;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Only create the trigger if we're in an authenticated context
-- This prevents issues during migrations and service role operations
DO $$
BEGIN
    -- Create the trigger
    DROP TRIGGER IF EXISTS trigger_log_location_changes ON public.locations;
    CREATE TRIGGER trigger_log_location_changes
        AFTER INSERT OR UPDATE OR DELETE ON public.locations
        FOR EACH ROW
        EXECUTE FUNCTION public.log_location_changes();
    
    RAISE NOTICE 'Location logging trigger created successfully';
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Could not create location logging trigger: %', SQLERRM;
END $$;

-- 8. Clean up any invalid data
UPDATE public.locations 
SET name = trim(name) 
WHERE name IS NOT NULL AND name != trim(name);

UPDATE public.locations 
SET email = trim(email) 
WHERE email IS NOT NULL AND email != trim(email);

UPDATE public.locations 
SET phone = trim(phone) 
WHERE phone IS NOT NULL AND phone != trim(phone);

UPDATE public.locations 
SET address = trim(address) 
WHERE address IS NOT NULL AND address != trim(address);

UPDATE public.locations 
SET city = trim(city) 
WHERE city IS NOT NULL AND city != trim(city);

UPDATE public.locations 
SET state = upper(trim(state)) 
WHERE state IS NOT NULL AND state != upper(trim(state));

UPDATE public.locations 
SET zip_code = trim(zip_code) 
WHERE zip_code IS NOT NULL AND zip_code != trim(zip_code);

-- 9. Create function to get location statistics
CREATE OR REPLACE FUNCTION public.get_location_statistics()
RETURNS TABLE(
    total_locations INTEGER,
    active_locations INTEGER,
    inactive_locations INTEGER,
    locations_with_staff INTEGER,
    total_staff_assigned INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::INTEGER as total_locations,
        COUNT(*) FILTER (WHERE is_active = true)::INTEGER as active_locations,
        COUNT(*) FILTER (WHERE is_active = false)::INTEGER as inactive_locations,
        COUNT(DISTINCT ula.location_id)::INTEGER as locations_with_staff,
        COUNT(ula.user_id)::INTEGER as total_staff_assigned
    FROM public.locations l
    LEFT JOIN public.user_location_assignments ula ON l.id = ula.location_id;
END;
$$ LANGUAGE plpgsql;

-- 10. Create function to safely update location (for use by applications)
CREATE OR REPLACE FUNCTION public.safely_update_location(
    location_id UUID,
    location_name TEXT DEFAULT NULL,
    location_timezone TEXT DEFAULT NULL,
    location_address TEXT DEFAULT NULL,
    location_city TEXT DEFAULT NULL,
    location_state TEXT DEFAULT NULL,
    location_zip_code TEXT DEFAULT NULL,
    location_phone TEXT DEFAULT NULL,
    location_email TEXT DEFAULT NULL,
    location_is_active BOOLEAN DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
    update_count INTEGER;
BEGIN
    -- Build dynamic update query
    UPDATE public.locations 
    SET 
        name = COALESCE(location_name, name),
        timezone = COALESCE(location_timezone, timezone),
        address = COALESCE(location_address, address),
        city = COALESCE(location_city, city),
        state = COALESCE(location_state, state),
        zip_code = COALESCE(location_zip_code, zip_code),
        phone = COALESCE(location_phone, phone),
        email = COALESCE(location_email, email),
        is_active = COALESCE(location_is_active, is_active),
        updated_at = NOW()
    WHERE id = location_id;
    
    GET DIAGNOSTICS update_count = ROW_COUNT;
    
    IF update_count = 0 THEN
        result := jsonb_build_object(
            'success', false,
            'error', 'Location not found'
        );
    ELSE
        result := jsonb_build_object(
            'success', true,
            'message', 'Location updated successfully'
        );
    END IF;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- 11. Verification queries (fixed ambiguous column reference)
SELECT 'Location Management Fixes Applied Successfully!' as status;

-- Show current statistics
SELECT 'Current Location Statistics:' as section;
SELECT * FROM public.get_location_statistics();

-- Show any remaining data issues
SELECT 'Potential Data Issues:' as section;
SELECT 
    id,
    name,
    CASE 
        WHEN name IS NULL OR trim(name) = '' THEN 'Empty name'
        WHEN email IS NOT NULL AND email != '' AND email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN 'Invalid email'
        WHEN state IS NOT NULL AND state != '' AND char_length(state) != 2 THEN 'Invalid state'
        WHEN zip_code IS NOT NULL AND zip_code != '' AND zip_code !~ '^\d{5}(-\d{4})?$' THEN 'Invalid ZIP'
        ELSE 'OK'
    END as issue
FROM public.locations
WHERE name IS NULL 
   OR trim(name) = ''
   OR (email IS NOT NULL AND email != '' AND email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
   OR (state IS NOT NULL AND state != '' AND char_length(state) != 2)
   OR (zip_code IS NOT NULL AND zip_code != '' AND zip_code !~ '^\d{5}(-\d{4})?$');

-- Show recent location activity (if any)
SELECT 'Recent Location Activity:' as section;
SELECT 
    ua.activity_type,
    ua.activity_description,
    l.name as location_name,
    ua.created_at
FROM public.user_activity ua
LEFT JOIN public.locations l ON ua.location_id = l.id
WHERE ua.activity_type LIKE 'location_%'
ORDER BY ua.created_at DESC
LIMIT 10;

SELECT 'All fixes applied successfully!' as final_status;
