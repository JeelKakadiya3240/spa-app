-- Enable RLS on user_profiles table (if not already enabled)
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow users to read their own profile
CREATE POLICY "Users can view own profile" ON public.user_profiles
    FOR SELECT USING (auth.uid() = id);

-- Policy 2: Allow users to update their own profile
CREATE POLICY "Users can update own profile" ON public.user_profiles
    FOR UPDATE USING (auth.uid() = id);

-- Policy 3: Allow authenticated users to insert their own profile
-- This is crucial for the signup/profile creation process
CREATE POLICY "Users can insert own profile" ON public.user_profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Policy 4: Allow service role to manage all profiles (for admin operations)
-- This allows server-side operations and admin functions
CREATE POLICY "Service role can manage all profiles" ON public.user_profiles
    FOR ALL USING (auth.role() = 'service_role');

-- Policy 5: Allow authenticated users to read all profiles (optional - for admin features)
-- Comment this out if you want stricter access control
CREATE POLICY "Authenticated users can view all profiles" ON public.user_profiles
    FOR SELECT TO authenticated USING (true);
