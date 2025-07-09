-- Diagnose and provide instructions for fixing service role connection issue
-- The problem is using postgres connection instead of Supabase service role

-- Step 1: Show current connection details
SELECT 
    'Current Connection Analysis' as analysis_type,
    current_user as database_user,
    session_user as session_user,
    current_database() as database_name,
    version() as postgres_version;

-- Step 2: Check what type of connection this is
SELECT 
    'Connection Type Analysis' as analysis_type,
    CASE 
        WHEN current_user = 'postgres' THEN 'PROBLEM: Direct postgres superuser connection'
        WHEN current_user LIKE 'service_role%' THEN 'GOOD: Supabase service role connection'
        WHEN current_user LIKE 'supabase_%' THEN 'GOOD: Supabase managed connection'
        WHEN current_user = 'authenticator' THEN 'GOOD: Supabase authenticator role'
        ELSE 'UNKNOWN: ' || current_user || ' - check if this is correct'
    END as connection_status;

-- Step 3: Test auth schema access
SELECT 
    'Auth Schema Access' as test_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.schemata 
            WHERE schema_name = 'auth'
        ) THEN 'Can see auth schema'
        ELSE 'Cannot see auth schema'
    END as schema_access,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'auth' AND table_name = 'users'
        ) THEN 'Can see auth.users table'
        ELSE 'Cannot see auth.users table'
    END as table_access;

-- Step 4: Check if we can read auth.users
SELECT 
    'Auth Users Read Test' as test_type,
    COUNT(*) as auth_users_count,
    'If this shows a number, we can read auth.users' as note
FROM auth.users;

-- Step 5: Show the problem and solution
SELECT 
    'Problem Diagnosis' as diagnosis_type,
    'You are connected as: ' || current_user as current_connection,
    CASE 
        WHEN current_user = 'postgres' THEN 'This is a direct postgres connection - WRONG for Supabase'
        ELSE 'This connection type may be OK'
    END as problem_description;

-- Step 6: Provide the solution
SELECT 
    'Solution Steps' as solution_type,
    '1. Your API route should use createClient() from @/lib/supabase' as step_1,
    '2. Make sure SUPABASE_SERVICE_ROLE_KEY env var is set' as step_2,
    '3. Do NOT use direct postgres connection strings' as step_3,
    '4. The service role key should start with "eyJ..."' as step_4;

-- Step 7: Show what the correct setup looks like
SELECT 
    'Correct Setup Example' as example_type,
    'Environment Variables:' as env_title,
    'SUPABASE_URL=https://your-project.supabase.co' as env_1,
    'SUPABASE_SERVICE_ROLE_KEY=eyJ...(long JWT token)' as env_2,
    'NOT: DATABASE_URL=postgresql://postgres:...' as what_not_to_use;

-- Step 8: Check if service role key is being used correctly
SELECT 
    'Service Role Key Check' as check_type,
    'Go to Supabase Dashboard > Settings > API' as instruction_1,
    'Copy the "service_role" key (NOT anon key)' as instruction_2,
    'Set it as SUPABASE_SERVICE_ROLE_KEY environment variable' as instruction_3,
    'Restart your Next.js development server' as instruction_4;

-- Step 9: Final recommendations
SELECT 
    'Final Recommendations' as recommendations_type,
    'The auth.admin.createUser() function REQUIRES service role permissions' as requirement,
    'Direct postgres connections do NOT have these permissions' as limitation,
    'Use Supabase client with service role key in your API routes' as solution,
    'Check your /app/api/users/route.ts file uses createClient() properly' as action_needed;
