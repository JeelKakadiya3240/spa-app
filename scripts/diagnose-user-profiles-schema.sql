-- Diagnose the current user_profiles table schema
-- This will help us understand what columns exist

-- Check table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;

-- Check if we have the expected columns
SELECT 
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'first_name'
    ) THEN 'EXISTS' ELSE 'MISSING' END as first_name_status,
    
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'last_name'
    ) THEN 'EXISTS' ELSE 'MISSING' END as last_name_status,
    
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'full_name'
    ) THEN 'EXISTS' ELSE 'MISSING' END as full_name_status,
    
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'location_ids'
    ) THEN 'EXISTS' ELSE 'MISSING' END as location_ids_status,
    
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'current_location_id'
    ) THEN 'EXISTS' ELSE 'MISSING' END as current_location_id_status,
    
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' AND column_name = 'view_all_locations'
    ) THEN 'EXISTS' ELSE 'MISSING' END as view_all_locations_status;

-- Show current user data to understand the structure
SELECT 
    id,
    email,
    first_name,
    last_name,
    role,
    location_ids,
    current_location_id,
    view_all_locations,
    is_active,
    created_at
FROM user_profiles 
ORDER BY created_at
LIMIT 5;
