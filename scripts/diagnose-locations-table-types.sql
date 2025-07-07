-- Check the actual column types in the locations table to fix function type mismatch
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check user_location_assignments table structure
SELECT 
    'user_location_assignments' as table_name,
    column_name,
    data_type,
    character_maximum_length,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check user_profiles table structure
SELECT 
    'user_profiles' as table_name,
    column_name,
    data_type,
    character_maximum_length,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
AND table_schema = 'public'
ORDER BY ordinal_position;
