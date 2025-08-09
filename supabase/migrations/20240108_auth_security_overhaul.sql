-- Enable RLS on core tables (only if they exist)
DO $$
BEGIN
    -- Enable RLS on user_profiles
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_profiles') THEN
        ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
    END IF;

    -- Enable RLS on locations
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') THEN
        ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
    END IF;

    -- Enable RLS on client_profiles (not clients)
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'client_profiles') THEN
        ALTER TABLE public.client_profiles ENABLE ROW LEVEL SECURITY;
    END IF;

    -- Enable RLS on treatments
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'treatments') THEN
        ALTER TABLE public.treatments ENABLE ROW LEVEL SECURITY;
    END IF;

    -- Enable RLS on appointments
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'appointments') THEN
        ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
    END IF;
END
$$;

-- Create the current_user_context function
CREATE OR REPLACE FUNCTION public.current_user_context()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_record RECORD;
    result jsonb;
BEGIN
    -- Get user profile information
    SELECT id, role, current_location_id, view_all_locations, is_active
    INTO user_record
    FROM public.user_profiles
    WHERE id = auth.uid() AND is_active = true;

    -- If no profile found, return minimal context
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'user_id', auth.uid(),
            'role', null,
            'current_location_id', null,
            'view_all_locations', false,
            'locations', '[]'::jsonb
        );
    END IF;

    -- Build the result
    result := jsonb_build_object(
        'user_id', user_record.id,
        'role', user_record.role,
        'current_location_id', user_record.current_location_id,
        'view_all_locations', user_record.view_all_locations,
        'locations', '[]'::jsonb
    );

    RETURN result;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.current_user_context() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.current_user_context() FROM public;

-- Create profile bootstrap trigger function
CREATE OR REPLACE FUNCTION public.ensure_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.user_profiles (
        id,
        email,
        full_name,
        role,
        is_active
    ) VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        'staff',
        true
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

-- Create the trigger on auth.users
DROP TRIGGER IF EXISTS ensure_user_profile_trigger ON auth.users;
CREATE TRIGGER ensure_user_profile_trigger
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.ensure_user_profile();

-- RLS Policies for user_profiles
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_profiles') THEN
        -- Drop existing policies
        DROP POLICY IF EXISTS "Users can read own profile" ON public.user_profiles;
        DROP POLICY IF EXISTS "Admins can read all profiles" ON public.user_profiles;
        DROP POLICY IF EXISTS "Admins can update all profiles" ON public.user_profiles;
        DROP POLICY IF EXISTS "Admins can insert profiles" ON public.user_profiles;

        -- Self read policy
        CREATE POLICY "Users can read own profile" ON public.user_profiles
            FOR SELECT USING (id = auth.uid());

        -- Admin read all policy
        CREATE POLICY "Admins can read all profiles" ON public.user_profiles
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner') 
                    AND p.is_active = true
                )
            );

        -- Admin update policy
        CREATE POLICY "Admins can update all profiles" ON public.user_profiles
            FOR UPDATE USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner') 
                    AND p.is_active = true
                )
            );

        -- Admin insert policy
        CREATE POLICY "Admins can insert profiles" ON public.user_profiles
            FOR INSERT WITH CHECK (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner') 
                    AND p.is_active = true
                )
            );
    END IF;
END
$$;

-- RLS Policies for locations
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') THEN
        -- Drop existing policies
        DROP POLICY IF EXISTS "All authenticated users can read active locations" ON public.locations;
        DROP POLICY IF EXISTS "Admins can manage locations" ON public.locations;

        -- Read policy for all authenticated users
        CREATE POLICY "All authenticated users can read active locations" ON public.locations
            FOR SELECT USING (is_active = true AND auth.uid() IS NOT NULL);

        -- Admin management policy
        CREATE POLICY "Admins can manage locations" ON public.locations
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner') 
                    AND p.is_active = true
                )
            );
    END IF;
END
$$;

-- RLS Policies for treatments
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'treatments') THEN
        -- Drop existing policies
        DROP POLICY IF EXISTS "All authenticated users can read active treatments" ON public.treatments;
        DROP POLICY IF EXISTS "Staff can manage treatments" ON public.treatments;

        -- Read policy for all authenticated users
        CREATE POLICY "All authenticated users can read active treatments" ON public.treatments
            FOR SELECT USING (is_active = true AND auth.uid() IS NOT NULL);

        -- Staff management policy
        CREATE POLICY "Staff can manage treatments" ON public.treatments
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner', 'manager', 'staff') 
                    AND p.is_active = true
                )
            );
    END IF;
END
$$;

-- RLS Policies for client_profiles
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'client_profiles') THEN
        -- Drop existing policies
        DROP POLICY IF EXISTS "Staff can read client profiles" ON public.client_profiles;
        DROP POLICY IF EXISTS "Staff can manage client profiles" ON public.client_profiles;

        -- Read policy for staff
        CREATE POLICY "Staff can read client profiles" ON public.client_profiles
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner', 'manager', 'staff') 
                    AND p.is_active = true
                )
            );

        -- Management policy for staff
        CREATE POLICY "Staff can manage client profiles" ON public.client_profiles
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner', 'manager', 'staff') 
                    AND p.is_active = true
                )
            );
    END IF;
END
$$;

-- RLS Policies for appointments
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'appointments') THEN
        -- Drop existing policies
        DROP POLICY IF EXISTS "Staff can read appointments" ON public.appointments;
        DROP POLICY IF EXISTS "Staff can manage appointments" ON public.appointments;

        -- Read policy for staff
        CREATE POLICY "Staff can read appointments" ON public.appointments
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner', 'manager', 'staff') 
                    AND p.is_active = true
                )
            );

        -- Management policy for staff
        CREATE POLICY "Staff can manage appointments" ON public.appointments
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles p 
                    WHERE p.id = auth.uid() 
                    AND p.role IN ('admin', 'owner', 'manager', 'staff') 
                    AND p.is_active = true
                )
            );
    END IF;
END
$$;
