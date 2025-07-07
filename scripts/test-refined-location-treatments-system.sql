-- Test the refined location-specific treatments system

-- 1. Check if the pricing history table was created correctly
SELECT 
    'Pricing History Table Structure' as test_name,
    COUNT(*) as column_count
FROM information_schema.columns 
WHERE table_name = 'location_treatment_price_history';

-- 2. Check if is_available column was removed from location_treatments
SELECT 
    'Location Treatments Table Structure' as test_name,
    COUNT(*) as column_count,
    CASE 
        WHEN COUNT(*) FILTER (WHERE column_name = 'is_available') = 0 
        THEN 'PASS: is_available column removed'
        ELSE 'FAIL: is_available column still exists'
    END as status
FROM information_schema.columns 
WHERE table_name = 'location_treatments';

-- 3. Check current location_treatments data
SELECT 
    'Current Location Treatments' as test_name,
    COUNT(*) as total_records,
    COUNT(*) FILTER (WHERE is_active = true) as active_records,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_records
FROM location_treatments;

-- 4. Check if triggers exist and are working
SELECT 
    'Database Triggers' as test_name,
    COUNT(*) as trigger_count
FROM information_schema.triggers 
WHERE event_object_table IN ('location_treatments', 'location_treatment_price_history');

-- 5. Check RLS policies
SELECT 
    'RLS Policies' as test_name,
    COUNT(*) as policy_count
FROM pg_policies 
WHERE tablename IN ('location_treatments', 'location_treatment_price_history');

-- 6. Test sample data exists
SELECT 
    'Sample Data Check' as test_name,
    (SELECT COUNT(*) FROM locations WHERE is_active = true) as active_locations,
    (SELECT COUNT(*) FROM treatments WHERE is_active = true) as active_treatments,
    (SELECT COUNT(*) FROM user_profiles WHERE is_active = true) as active_users,
    (SELECT COUNT(*) FROM location_treatments) as location_treatment_configs;

-- 7. Test a simple price update to see if history tracking works
-- (Only if we have data to work with)
DO $$
DECLARE
    test_location_treatment_record RECORD;
    old_price DECIMAL(10,2);
    new_price DECIMAL(10,2) := 99.99;
    history_count_before INTEGER;
    history_count_after INTEGER;
BEGIN
    -- Count existing history records
    SELECT COUNT(*) INTO history_count_before FROM location_treatment_price_history;
    
    -- Get a test location_treatment record
    SELECT lt.*, l.name as location_name, t.name as treatment_name
    INTO test_location_treatment_record
    FROM location_treatments lt
    JOIN locations l ON l.id = lt.location_id
    JOIN treatments t ON t.id = lt.treatment_id
    LIMIT 1;
    
    IF test_location_treatment_record.id IS NOT NULL THEN
        old_price := test_location_treatment_record.price;
        
        -- Update the price to trigger history tracking
        UPDATE location_treatments 
        SET price = new_price,
            updated_at = NOW()
        WHERE id = test_location_treatment_record.id;
        
        -- Count history records after update
        SELECT COUNT(*) INTO history_count_after FROM location_treatment_price_history;
        
        RAISE NOTICE 'PRICE UPDATE TEST:';
        RAISE NOTICE '  Location: %', test_location_treatment_record.location_name;
        RAISE NOTICE '  Treatment: %', test_location_treatment_record.treatment_name;
        RAISE NOTICE '  Old Price: %', old_price;
        RAISE NOTICE '  New Price: %', new_price;
        RAISE NOTICE '  History Records Before: %', history_count_before;
        RAISE NOTICE '  History Records After: %', history_count_after;
        RAISE NOTICE '  History Tracking: %', 
            CASE WHEN history_count_after > history_count_before THEN 'WORKING' ELSE 'NOT WORKING' END;
    ELSE
        RAISE NOTICE 'No location_treatments found to test with';
    END IF;
END $$;

-- 8. Check if any price history was created
SELECT 
    'Recent Price History' as test_name,
    ph.change_type,
    ph.old_price,
    ph.new_price,
    ph.changed_at,
    l.name as location_name,
    t.name as treatment_name
FROM location_treatment_price_history ph
LEFT JOIN locations l ON l.id = ph.location_id
LEFT JOIN treatments t ON t.id = ph.treatment_id
ORDER BY ph.changed_at DESC
LIMIT 5;

-- 9. Final system summary
SELECT 
    'SYSTEM SUMMARY' as section,
    'Active Locations' as metric,
    COUNT(*) as value
FROM locations
WHERE is_active = true

UNION ALL

SELECT 
    'SYSTEM SUMMARY' as section,
    'Active Treatments' as metric,
    COUNT(*) as value
FROM treatments
WHERE is_active = true

UNION ALL

SELECT 
    'SYSTEM SUMMARY' as section,
    'Location Treatment Configs' as metric,
    COUNT(*) as value
FROM location_treatments

UNION ALL

SELECT 
    'SYSTEM SUMMARY' as section,
    'Active Location Treatments' as metric,
    COUNT(*) as value
FROM location_treatments
WHERE is_active = true

UNION ALL

SELECT 
    'SYSTEM SUMMARY' as section,
    'Price History Records' as metric,
    COUNT(*) as value
FROM location_treatment_price_history

UNION ALL

SELECT 
    'SYSTEM SUMMARY' as section,
    'Active Staff Members' as metric,
    COUNT(*) as value
FROM user_profiles
WHERE is_active = true;
