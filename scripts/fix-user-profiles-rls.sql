-- Check current RLS status for user_profiles table
SELECT 
    schemaname,
    tablename,
    pg_class.relrowsecurity as rls_enabled,
    pg_class.relforcerowsecurity as rls_forced
FROM pg_tables 
LEFT JOIN pg_class ON pg_class.relname = pg_tables.tablename
LEFT JOIN pg_namespace ON pg_class.relnamespace = pg_namespace.oid
WHERE tablename = 'user_profiles' 
AND pg_namespace.nspname = 'public';

-- Check existing policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'user_profiles';

-- Drop existing restrictive policies if they exist
DROP POLICY IF EXISTS "Users can only see their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can only update their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Only authenticated users can read profiles" ON user_profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON user_profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON user_profiles;
DROP POLICY IF EXISTS "Enable update for users based on email" ON user_profiles;

-- Create policies that allow service role and authenticated users to access profiles
CREATE POLICY "Allow service role full access to user_profiles" ON user_profiles
    FOR ALL 
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow authenticated users to read all profiles" ON user_profiles
    FOR SELECT 
    TO authenticated
    USING (true);

-- Allow anon users to read profiles for login purposes (THIS IS KEY FOR LOGIN)
CREATE POLICY "Allow anon users to read profiles for authentication" ON user_profiles
    FOR SELECT 
    TO anon
    USING (true);

-- Fixed policy with proper type casting for UUID comparison
CREATE POLICY "Allow users to update their own profile" ON user_profiles
    FOR UPDATE 
    TO authenticated
    USING (auth.uid() = id::uuid OR auth.email() = email)
    WITH CHECK (auth.uid() = id::uuid OR auth.email() = email);

-- Verify the policies were created
SELECT 'Policies after update:' as info;
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'user_profiles';

-- Test query to verify access works now
SELECT 'Test query results:' as info;
SELECT id, email, full_name, role, is_active 
FROM user_profiles 
LIMIT 5;
