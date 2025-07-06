-- Diagnose treatment_addons table structure and data
-- This script shows you exactly what's in your treatment_addons table

SELECT '=== TREATMENT ADDONS TABLE DIAGNOSIS ===' as section;

-- Check if table exists
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatment_addons') 
        THEN '✅ Table exists' 
        ELSE '❌ Table does not exist' 
    END as table_status;

-- Show all columns with their properties
SELECT '=== COLUMN STRUCTURE ===' as section;
SELECT 
    column_name,
    data_type,
    CASE 
        WHEN character_maximum_length IS NOT NULL 
        THEN data_type || '(' || character_maximum_length || ')'
        WHEN numeric_precision IS NOT NULL 
        THEN data_type || '(' || numeric_precision || ',' || numeric_scale || ')'
        ELSE data_type
    END as full_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show constraints
SELECT '=== CONSTRAINTS ===' as section;
SELECT 
    constraint_name,
    constraint_type,
    column_name
FROM information_schema.table_constraints tc
JOIN information_schema.constraint_column_usage ccu 
    ON tc.constraint_name = ccu.constraint_name
WHERE tc.table_name = 'treatment_addons' AND tc.table_schema = 'public'
ORDER BY constraint_type, constraint_name;

-- Show indexes
SELECT '=== INDEXES ===' as section;
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'treatment_addons' AND schemaname = 'public'
ORDER BY indexname;

-- Show RLS policies
SELECT '=== ROW LEVEL SECURITY POLICIES ===' as section;
SELECT 
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'treatment_addons' AND schemaname = 'public'
ORDER BY policyname;

-- Show data summary
SELECT '=== DATA SUMMARY ===' as section;
SELECT 
    COUNT(*) as total_records,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_records,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_records,
    COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as treatment_specific,
    COUNT(CASE WHEN treatment_id IS NULL THEN 1 END) as general_addons,
    MIN(base_price) as min_price,
    MAX(base_price) as max_price,
    AVG(base_price)::DECIMAL(10,2) as avg_price,
    MIN(duration) as min_duration,
    MAX(duration) as max_duration,
    AVG(duration)::INTEGER as avg_duration
FROM treatment_addons;

-- Show sample data (first 10 records)
SELECT '=== SAMPLE DATA (First 10 records) ===' as section;
SELECT 
    LEFT(id::text, 8) || '...' as id_short,
    name,
    LEFT(COALESCE(description, 'No description'), 50) || 
        CASE WHEN LENGTH(COALESCE(description, '')) > 50 THEN '...' ELSE '' END as description_short,
    duration || ' min' as duration,
    '$' || base_price as price,
    CASE 
        WHEN treatment_id IS NOT NULL THEN LEFT(treatment_id::text, 8) || '...'
        ELSE 'NULL (General)'
    END as treatment_id_short,
    is_active,
    created_at::DATE as created_date
FROM treatment_addons 
ORDER BY created_at DESC, name
LIMIT 10;

-- Show treatment associations
SELECT '=== TREATMENT ASSOCIATIONS ===' as section;
SELECT 
    t.name as treatment_name,
    COUNT(ta.id) as addon_count,
    STRING_AGG(ta.name, ', ' ORDER BY ta.name) as associated_addons
FROM treatments t
LEFT JOIN treatment_addons ta ON t.id = ta.treatment_id AND ta.is_active = true
WHERE t.is_active = true
GROUP BY t.id, t.name
HAVING COUNT(ta.id) > 0
ORDER BY addon_count DESC, t.name;

-- Show orphaned addons (addons with invalid treatment_id references)
SELECT '=== ORPHANED ADDONS (Invalid treatment_id references) ===' as section;
SELECT 
    ta.name as addon_name,
    ta.treatment_id,
    'Treatment not found or inactive' as issue
FROM treatment_addons ta
LEFT JOIN treatments t ON ta.treatment_id = t.id
WHERE ta.treatment_id IS NOT NULL 
    AND (t.id IS NULL OR t.is_active = false)
    AND ta.is_active = true;

-- Final status
SELECT '=== DIAGNOSIS COMPLETE ===' as section;
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '⚠️  Table is empty - no addon data found'
        WHEN COUNT(*) < 5 THEN '⚠️  Very few addons (' || COUNT(*) || ') - consider adding more'
        WHEN COUNT(*) < 10 THEN '✅ Good number of addons (' || COUNT(*) || ')'
        ELSE '✅ Plenty of addons (' || COUNT(*) || ')'
    END as status_message
FROM treatment_addons WHERE is_active = true;
