-- Comprehensive diagnostic script for treatment_addon_associations table
-- This will help identify the current state and any issues

-- Step 1: Check if the table exists and its basic structure
SELECT 
    'Table existence check' as step,
    table_name,
    CASE WHEN table_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'treatment_addon_associations';

-- Step 2: Check table structure and columns
SELECT 
    'Column structure' as step,
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Step 3: Check constraints
SELECT 
    'Constraint verification' as test_step,
    constraint_name,
    constraint_type
FROM information_schema.table_constraints 
WHERE table_schema = 'public' 
AND table_name = 'treatment_addon_associations'
ORDER BY constraint_type, constraint_name;

-- Step 4: Check indexes
SELECT 
    'Index verification' as step,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename = 'treatment_addon_associations'
ORDER BY indexname;

-- Step 5: Check foreign key relationships
SELECT 
    'Foreign key details' as step,
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS references_table,
    ccu.column_name AS references_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu 
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
    AND tc.table_name = 'treatment_addon_associations';

-- Step 6: Check data summary
SELECT 
    'Data summary' as step,
    COUNT(*) as total_associations,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_associations,
    COUNT(DISTINCT treatment_id) as treatments_with_addons,
    COUNT(DISTINCT addon_id) as addons_in_use
FROM treatment_addon_associations;

-- Step 7: Check for potential data issues
SELECT 
    'Data integrity check' as step,
    'Orphaned treatment references' as issue_type,
    COUNT(*) as count
FROM treatment_addon_associations taa
LEFT JOIN treatments t ON taa.treatment_id = t.id
WHERE t.id IS NULL;

SELECT 
    'Data integrity check' as step,
    'Orphaned addon references' as issue_type,
    COUNT(*) as count
FROM treatment_addon_associations taa
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
WHERE ta.id IS NULL;

-- Step 8: Sample data (if any exists)
SELECT 
    'Sample data' as step,
    taa.id,
    t.name as treatment_name,
    ta.name as addon_name,
    taa.is_active,
    taa.created_at
FROM treatment_addon_associations taa
LEFT JOIN treatments t ON taa.treatment_id = t.id
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
ORDER BY taa.created_at DESC
LIMIT 5;

-- Step 9: Check if is_active column exists and has proper values
SELECT 
    'is_active column check' as step,
    CASE 
        WHEN COUNT(*) = 0 THEN 'NO DATA'
        WHEN COUNT(CASE WHEN is_active IS NULL THEN 1 END) > 0 THEN 'HAS NULL VALUES'
        ELSE 'PROPERLY POPULATED'
    END as status,
    COUNT(*) as total_rows,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_count,
    COUNT(CASE WHEN is_active IS NULL THEN 1 END) as null_count
FROM treatment_addon_associations;

-- Final summary
SELECT 
    'Diagnosis complete' as step,
    'Check results above for current state' as message,
    NOW() as diagnosis_time;
