-- Test script for location management fixes

SELECT 'Starting Location Management Tests...' as status;

-- Test 1: Create a test location
SELECT 'Test 1: Creating test location...' as test;
INSERT INTO public.locations (name, address, city, state, zip_code, phone, email, timezone, is_active)
VALUES (
    'Test Location - ' || extract(epoch from now()),
    '123 Test Street',
    'Test City',
    'CA',
    '12345',
    '(555) 123-4567',
    'test@example.com',
    'America/Los_Angeles',
    true
);

-- Test 2: Update the test location
SELECT 'Test 2: Updating test location...' as test;
UPDATE public.locations 
SET 
    name = 'Updated Test Location - ' || extract(epoch from now()),
    city = 'Updated City'
WHERE name LIKE 'Test Location -%'
  AND created_at > NOW() - INTERVAL '1 minute';

-- Test 3: Test validation constraints
SELECT 'Test 3: Testing validation constraints...' as test;

-- This should fail with invalid email
DO $$
BEGIN
    INSERT INTO public.locations (name, email, is_active)
    VALUES ('Invalid Email Test', 'invalid-email', true);
    RAISE EXCEPTION 'Should have failed with invalid email';
EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'Email validation working correctly';
END $$;

-- This should fail with invalid state
DO $$
BEGIN
    INSERT INTO public.locations (name, state, is_active)
    VALUES ('Invalid State Test', 'CALIFORNIA', true);
    RAISE EXCEPTION 'Should have failed with invalid state';
EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'State validation working correctly';
END $$;

-- This should fail with invalid ZIP
DO $$
BEGIN
    INSERT INTO public.locations (name, zip_code, is_active)
    VALUES ('Invalid ZIP Test', '1234', true);
    RAISE EXCEPTION 'Should have failed with invalid ZIP';
EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'ZIP code validation working correctly';
END $$;

-- Test 4: Test statistics function
SELECT 'Test 4: Testing statistics function...' as test;
SELECT * FROM public.get_location_statistics();

-- Test 5: Test safe update function
SELECT 'Test 5: Testing safe update function...' as test;
SELECT public.safely_update_location(
    (SELECT id FROM public.locations WHERE name LIKE 'Updated Test Location -%' LIMIT 1),
    'Function Updated Location',
    'America/New_York',
    '456 Function Street',
    'Function City',
    'NY',
    '54321',
    '(555) 987-6543',
    'function@example.com',
    true
);

-- Test 6: Verify the update worked
SELECT 'Test 6: Verifying function update...' as test;
SELECT 
    name,
    timezone,
    address,
    city,
    state,
    zip_code,
    phone,
    email
FROM public.locations 
WHERE name = 'Function Updated Location';

-- Test 7: Test RLS policies (should work for authenticated users)
SELECT 'Test 7: Testing RLS policies...' as test;
SELECT 
    COUNT(*) as total_locations_visible,
    COUNT(*) FILTER (WHERE is_active = true) as active_locations_visible
FROM public.locations;

-- Test 8: Clean up test data
SELECT 'Test 8: Cleaning up test data...' as test;
DELETE FROM public.locations 
WHERE name IN (
    'Function Updated Location',
    'Invalid Email Test',
    'Invalid State Test', 
    'Invalid ZIP Test'
) OR name LIKE 'Test Location -%' OR name LIKE 'Updated Test Location -%';

-- Final verification
SELECT 'Final Verification:' as section;
SELECT 
    'Triggers' as component,
    COUNT(*) as count
FROM information_schema.triggers 
WHERE event_object_table = 'locations'
UNION ALL
SELECT 
    'Constraints' as component,
    COUNT(*) as count
FROM information_schema.table_constraints 
WHERE table_name = 'locations' AND constraint_type = 'CHECK'
UNION ALL
SELECT 
    'Policies' as component,
    COUNT(*) as count
FROM pg_policies 
WHERE tablename = 'locations'
UNION ALL
SELECT 
    'Functions' as component,
    COUNT(*) as count
FROM information_schema.routines 
WHERE routine_name IN ('get_location_statistics', 'safely_update_location', 'validate_location_update', 'update_locations_updated_at', 'log_location_changes');

SELECT 'All tests completed successfully!' as final_status;
