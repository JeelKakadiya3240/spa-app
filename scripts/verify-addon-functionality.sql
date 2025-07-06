-- Verify that addon functionality is working correctly
-- This script tests all aspects of the treatment addons system

SELECT '=== ADDON FUNCTIONALITY VERIFICATION ===' as section;

-- Test 1: Check table structure is correct
SELECT '1. TABLE STRUCTURE CHECK' as test;
SELECT 
    CASE 
        WHEN COUNT(*) = 9 THEN '✅ All 9 essential columns present'
        ELSE '❌ Missing columns - Expected 9, Found ' || COUNT(*)
    END as structure_status
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' AND table_schema = 'public'
    AND column_name IN ('id', 'name', 'description', 'duration', 'base_price', 'treatment_id', 'is_active', 'created_at', 'updated_at');

-- Test 2: Check data integrity
SELECT '2. DATA INTEGRITY CHECK' as test;
SELECT 
    COUNT(*) as total_addons,
    COUNT(CASE WHEN name IS NOT NULL AND name != '' THEN 1 END) as valid_names,
    COUNT(CASE WHEN duration >= 0 THEN 1 END) as valid_durations,
    COUNT(CASE WHEN base_price >= 0 THEN 1 END) as valid_prices,
    COUNT(CASE WHEN is_active IS NOT NULL THEN 1 END) as valid_active_flags
FROM treatment_addons;

-- Test 3: Check foreign key relationships
SELECT '3. FOREIGN KEY RELATIONSHIPS' as test;
SELECT 
    COUNT(CASE WHEN treatment_id IS NULL THEN 1 END) as general_addons,
    COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as treatment_specific_addons,
    COUNT(CASE 
        WHEN treatment_id IS NOT NULL 
        AND EXISTS (SELECT 1 FROM treatments WHERE id = treatment_addons.treatment_id AND is_active = true)
        THEN 1 
    END) as valid_treatment_references
FROM treatment_addons
WHERE is_active = true;

-- Test 4: Check RLS policies exist
SELECT '4. SECURITY POLICIES CHECK' as test;
SELECT 
    COUNT(*) as policy_count,
    CASE 
        WHEN COUNT(*) >= 4 THEN '✅ RLS policies configured'
        ELSE '⚠️ Missing RLS policies'
    END as security_status
FROM pg_policies 
WHERE tablename = 'treatment_addons' AND schemaname = 'public';

-- Test 5: Sample the actual addon data
SELECT '5. SAMPLE ADDON DATA' as test;
SELECT 
    name,
    duration || ' min' as duration,
    '$' || base_price as price,
    CASE 
        WHEN treatment_id IS NOT NULL THEN 
            COALESCE((SELECT name FROM treatments WHERE id = treatment_addons.treatment_id), 'Unknown Treatment')
        ELSE 'General Add-on'
    END as category,
    is_active
FROM treatment_addons 
WHERE is_active = true
ORDER BY 
    CASE WHEN treatment_id IS NULL THEN 0 ELSE 1 END,
    base_price DESC
LIMIT 10;

-- Test 6: Check if addons can be queried by the application
SELECT '6. APPLICATION QUERY TEST' as test;
SELECT 
    'Query simulation for getTreatmentAddons({ isActive: true })' as query_type,
    COUNT(*) as result_count
FROM treatment_addons 
WHERE is_active = true;

-- Test 7: Check treatment associations
SELECT '7. TREATMENT ASSOCIATION TEST' as test;
SELECT 
    t.name as treatment_name,
    COUNT(ta.id) as associated_addons,
    COALESCE(STRING_AGG(ta.name, ', ' ORDER BY ta.base_price DESC), 'No addons') as addon_list
FROM treatments t
LEFT JOIN treatment_addons ta ON t.id = ta.treatment_id AND ta.is_active = true
WHERE t.is_active = true
GROUP BY t.id, t.name
ORDER BY associated_addons DESC, t.name
LIMIT 5;

-- Final verification summary
SELECT '=== VERIFICATION SUMMARY ===' as section;
SELECT 
    CASE 
        WHEN addon_count = 0 THEN '❌ FAILED: No addons found'
        WHEN addon_count < 5 THEN '⚠️ WARNING: Only ' || addon_count || ' addons found - may need more test data'
        WHEN policy_count < 4 THEN '⚠️ WARNING: Missing security policies'
        WHEN invalid_refs > 0 THEN '⚠️ WARNING: ' || invalid_refs || ' invalid treatment references found'
        ELSE '✅ SUCCESS: Addon system is fully functional with ' || addon_count || ' active addons'
    END as overall_status
FROM (
    SELECT 
        COUNT(CASE WHEN ta.is_active = true THEN 1 END) as addon_count,
        COUNT(CASE 
            WHEN ta.treatment_id IS NOT NULL 
            AND NOT EXISTS (SELECT 1 FROM treatments WHERE id = ta.treatment_id AND is_active = true)
            THEN 1 
        END) as invalid_refs,
        (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'treatment_addons') as policy_count
    FROM treatment_addons ta
) stats;

-- Instructions for next steps
SELECT '=== NEXT STEPS ===' as section;
SELECT 
    CASE 
        WHEN (SELECT COUNT(*) FROM treatment_addons WHERE is_active = true) > 0
        THEN 'Ready to test! Go to /treatments page and click the "Add-ons" tab to see your addons.'
        ELSE 'Run the sample data script first: scripts/add-sample-treatment-addons.sql'
    END as instruction;
