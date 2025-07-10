-- Comprehensive diagnostic script for user location assignments system
-- This will help identify any issues with the user_location_assignments table

-- Step 1: Check if required tables exist
SELECT 
    'Referenced tables status' as report_type,
    table_name,
    CASE WHEN table_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM (
    VALUES ('user_profiles'), ('locations'), ('user_location_assignments')
) AS required_tables(table_name)
LEFT JOIN information_schema.tables t 
    ON t.table_schema = 'public' 
    AND t.table_name = required_tables.table_name;

-- Step 2: Check user_location_assignments table structure
SELECT 
    'Table structure' as report_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'user_location_assignments'
ORDER BY ordinal_position;

-- Step 3: Check indexes on user_location_assignments
SELECT 
    'Table indexes' as report_type,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename = 'user_location_assignments'
ORDER BY indexname;

-- Step 4: Check foreign key constraints
SELECT 
    'Foreign key constraints' as report_type,
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS references_table,
    ccu.column_name AS references_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu 
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
    AND tc.table_name = 'user_location_assignments';

-- Step 5: Check data integrity
SELECT 
    'Data integrity' as report_type,
    COUNT(*) as total_assignments,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_assignments,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_assignments,
    COUNT(DISTINCT user_id) as users_with_assignments,
    COUNT(DISTINCT location_id) as locations_with_assignments
FROM user_location_assignments;

-- Step 6: Check for orphaned records
SELECT 
    'Orphaned records check' as report_type,
    'user_location_assignments without valid user_profiles' as issue_type,
    COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN user_profiles up ON ula.user_id = up.id
WHERE up.id IS NULL;

SELECT 
    'Orphaned records check' as report_type,
    'user_location_assignments without valid locations' as issue_type,
    COUNT(*) as count
FROM user_location_assignments ula
LEFT JOIN locations l ON ula.location_id = l.id
WHERE l.id IS NULL;

-- Step 7: Check for duplicate assignments
SELECT 
    'Duplicate assignments check' as report_type,
    user_id,
    location_id,
    COUNT(*) as duplicate_count
FROM user_location_assignments
WHERE is_active = true
GROUP BY user_id, location_id
HAVING COUNT(*) > 1;

-- Step 8: Sample data
SELECT 
    'Sample assignments' as report_type,
    ula.id,
    up.email as user_email,
    up.full_name as user_name,
    l.name as location_name,
    ula.is_active,
    ula.assigned_at
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY ula.assigned_at DESC
LIMIT 10;

-- Step 9: Check locations table status
SELECT 
    'Locations status' as report_type,
    COUNT(*) as total_locations,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_locations
FROM locations;

-- Step 10: Check user_profiles table status
SELECT 
    'User profiles status' as report_type,
    COUNT(*) as total_users,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_users
FROM user_profiles;
