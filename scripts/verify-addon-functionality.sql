-- Comprehensive verification script for add-on functionality
-- This script checks the database structure and data integrity

-- 1. Check if treatment_addons table exists and has correct structure
SELECT 
    'treatment_addons table structure' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' 
ORDER BY ordinal_position;

-- 2. Check if treatment_addon_associations table exists
SELECT 
    'treatment_addon_associations table structure' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations' 
ORDER BY ordinal_position;

-- 3. Count records in each table
SELECT 
    'Record counts' as check_type,
    'treatments' as table_name,
    COUNT(*) as record_count
FROM treatments
WHERE is_active = true

UNION ALL

SELECT 
    'Record counts' as check_type,
    'treatment_addons' as table_name,
    COUNT(*) as record_count
FROM treatment_addons
WHERE is_active = true

UNION ALL

SELECT 
    'Record counts' as check_type,
    'treatment_addon_associations' as table_name,
    COUNT(*) as record_count
FROM treatment_addon_associations
WHERE is_active = true;

-- 4. Check for any data type issues with addon fields
SELECT 
    'Data validation' as check_type,
    id,
    name,
    CASE 
        WHEN name IS NULL OR name = '' THEN 'Missing name'
        WHEN duration IS NULL THEN 'Missing duration'
        WHEN base_price IS NULL THEN 'Missing price'
        ELSE 'Valid'
    END as validation_status,
    duration,
    base_price,
    treatment_id
FROM treatment_addons
WHERE is_active = true
ORDER BY name;

-- 5. Check foreign key relationships
SELECT 
    'Foreign key validation' as check_type,
    ta.id as addon_id,
    ta.name as addon_name,
    ta.treatment_id,
    t.name as treatment_name,
    CASE 
        WHEN ta.treatment_id IS NOT NULL AND t.id IS NULL THEN 'Broken FK'
        WHEN ta.treatment_id IS NULL THEN 'No FK (OK)'
        ELSE 'Valid FK'
    END as fk_status
FROM treatment_addons ta
LEFT JOIN treatments t ON ta.treatment_id = t.id
WHERE ta.is_active = true
ORDER BY ta.name;

-- 6. Check association table relationships
SELECT 
    'Association validation' as check_type,
    taa.id as association_id,
    taa.treatment_id,
    t.name as treatment_name,
    taa.addon_id,
    ta.name as addon_name,
    CASE 
        WHEN t.id IS NULL THEN 'Missing treatment'
        WHEN ta.id IS NULL THEN 'Missing addon'
        ELSE 'Valid association'
    END as association_status
FROM treatment_addon_associations taa
LEFT JOIN treatments t ON taa.treatment_id = t.id
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
WHERE taa.is_active = true
ORDER BY t.name, ta.name;

-- 7. Check for duplicate associations
SELECT 
    'Duplicate check' as check_type,
    treatment_id,
    addon_id,
    COUNT(*) as duplicate_count
FROM treatment_addon_associations
WHERE is_active = true
GROUP BY treatment_id, addon_id
HAVING COUNT(*) > 1;

-- 8. Sample data for testing
SELECT 
    'Sample data' as check_type,
    'First 5 addons' as description,
    id,
    name,
    duration,
    base_price,
    treatment_id,
    is_active
FROM treatment_addons
WHERE is_active = true
ORDER BY created_at DESC
LIMIT 5;

-- 9. Check indexes for performance
SELECT 
    'Index check' as check_type,
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename IN ('treatment_addons', 'treatment_addon_associations')
ORDER BY tablename, indexname;

-- 10. Final summary
SELECT 
    'Summary' as check_type,
    'System status' as description,
    CASE 
        WHEN (SELECT COUNT(*) FROM treatment_addons WHERE is_active = true) > 0 
        THEN 'Add-ons table has data'
        ELSE 'Add-ons table is empty'
    END as addon_status,
    CASE 
        WHEN (SELECT COUNT(*) FROM treatment_addon_associations WHERE is_active = true) > 0 
        THEN 'Associations exist'
        ELSE 'No associations found'
    END as association_status;
