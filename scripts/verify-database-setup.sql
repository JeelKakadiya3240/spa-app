-- Verify Database Setup Script
-- Run this after the comprehensive fix to ensure everything is working

-- 1. Check table existence and structure
SELECT 
    'Table Check' as category,
    table_name,
    CASE 
        WHEN table_name IN (
            'locations', 'treatments', 'treatment_categories', 'treatment_addons',
            'location_treatments', 'treatment_addon_associations', 'user_profiles',
            'location_treatment_price_history'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'locations', 'treatments', 'treatment_categories', 'treatment_addons',
    'location_treatments', 'treatment_addon_associations', 'user_profiles',
    'location_treatment_price_history'
)
ORDER BY table_name;

-- 2. Check data counts
SELECT 'Data Count' as category, 'locations' as table_name, COUNT(*)::TEXT as count FROM locations
UNION ALL
SELECT 'Data Count' as category, 'treatments' as table_name, COUNT(*)::TEXT as count FROM treatments
UNION ALL
SELECT 'Data Count' as category, 'treatment_categories' as table_name, COUNT(*)::TEXT as count FROM treatment_categories
UNION ALL
SELECT 'Data Count' as category, 'treatment_addons' as table_name, COUNT(*)::TEXT as count FROM treatment_addons
UNION ALL
SELECT 'Data Count' as category, 'location_treatments' as table_name, COUNT(*)::TEXT as count FROM location_treatments
UNION ALL
SELECT 'Data Count' as category, 'treatment_addon_associations' as table_name, COUNT(*)::TEXT as count FROM treatment_addon_associations
UNION ALL
SELECT 'Data Count' as category, 'user_profiles' as table_name, COUNT(*)::TEXT as count FROM user_profiles
UNION ALL
SELECT 'Data Count' as category, 'location_treatment_price_history' as table_name, COUNT(*)::TEXT as count FROM location_treatment_price_history;

-- 3. Check user_profiles location_ids column type
SELECT 
    'Column Check' as category,
    'user_profiles.location_ids' as column_name,
    data_type,
    udt_name,
    CASE 
        WHEN data_type = 'ARRAY' AND udt_name = '_uuid' THEN '✅ CORRECT TYPE'
        ELSE '❌ WRONG TYPE'
    END as status
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
AND column_name = 'location_ids';

-- 4. Check for any remaining problematic triggers
SELECT 
    'Trigger Check' as category,
    trigger_name,
    event_object_table,
    '❌ SHOULD BE REMOVED' as status
FROM information_schema.triggers 
WHERE trigger_name IN (
    'auto_associate_treatment_addons_trigger',
    'track_initial_location_treatment_setup_trigger'
);

-- 5. Check sample data relationships
SELECT 
    'Relationship Check' as category,
    'Location -> Location Treatments' as relationship,
    COUNT(*)::TEXT as count
FROM locations l
JOIN location_treatments lt ON l.id = lt.location_id
WHERE l.is_active = true;

-- 6. Check admin user
SELECT 
    'Admin Check' as category,
    'Admin Users' as type,
    COUNT(*)::TEXT as count
FROM user_profiles 
WHERE role IN ('admin', 'super_admin') 
AND is_active = true;

-- 7. Check for any constraint violations
SELECT 
    'Constraint Check' as category,
    'Foreign Key Violations' as type,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ NO VIOLATIONS'
        ELSE '❌ ' || COUNT(*)::TEXT || ' VIOLATIONS'
    END as status
FROM (
    -- Check location_treatments -> locations
    SELECT 1 FROM location_treatments lt 
    LEFT JOIN locations l ON lt.location_id = l.id 
    WHERE l.id IS NULL
    
    UNION ALL
    
    -- Check location_treatments -> treatments
    SELECT 1 FROM location_treatments lt 
    LEFT JOIN treatments t ON lt.treatment_id = t.id 
    WHERE t.id IS NULL
    
    UNION ALL
    
    -- Check treatment_addon_associations -> treatments
    SELECT 1 FROM treatment_addon_associations taa 
    LEFT JOIN treatments t ON taa.treatment_id = t.id 
    WHERE t.id IS NULL
    
    UNION ALL
    
    -- Check treatment_addon_associations -> treatment_addons
    SELECT 1 FROM treatment_addon_associations taa 
    LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id 
    WHERE ta.id IS NULL
) violations;
