-- Complete verification of the addon system
-- Run this after the other scripts to ensure everything is working

-- 1. Check table structures
SELECT 
    'Table structure check' as check_type,
    'treatment_addons' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Check associations table structure
SELECT 
    'Table structure check' as check_type,
    'treatment_addon_associations' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 3. Count all data
SELECT 
    'Data counts' as check_type,
    'treatments' as entity,
    COUNT(*) as total_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatments

UNION ALL

SELECT 
    'Data counts' as check_type,
    'treatment_addons' as entity,
    COUNT(*) as total_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatment_addons

UNION ALL

SELECT 
    'Data counts' as check_type,
    'associations' as entity,
    COUNT(*) as total_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM treatment_addon_associations;

-- 4. Show treatment-addon relationships
SELECT 
    'Treatment-Addon Relationships' as check_type,
    t.name as treatment_name,
    COUNT(taa.addon_id) as associated_addons,
    STRING_AGG(ta.name, ', ' ORDER BY ta.name) as addon_names
FROM treatments t
LEFT JOIN treatment_addon_associations taa ON t.id = taa.treatment_id AND taa.is_active = true
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id AND ta.is_active = true
WHERE t.is_active = true
GROUP BY t.id, t.name
ORDER BY associated_addons DESC, t.name;

-- 5. Check for orphaned data
SELECT 
    'Orphaned data check' as check_type,
    'addons_with_invalid_treatment_id' as issue,
    COUNT(*) as count
FROM treatment_addons ta
WHERE ta.treatment_id IS NOT NULL 
AND ta.treatment_id NOT IN (SELECT id FROM treatments WHERE is_active = true)

UNION ALL

SELECT 
    'Orphaned data check' as check_type,
    'associations_with_invalid_treatment_id' as issue,
    COUNT(*) as count
FROM treatment_addon_associations taa
WHERE taa.treatment_id NOT IN (SELECT id FROM treatments WHERE is_active = true)

UNION ALL

SELECT 
    'Orphaned data check' as check_type,
    'associations_with_invalid_addon_id' as issue,
    COUNT(*) as count
FROM treatment_addon_associations taa
WHERE taa.addon_id NOT IN (SELECT id FROM treatment_addons WHERE is_active = true);

-- 6. Sample data for UI testing
SELECT 
    'Sample data for UI' as check_type,
    ta.id,
    ta.name,
    ta.description,
    ta.duration,
    ta.base_price,
    CASE 
        WHEN ta.treatment_id IS NOT NULL THEN t.name
        ELSE 'General Add-on'
    END as treatment_association,
    ta.is_active
FROM treatment_addons ta
LEFT JOIN treatments t ON ta.treatment_id = t.id
WHERE ta.is_active = true
ORDER BY ta.name
LIMIT 10;

-- 7. Check RLS policies
SELECT 
    'RLS policies check' as check_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename IN ('treatment_addons', 'treatment_addon_associations')
ORDER BY tablename, policyname;

-- 8. Final system status
SELECT 
    'System status' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM treatment_addons WHERE is_active = true) > 0 
        AND (SELECT COUNT(*) FROM treatment_addon_associations WHERE is_active = true) > 0
        THEN 'READY - System fully configured'
        WHEN (SELECT COUNT(*) FROM treatment_addons WHERE is_active = true) > 0
        THEN 'PARTIAL - Addons exist but no associations'
        ELSE 'NOT READY - No addons found'
    END as status,
    (SELECT COUNT(*) FROM treatment_addons WHERE is_active = true) as total_addons,
    (SELECT COUNT(*) FROM treatment_addon_associations WHERE is_active = true) as total_associations,
    (SELECT COUNT(DISTINCT treatment_id) FROM treatment_addon_associations WHERE is_active = true) as treatments_with_addons;
