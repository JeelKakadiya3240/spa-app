-- Database Structure Discovery Script
-- This script explores the existing database structure to understand what tables exist

SELECT 'Starting database structure discovery...' as info;

-- 1. List all tables in the current schema
SELECT 'Step 1: Listing all tables' as step;
SELECT table_name, table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- 2. Check specifically for user-related tables
SELECT 'Step 2: Checking for user-related tables' as step;
SELECT table_name
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND (
    table_name LIKE '%user%' OR 
    table_name LIKE '%profile%' OR 
    table_name LIKE '%staff%' OR
    table_name = 'users'
)
ORDER BY table_name;

-- 3. Check for client-related tables
SELECT 'Step 3: Checking for client-related tables' as step;
SELECT table_name
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND (
    table_name LIKE '%client%' OR 
    table_name LIKE '%customer%'
)
ORDER BY table_name;

-- 4. Check for room-related tables
SELECT 'Step 4: Checking for room-related tables' as step;
SELECT table_name
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND (
    table_name LIKE '%room%' OR 
    table_name LIKE '%location%' OR
    table_name LIKE '%space%'
)
ORDER BY table_name;

-- 5. Show structure of client_profiles table (we know this exists)
SELECT 'Step 5: Structure of client_profiles table' as step;
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'client_profiles' 
ORDER BY ordinal_position;

-- 6. Check for existing booking-related tables
SELECT 'Step 6: Checking for existing booking-related tables' as step;
SELECT table_name
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND (
    table_name LIKE '%booking%' OR 
    table_name LIKE '%appointment%' OR
    table_name LIKE '%reservation%'
)
ORDER BY table_name;

-- 7. Check for existing functions that might conflict
SELECT 'Step 7: Checking for existing functions' as step;
SELECT routine_name, routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND (
    routine_name LIKE '%booking%' OR 
    routine_name LIKE '%room%' OR
    routine_name LIKE '%availability%'
)
ORDER BY routine_name;

SELECT 'Database structure discovery completed!' as final_status;
