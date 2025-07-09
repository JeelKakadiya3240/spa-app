-- Verify treatment_addon_associations table is complete and functional
SELECT 'Table Structure Check' as check_type;

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 'Data Sample Check' as check_type;

-- Check sample data
SELECT 
    taa.id,
    taa.treatment_id,
    taa.addon_id,
    taa.is_active,
    t.name as treatment_name,
    ta.name as addon_name,
    taa.created_at
FROM treatment_addon_associations taa
LEFT JOIN treatments t ON taa.treatment_id = t.id
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
ORDER BY taa.created_at DESC
LIMIT 10;

SELECT 'Active Associations Count' as check_type;

-- Count active vs inactive associations
SELECT 
    is_active,
    COUNT(*) as count
FROM treatment_addon_associations
GROUP BY is_active;

SELECT 'Foreign Key Constraints Check' as check_type;

-- Verify foreign key constraints
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu 
    ON tc.constraint_name = ccu.constraint_name
WHERE tc.table_name = 'treatment_addon_associations'
    AND tc.table_schema = 'public'
    AND tc.constraint_type = 'FOREIGN KEY';

SELECT 'Verification Complete' as status;
