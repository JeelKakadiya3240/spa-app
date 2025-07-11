-- Check the actual structure of client-related tables
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('client_profiles', 'users')
    AND table_schema IN ('public', 'auth')
ORDER BY table_name, ordinal_position;

-- Check if client_profiles table exists and has data
SELECT COUNT(*) as client_count FROM client_profiles;

-- Show sample client data structure
SELECT * FROM client_profiles LIMIT 3;

-- Check what tables exist related to clients
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_name LIKE '%client%';
