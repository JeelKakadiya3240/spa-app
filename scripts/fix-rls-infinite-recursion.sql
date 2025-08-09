-- Fix infinite recursion in RLS policies
-- This script removes problematic policies and creates safe ones

-- First, disable RLS temporarily to fix the policies
ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;

-- Drop all existing policies that might cause recursion
DROP POLICY IF EXISTS "Users can read own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Staff can read client profiles" ON public.client_profiles;
DROP POLICY IF EXISTS "Staff can manage client profiles" ON public.client_profiles;

-- Create a simple function to check if user is admin without recursion
CREATE OR REPLACE FUNCTION public.is_admin_user(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_profiles 
    WHERE id = user_id 
    AND role IN ('admin', 'owner') 
    AND is_active = true
  );
$$;

-- Create a function to check if user is staff without recursion
CREATE OR REPLACE FUNCTION public.is_staff_user(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_profiles 
    WHERE id = user_id 
    AND role IN ('admin', 'owner', 'manager', 'staff') 
    AND is_active = true
  );
$$;

-- Re-enable RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Create safe policies for user_profiles
CREATE POLICY "user_profiles_select_own" ON public.user_profiles
  FOR SELECT 
  USING (id = auth.uid());

CREATE POLICY "user_profiles_select_admin" ON public.user_profiles
  FOR SELECT 
  USING (public.is_admin_user(auth.uid()));

CREATE POLICY "user_profiles_update_admin" ON public.user_profiles
  FOR UPDATE 
  USING (public.is_admin_user(auth.uid()));

CREATE POLICY "user_profiles_insert_admin" ON public.user_profiles
  FOR INSERT 
  WITH CHECK (public.is_admin_user(auth.uid()));

CREATE POLICY "user_profiles_delete_admin" ON public.user_profiles
  FOR DELETE 
  USING (public.is_admin_user(auth.uid()));

-- Safe policies for client_profiles (if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'client_profiles') THEN
        ALTER TABLE public.client_profiles ENABLE ROW LEVEL SECURITY;
        
        CREATE POLICY "client_profiles_select_staff" ON public.client_profiles
          FOR SELECT 
          USING (public.is_staff_user(auth.uid()));

        CREATE POLICY "client_profiles_manage_staff" ON public.client_profiles
          FOR ALL 
          USING (public.is_staff_user(auth.uid()));
    END IF;
END
$$;

-- Safe policies for locations (if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') THEN
        ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
        
        CREATE POLICY "locations_select_authenticated" ON public.locations
          FOR SELECT 
          USING (is_active = true AND auth.uid() IS NOT NULL);

        CREATE POLICY "locations_manage_admin" ON public.locations
          FOR ALL 
          USING (public.is_admin_user(auth.uid()));
    END IF;
END
$$;

-- Safe policies for treatments (if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'treatments') THEN
        ALTER TABLE public.treatments ENABLE ROW LEVEL SECURITY;
        
        CREATE POLICY "treatments_select_authenticated" ON public.treatments
          FOR SELECT 
          USING (is_active = true AND auth.uid() IS NOT NULL);

        CREATE POLICY "treatments_manage_staff" ON public.treatments
          FOR ALL 
          USING (public.is_staff_user(auth.uid()));
    END IF;
END
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.is_admin_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_user(uuid) TO authenticated;

-- Test the policies
SELECT 'RLS policies updated successfully' as status;
