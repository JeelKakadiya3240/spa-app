-- Diagnostic script to check current database structure
-- This will help us understand what columns exist and what data we have

-- Check treatment_categories table structure
SELECT 'treatment_categories structure' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_categories'
ORDER BY ordinal_position;

-- Check treatments table structure  
SELECT 'treatments structure' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'treatments'
ORDER BY ordinal_position;

-- Check treatment_addons table structure
SELECT 'treatment_addons structure' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addons'
ORDER BY ordinal_position;

-- Check existing categories
SELECT 'existing categories' as info, id, name, 
       COALESCE(color, 'no color') as color,
       COALESCE(icon, 'no icon') as icon,
       COALESCE(is_active, false) as is_active,
       COALESCE(display_order, 0) as display_order
FROM treatment_categories
ORDER BY display_order NULLS LAST, name;

-- Check existing treatments
SELECT 'existing treatments' as info, id, name, 
       COALESCE(price, 0) as price,
       COALESCE(base_price, 0) as base_price,
       COALESCE(duration, 0) as duration,
       treatment_categories,
       COALESCE(is_active, false) as is_active
FROM treatments
ORDER BY name
LIMIT 10;

-- Check existing treatment addons
SELECT 'existing addons' as info, id, name,
       COALESCE(price, 0) as price, 
       COALESCE(base_price, 0) as base_price,
       COALESCE(duration, 0) as duration,
       treatment_categories,
       COALESCE(is_active, false) as is_active
FROM treatment_addons
ORDER BY name
LIMIT 10;

-- Check for any treatments without categories
SELECT 'treatments without categories' as info, COUNT(*) as count
FROM treatments 
WHERE treatment_categories IS NULL AND COALESCE(is_active, false) = true;

-- Check for any addons without categories
SELECT 'addons without categories' as info, COUNT(*) as count
FROM treatment_addons 
WHERE treatment_categories IS NULL AND COALESCE(is_active, false) = true;
