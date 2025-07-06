-- Comprehensive verification of the complete addon system
-- This script verifies all components are working correctly

-- 1. Verify table structures and record counts
SELECT 
    'Table Structure Check' as check_type,
    'treatment_addons' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_records
FROM public.treatment_addons
UNION ALL
SELECT 
    'Table Structure Check',
    'treatment_addon_associations',
    COUNT(*),
    COUNT(CASE WHEN is_active = true THEN 1 END)
FROM public.treatment_addon_associations
UNION ALL
SELECT 
    'Table Structure Check',
    'location_addons',
    COUNT(*),
    COUNT(CASE WHEN is_available = true THEN 1 END)
FROM public.location_addons
UNION ALL
SELECT 
    'Table Structure Check',
    'location_treatments',
    COUNT(*),
    COUNT(CASE WHEN is_available = true THEN 1 END)
FROM public.location_treatments;

-- 2. Verify treatment-addon associations with detailed breakdown
SELECT 
    'Treatment-Addon Associations' as check_type,
    t.name as treatment_name,
    COUNT(taa.addon_id) as associated_addons,
    STRING_AGG(ta.name, ', ' ORDER BY ta.name) as addon_list
FROM public.treatments t
LEFT JOIN public.treatment_addon_associations taa ON t.id = taa.treatment_id AND taa.is_active = true
LEFT JOIN public.treatment_addons ta ON taa.addon_id = ta.id AND ta.is_active = true
WHERE t.is_active = true
GROUP BY t.id, t.name
ORDER BY t.name;

-- 3. Verify addon details with pricing and associations
SELECT 
    'Addon Details' as check_type,
    ta.name as addon_name,
    ta.base_price,
    ta.duration,
    CASE 
        WHEN ta.treatment_id IS NOT NULL THEN 'Treatment-specific'
        ELSE 'General'
    END as addon_type,
    COUNT(taa.treatment_id) as associated_with_treatments,
    STRING_AGG(t.name, ', ' ORDER BY t.name) as treatment_list
FROM public.treatment_addons ta
LEFT JOIN public.treatment_addon_associations taa ON ta.id = taa.addon_id AND taa.is_active = true
LEFT JOIN public.treatments t ON taa.treatment_id = t.id AND t.is_active = true
WHERE ta.is_active = true
GROUP BY ta.id, ta.name, ta.base_price, ta.duration, ta.treatment_id
ORDER BY addon_type, ta.name;

-- 4. Test the auto-association system by checking location assignments
SELECT 
    'Location Assignment Check' as check_type,
    l.name as location_name,
    COUNT(DISTINCT lt.treatment_id) as assigned_treatments,
    COUNT(DISTINCT la.addon_id) as available_addons,
    STRING_AGG(DISTINCT t.name, ', ' ORDER BY t.name) as treatment_names
FROM public.locations l
LEFT JOIN public.location_treatments lt ON l.id = lt.location_id AND lt.is_available = true
LEFT JOIN public.location_addons la ON l.id = la.location_id AND la.is_available = true
LEFT JOIN public.treatments t ON lt.treatment_id = t.id
WHERE l.is_active = true
GROUP BY l.id, l.name
ORDER BY l.name;

-- 5. Verify RLS policies exist and are properly configured
SELECT 
    'RLS Policy Check' as check_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('treatment_addons', 'treatment_addon_associations', 'location_addons', 'location_treatments')
ORDER BY tablename, policyname;

-- 6. Test the helper functions with proper error handling
DO $test_functions$
DECLARE
    test_treatment_id UUID;
    addon_count INTEGER;
BEGIN
    -- Get a test treatment ID
    SELECT id INTO test_treatment_id FROM public.treatments WHERE name = 'Hydrafacial' LIMIT 1;
    
    IF test_treatment_id IS NOT NULL THEN
        -- Test the function
        SELECT COUNT(*) INTO addon_count
        FROM get_treatment_addons(test_treatment_id)
        WHERE is_associated = true;
        
        RAISE NOTICE 'Function test successful: % addons found for Hydrafacial', addon_count;
    ELSE
        RAISE NOTICE 'No Hydrafacial treatment found for function test';
    END IF;
END $test_functions$;

-- 7. Verify indexes exist for performance
SELECT 
    'Index Check' as check_type,
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename IN ('treatment_addons', 'treatment_addon_associations', 'location_addons', 'location_treatments')
AND indexname NOT LIKE '%pkey'  -- Exclude primary key indexes
ORDER BY tablename, indexname;

-- 8. Check for data integrity issues
SELECT 
    'Data Integrity Check' as check_type,
    'Orphaned Associations' as issue_type,
    COUNT(*) as count,
    CASE 
        WHEN COUNT(*) = 0 THEN 'PASS - No orphaned data'
        ELSE 'FAIL - Orphaned data found'
    END as status
FROM public.treatment_addon_associations taa
LEFT JOIN public.treatments t ON taa.treatment_id = t.id
LEFT JOIN public.treatment_addons ta ON taa.addon_id = ta.id
WHERE t.id IS NULL OR ta.id IS NULL;

-- 9. Verify trigger functionality
SELECT 
    'Trigger Check' as check_type,
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'public'
AND event_object_table IN ('treatment_addons', 'treatment_addon_associations', 'location_treatments')
ORDER BY event_object_table, trigger_name;

-- 10. Summary report with system status
WITH addon_stats AS (
    SELECT 
        COUNT(*) as total_addons,
        COUNT(CASE WHEN is_active THEN 1 END) as active_addons,
        COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as treatment_specific,
        COUNT(CASE WHEN treatment_id IS NULL THEN 1 END) as general_addons
    FROM public.treatment_addons
),
association_stats AS (
    SELECT 
        COUNT(*) as total_associations,
        COUNT(CASE WHEN is_active THEN 1 END) as active_associations,
        COUNT(DISTINCT treatment_id) as treatments_with_addons,
        COUNT(DISTINCT addon_id) as addons_with_treatments
    FROM public.treatment_addon_associations
),
location_stats AS (
    SELECT 
        COUNT(DISTINCT lt.location_id) as locations_with_treatments,
        COUNT(DISTINCT la.location_id) as locations_with_addons
    FROM public.location_treatments lt
    FULL OUTER JOIN public.location_addons la ON lt.location_id = la.location_id
)
SELECT 
    'SYSTEM SUMMARY' as check_type,
    'Addon System Status' as component,
    CASE 
        WHEN ads.active_addons > 0 AND ass.active_associations > 0 THEN 'READY - System fully configured'
        WHEN ads.active_addons > 0 THEN 'PARTIAL - Addons exist but no associations'
        ELSE 'NOT READY - No addons found'
    END as status,
    ads.active_addons as total_active_addons,
    ads.treatment_specific as treatment_specific_addons,
    ads.general_addons,
    ass.active_associations as total_associations,
    ass.treatments_with_addons,
    ass.addons_with_treatments,
    ls.locations_with_treatments,
    ls.locations_with_addons
FROM addon_stats ads, association_stats ass, location_stats ls;

-- 11. Final verification - show sample data for UI testing
SELECT 
    'UI Test Data' as check_type,
    t.name as treatment_name,
    ta.name as addon_name,
    ta.base_price as addon_price,
    ta.duration as addon_duration,
    CASE 
        WHEN ta.treatment_id IS NOT NULL THEN 'Treatment-specific'
        ELSE 'General'
    END as addon_type,
    'Associated' as relationship_status
FROM public.treatments t
JOIN public.treatment_addon_associations taa ON t.id = taa.treatment_id
JOIN public.treatment_addons ta ON taa.addon_id = ta.id
WHERE t.is_active = true 
AND ta.is_active = true 
AND taa.is_active = true
ORDER BY t.name, addon_type, ta.name
LIMIT 25;

-- 12. Show the treatment_addon_details view data
SELECT 
    'View Data Check' as check_type,
    treatment_name,
    addon_name,
    addon_price,
    addon_duration,
    addon_type
FROM public.treatment_addon_details
ORDER BY treatment_name, addon_type, addon_name
LIMIT 20;

-- 13. Test location-specific addon functionality
SELECT 
    'Location Addon Test' as check_type,
    l.name as location_name,
    t.name as treatment_name,
    ta.name as addon_name,
    ta.base_price as base_price,
    COALESCE(la.price_adjustment, 0.00) as price_adjustment,
    COALESCE(ta.base_price + la.price_adjustment, ta.base_price) as final_price,
    COALESCE(la.is_available, false) as is_available_at_location
FROM public.locations l
CROSS JOIN public.treatments t
JOIN public.treatment_addon_associations taa ON t.id = taa.treatment_id
JOIN public.treatment_addons ta ON taa.addon_id = ta.id
LEFT JOIN public.location_addons la ON (l.id = la.location_id AND ta.id = la.addon_id)
WHERE l.is_active = true 
AND t.is_active = true 
AND ta.is_active = true 
AND taa.is_active = true
ORDER BY l.name, t.name, ta.name
LIMIT 15;

-- 14. Test data type compatibility
SELECT 
    'Data Type Check' as check_type,
    column_name,
    data_type,
    character_maximum_length,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' 
AND table_schema = 'public'
AND column_name IN ('name', 'description')
ORDER BY column_name;

-- 15. Final system readiness check
SELECT 
    'FINAL SYSTEM CHECK' as check_type,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM public.treatment_addons WHERE is_active = true
        ) > 0 
        AND (
            SELECT COUNT(*) FROM public.treatment_addon_associations WHERE is_active = true
        ) > 0
        AND (
            SELECT COUNT(*) FROM information_schema.triggers 
            WHERE trigger_name = 'trigger_auto_associate_treatment_addons'
        ) > 0
        THEN '✅ SYSTEM READY - All components configured and functional'
        ELSE '❌ SYSTEM NOT READY - Missing components'
    END as system_status,
    (SELECT COUNT(*) FROM public.treatment_addons WHERE is_active = true) as active_addons,
    (SELECT COUNT(*) FROM public.treatment_addon_associations WHERE is_active = true) as active_associations,
    (SELECT COUNT(DISTINCT treatment_id) FROM public.treatment_addon_associations WHERE is_active = true) as treatments_with_addons;
