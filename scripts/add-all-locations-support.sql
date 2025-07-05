-- Add support for "all locations" view without breaking UUID constraints
-- We'll use a special approach that doesn't store "all" in the database

-- Add a new column to track if user wants all locations view
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'view_all_locations') THEN
        ALTER TABLE public.user_profiles ADD COLUMN view_all_locations BOOLEAN DEFAULT false;
    END IF;
END $$;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_view_all_locations ON public.user_profiles(view_all_locations);

-- Update existing admin and office users to have view_all_locations capability
UPDATE public.user_profiles 
SET view_all_locations = true 
WHERE role IN ('admin', 'office');

-- Create function to handle location switching with "all locations" support
CREATE OR REPLACE FUNCTION public.set_user_location_context(
    user_id UUID,
    location_id TEXT,
    user_role TEXT
)
RETURNS JSON AS $$
BEGIN
    -- Handle "all locations" case for admin/office users
    IF location_id = 'all' AND user_role IN ('admin', 'office') THEN
        UPDATE public.user_profiles 
        SET view_all_locations = true,
            current_location_id = NULL
        WHERE id = user_id;
        
        RETURN json_build_object('success', true, 'context', 'all_locations');
    END IF;
    
    -- Handle specific location selection
    IF location_id != 'all' THEN
        -- Validate that the location exists and is active
        IF NOT EXISTS (SELECT 1 FROM public.locations WHERE id = location_id::UUID AND is_active = true) THEN
            RETURN json_build_object('success', false, 'error', 'Location not found or inactive');
        END IF;
        
        -- For staff users, validate they have access to this location
        IF user_role IN ('aesthetician', 'consultant') THEN
            IF NOT EXISTS (
                SELECT 1 FROM public.user_location_assignments 
                WHERE user_id = user_id AND location_id = location_id::UUID
            ) THEN
                RETURN json_build_object('success', false, 'error', 'Access denied to this location');
            END IF;
        END IF;
        
        -- Set the specific location
        UPDATE public.user_profiles 
        SET current_location_id = location_id::UUID,
            view_all_locations = false
        WHERE id = user_id;
        
        RETURN json_build_object('success', true, 'context', 'specific_location');
    END IF;
    
    RETURN json_build_object('success', false, 'error', 'Invalid location selection');
END;
$$ LANGUAGE plpgsql;

-- Create function to get user's current location context
CREATE OR REPLACE FUNCTION public.get_user_location_context(user_id UUID)
RETURNS JSON AS $$
DECLARE
    user_record RECORD;
    location_record RECORD;
BEGIN
    -- Get user profile
    SELECT * INTO user_record FROM public.user_profiles WHERE id = user_id;
    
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
        SELECT * INTO location_record FROM public.locations WHERE id = user_record.current_location_id;
        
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
SELECT 'All Locations Support Added' as status;
SELECT COUNT(*) as users_with_all_locations_access FROM public.user_profiles WHERE view_all_locations = true;
