-- Comprehensive diagnosis of treatment-related tables and data

-- Check if tables exist
SELECT 
  schemaname,
  tablename,
  tableowner
FROM pg_tables 
WHERE tablename IN ('treatments', 'treatment_addons', 'treatment_categories', 'locations')
ORDER BY tablename;

-- Check table structures
\d treatments;
\d treatment_addons;
\d treatment_categories;
\d locations;

-- Check for data in each table
SELECT 'treatments' as table_name, COUNT(*) as total_count, COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM treatments
UNION ALL
SELECT 'treatment_addons' as table_name, COUNT(*) as total_count, COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM treatment_addons
UNION ALL
SELECT 'treatment_categories' as table_name, COUNT(*) as total_count, COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM treatment_categories
UNION ALL
SELECT 'locations' as table_name, COUNT(*) as total_count, COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM locations;

-- Check for foreign key relationships
SELECT 
  tc.table_name,
  tc.column_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.referenced_table_name,
  kcu.referenced_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name IN ('treatments', 'treatment_addons', 'treatment_categories')
  AND tc.constraint_type = 'FOREIGN KEY';

-- Check for any data inconsistencies
SELECT 
  'treatments_with_invalid_categories' as issue,
  COUNT(*) as count
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.treatment_categories IS NOT NULL 
  AND tc.id IS NULL

UNION ALL

SELECT 
  'addons_with_invalid_categories' as issue,
  COUNT(*) as count
FROM treatment_addons ta
LEFT JOIN treatment_categories tc ON ta.treatment_categories = tc.id
WHERE ta.treatment_categories IS NOT NULL 
  AND tc.id IS NULL

UNION ALL

SELECT 
  'treatments_with_invalid_locations' as issue,
  COUNT(*) as count
FROM treatments t
LEFT JOIN locations l ON t.location_id = l.id
WHERE t.location_id IS NOT NULL 
  AND l.id IS NULL

UNION ALL

SELECT 
  'addons_with_invalid_locations' as issue,
  COUNT(*) as count
FROM treatment_addons ta
LEFT JOIN locations l ON ta.location_id = l.id
WHERE ta.location_id IS NOT NULL 
  AND l.id IS NULL;

-- Sample data from each table
SELECT 'TREATMENT_CATEGORIES' as table_name;
SELECT id, name, color, is_active, created_at FROM treatment_categories ORDER BY display_order LIMIT 5;

SELECT 'LOCATIONS' as table_name;
SELECT id, name, slug, is_active FROM locations ORDER BY name LIMIT 5;

SELECT 'TREATMENTS' as table_name;
SELECT id, name, price, duration, treatment_categories, location_id, is_active FROM treatments ORDER BY name LIMIT 5;

SELECT 'TREATMENT_ADDONS' as table_name;
SELECT id, name, price, duration, treatment_categories, location_id, is_active FROM treatment_addons ORDER BY name LIMIT 5;

-- Check RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename IN ('treatments', 'treatment_addons', 'treatment_categories', 'locations')
ORDER BY tablename, policyname;
