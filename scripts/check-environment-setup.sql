-- Check if all required tables exist
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Check if environment variables are working by testing a simple query
SELECT 
  'Database connection working' as status,
  current_timestamp as timestamp,
  version() as postgres_version;

-- Check if all required tables exist and have data
SELECT 
  'client_profiles' as table_name,
  COUNT(*) as record_count
FROM client_profiles
WHERE is_active = true

UNION ALL

SELECT 
  'locations' as table_name,
  COUNT(*) as record_count
FROM locations
WHERE is_active = true

UNION ALL

SELECT 
  'treatments' as table_name,
  COUNT(*) as record_count
FROM treatments
WHERE is_active = true

UNION ALL

SELECT 
  'rooms' as table_name,
  COUNT(*) as record_count
FROM rooms
WHERE is_active = true

UNION ALL

SELECT 
  'room_types' as table_name,
  COUNT(*) as record_count
FROM room_types

UNION ALL

SELECT 
  'equipment' as table_name,
  COUNT(*) as record_count
FROM equipment
WHERE is_active = true;

-- Check basic table structure
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name IN ('client_profiles', 'locations', 'treatments', 'rooms', 'room_types', 'equipment')
ORDER BY table_name, ordinal_position;

-- Sample data from each table
SELECT 'Sample Locations:' as info;
SELECT id, name, city, state, is_active FROM locations LIMIT 3;

SELECT 'Sample Clients:' as info;
SELECT id, full_name, email, membership_type, is_active FROM client_profiles LIMIT 3;

SELECT 'Sample Treatments:' as info;
SELECT id, name, base_price, duration, is_active FROM treatments LIMIT 3;

SELECT 'Sample Rooms:' as info;
SELECT id, name, capacity, is_active FROM rooms LIMIT 3;

SELECT 'Sample Room Types:' as info;
SELECT id, name, description FROM room_types LIMIT 3;

SELECT 'Sample Equipment:' as info;
SELECT id, name, type, is_active FROM equipment LIMIT 3;
