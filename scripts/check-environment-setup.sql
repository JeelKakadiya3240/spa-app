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

-- Check if locations table has data
SELECT 
  COUNT(*) as location_count,
  'locations' as table_name
FROM locations;

-- Check if treatments table has data  
SELECT 
  COUNT(*) as treatment_count,
  'treatments' as table_name
FROM treatments;

-- Check if rooms table has data
SELECT 
  COUNT(*) as room_count,
  'rooms' as table_name
FROM rooms;

-- Check if client_profiles table has data
SELECT 
  COUNT(*) as client_count,
  'client_profiles' as table_name
FROM client_profiles;

-- Check basic table structure
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name IN ('client_profiles', 'locations', 'treatments', 'rooms')
ORDER BY table_name, ordinal_position;

-- Sample data from each table
SELECT 'Sample Locations:' as info;
SELECT id, name, city, state, is_active FROM locations LIMIT 3;

SELECT 'Sample Treatments:' as info;
SELECT id, name, duration, base_price, category FROM treatments LIMIT 3;

SELECT 'Sample Rooms:' as info;
SELECT id, name, capacity, is_active FROM rooms LIMIT 3;

SELECT 'Sample Clients:' as info;
SELECT id, first_name, last_name, email, membership_type FROM client_profiles LIMIT 3;
