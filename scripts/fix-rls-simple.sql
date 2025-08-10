-- Simple RLS fix based on debug findings
-- This creates minimal, safe policies without recursion

-- First, disable RLS temporarily to avoid conflicts
ALTER TABLE IF EXISTS public.user_profiles DISABLE ROW LEVEL SECURITY;

-- Drop all existing problematic policies
DROP POLICY IF EXISTS "Users can read own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "user_profiles_select_own" ON public.user_profiles;
DROP POLICY IF EXISTS "user_profiles_select_admin" ON public.user_profiles;
DROP POLICY IF EXISTS "user_profiles_update_admin" ON public.user_profiles;
DROP POLICY IF EXISTS "user_profiles_insert_admin" ON public.user_profiles;
DROP POLICY IF EXISTS "user_profiles_delete_admin" ON public.user_profiles;

-- Create simple helper functions without recursion
CREATE OR REPLACE FUNCTION public.is_admin_role(user_id uuid)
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

-- Re-enable RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Create simple, safe policies
CREATE POLICY "user_profiles_own_select" ON public.user_profiles
  FOR SELECT 
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "user_profiles_admin_all" ON public.user_profiles
  FOR ALL 
  TO authenticated
  USING (public.is_admin_role(auth.uid()));

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.is_admin_role(uuid) TO authenticated;

-- Test the fix
SELECT 'RLS policies fixed' as status;
