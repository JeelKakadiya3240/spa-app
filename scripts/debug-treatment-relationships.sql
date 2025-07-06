-- Debug script to check treatment relationships and fix any issues

-- Check if treatments table exists and has data
SELECT 'treatments table' as table_name, count(*) as record_count 
FROM treatments;

-- Check if location_treatments table exists and has data
SELECT 'location_treatments table' as table_name, count(*) as record_count 
FROM location_treatments;

-- Check the structure of both tables
SELECT 
  'treatments' as table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'treatments' 
ORDER BY ordinal_position;

SELECT 
  'location_treatments' as table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'location_treatments' 
ORDER BY ordinal_position;

-- Check for foreign key relationships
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
  AND (tc.table_name = 'location_treatments' OR tc.table_name = 'treatments');

-- Sample data from treatments table
SELECT id, name, description, base_price, duration, treatment_categories, is_active
FROM treatments 
LIMIT 5;

-- Sample data from location_treatments table
SELECT id, location_id, treatment_id, is_active, price, duration_minutes
FROM location_treatments 
LIMIT 5;
