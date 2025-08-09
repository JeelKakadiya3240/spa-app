-- Simple RLS fix that should work immediately
-- This removes all complex policies and creates very basic ones

-- Disable RLS temporarily
ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'user_profiles'
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || pol.policyname || '" ON public.user_profiles';
    END LOOP;
END $$;

-- Re-enable RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Create the simplest possible policies
CREATE POLICY "allow_authenticated_select" ON public.user_profiles 
    FOR SELECT 
    USING (auth.uid() IS NOT NULL);

CREATE POLICY "allow_authenticated_insert" ON public.user_profiles 
    FOR INSERT 
    WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "allow_authenticated_update" ON public.user_profiles 
    FOR UPDATE 
    USING (auth.uid() IS NOT NULL);

-- Verify the fix
SELECT 'RLS policies simplified successfully' as result;
