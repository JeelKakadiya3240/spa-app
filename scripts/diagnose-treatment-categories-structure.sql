-- Diagnose the treatment categories structure to understand the schema

-- Check if treatment_categories table exists and its structure
SELECT 'treatment_categories table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_categories' 
ORDER BY ordinal_position;

-- Check existing categories
SELECT 'Existing categories:' as info;
SELECT id, name, color, is_active, created_at
FROM treatment_categories 
WHERE is_active = true
ORDER BY name;

-- Check treatments table structure
SELECT 'treatments table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'treatments' 
ORDER BY ordinal_position;

-- Check existing treatments and their categories
SELECT 'Existing treatments:' as info;
SELECT t.id, t.name, t.treatment_categories, tc.name as category_name
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
LIMIT 10;

-- Check location_treatments structure
SELECT 'location_treatments table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'location_treatments' 
ORDER BY ordinal_position;

-- Check foreign key constraints
SELECT 'Foreign key constraints:' as info;
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name IN ('treatments', 'location_treatments', 'treatment_categories');
