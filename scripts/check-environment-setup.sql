-- Database Environment Setup Check
-- This script verifies that all required tables exist and have sample data

-- Check if all required tables exist
SELECT 
    schemaname,
    tablename,
    tableowner,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- Check table row counts
SELECT 
    'locations' as table_name,
    COUNT(*) as row_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM locations
UNION ALL
SELECT 
    'client_profiles' as table_name,
    COUNT(*) as row_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM client_profiles
UNION ALL
SELECT 
    'treatments' as table_name,
    COUNT(*) as row_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatments
UNION ALL
SELECT 
    'rooms' as table_name,
    COUNT(*) as row_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM rooms
UNION ALL
SELECT 
    'room_types' as table_name,
    COUNT(*) as row_count,
    NULL as active_count
FROM room_types
UNION ALL
SELECT 
    'equipment' as table_name,
    COUNT(*) as row_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM equipment;

-- Check for any missing foreign key relationships
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_schema = 'public'
ORDER BY tc.table_name, kcu.column_name;

-- Sample data verification
SELECT 'Sample Locations:' as info;
SELECT id, name, city, state, is_active FROM locations LIMIT 5;

SELECT 'Sample Clients:' as info;
SELECT id, full_name, email, is_active FROM client_profiles LIMIT 5;

SELECT 'Sample Treatments:' as info;
SELECT id, name, duration, base_price, is_active FROM treatments LIMIT 5;

SELECT 'Sample Rooms:' as info;
SELECT r.id, r.name, rt.name as room_type, r.location_id, r.is_active 
FROM rooms r
LEFT JOIN room_types rt ON r.room_type_id = rt.id
LIMIT 5;
