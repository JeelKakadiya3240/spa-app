-- Diagnose treatments and addons data
-- Check if tables exist and have data

-- Check treatments table
SELECT 'treatments' as table_name, COUNT(*) as total_count, COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatments;

-- Check treatment_addons table  
SELECT 'treatment_addons' as table_name, COUNT(*) as total_count, COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatment_addons;

-- Check treatment_categories table
SELECT 'treatment_categories' as table_name, COUNT(*) as total_count, COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatment_categories;

-- Check treatment_addon_associations table
SELECT 'treatment_addon_associations' as table_name, COUNT(*) as total_count, COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatment_addon_associations;

-- Sample treatments data
SELECT id, name, duration, base_price, is_active, treatment_categories
FROM treatments 
WHERE is_active = true
LIMIT 5;

-- Sample addons data
SELECT id, name, duration, base_price, is_active, treatment_categories
FROM treatment_addons 
WHERE is_active = true
LIMIT 5;

-- Sample categories data
SELECT id, name, color, is_active
FROM treatment_categories 
WHERE is_active = true
LIMIT 5;

-- Check for any foreign key issues
SELECT t.id, t.name, t.treatment_categories, tc.name as category_name
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.is_active = true
LIMIT 5;
