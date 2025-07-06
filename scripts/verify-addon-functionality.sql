-- Comprehensive Add-on Functionality Verification Script
-- This script verifies that the treatment add-ons system is working correctly

-- 1. Check treatment_addons table structure
SELECT 'Checking treatment_addons table structure...' as status;
\d treatment_addons;

-- 2. Verify sample data exists
SELECT 'Checking sample add-on data...' as status;
SELECT 
    id,
    name,
    description,
    duration,
    base_price,
    treatment_id,
    is_active,
    created_at
FROM treatment_addons 
ORDER BY name
LIMIT 10;

-- 3. Check for any data type issues
SELECT 'Checking data types and constraints...' as status;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addons'
ORDER BY ordinal_position;

-- 4. Verify relationships with treatments table
SELECT 'Checking treatment relationships...' as status;
SELECT 
    ta.name as addon_name,
    ta.base_price as addon_price,
    t.name as treatment_name,
    t.base_price as treatment_price
FROM treatment_addons ta
LEFT JOIN treatments t ON ta.treatment_id = t.id
WHERE ta.is_active = true
ORDER BY ta.name;

-- 5. Check for orphaned add-ons (add-ons with invalid treatment_id)
SELECT 'Checking for orphaned add-ons...' as status;
SELECT 
    ta.id,
    ta.name,
    ta.treatment_id
FROM treatment_addons ta
LEFT JOIN treatments t ON ta.treatment_id = t.id
WHERE ta.treatment_id IS NOT NULL 
  AND t.id IS NULL
  AND ta.is_active = true;

-- 6. Verify RLS policies exist
SELECT 'Checking RLS policies...' as status;
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'treatment_addons';

-- 7. Test basic CRUD operations (as authenticated user would)
SELECT 'Testing basic operations...' as status;

-- Count total active add-ons
SELECT 
    'Total active add-ons: ' || COUNT(*) as summary
FROM treatment_addons 
WHERE is_active = true;

-- Count add-ons by treatment association
SELECT 
    CASE 
        WHEN treatment_id IS NULL THEN 'General Add-ons'
        ELSE 'Treatment-specific Add-ons'
    END as addon_type,
    COUNT(*) as count
FROM treatment_addons 
WHERE is_active = true
GROUP BY (treatment_id IS NULL);

-- 8. Check for any potential issues
SELECT 'Checking for potential issues...' as status;

-- Add-ons with negative prices
SELECT 'Add-ons with negative prices:' as issue_type, COUNT(*) as count
FROM treatment_addons 
WHERE base_price < 0;

-- Add-ons with negative duration
SELECT 'Add-ons with negative duration:' as issue_type, COUNT(*) as count
FROM treatment_addons 
WHERE duration < 0;

-- Add-ons with empty names
SELECT 'Add-ons with empty names:' as issue_type, COUNT(*) as count
FROM treatment_addons 
WHERE name IS NULL OR TRIM(name) = '';

-- 9. Performance check - ensure indexes exist
SELECT 'Checking indexes...' as status;
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'treatment_addons';

-- 10. Final summary
SELECT 'VERIFICATION COMPLETE' as status;
SELECT 
    'Total add-ons: ' || COUNT(*) as summary
FROM treatment_addons;

SELECT 
    'Active add-ons: ' || COUNT(*) as summary
FROM treatment_addons 
WHERE is_active = true;

-- Show a few sample add-ons for manual verification
SELECT 'Sample add-ons for manual verification:' as status;
SELECT 
    name,
    COALESCE(description, 'No description') as description,
    duration || ' minutes' as duration,
    '$' || base_price::text as price,
    CASE 
        WHEN treatment_id IS NULL THEN 'General'
        ELSE 'Treatment-specific'
    END as type,
    is_active
FROM treatment_addons 
ORDER BY created_at DESC
LIMIT 5;
