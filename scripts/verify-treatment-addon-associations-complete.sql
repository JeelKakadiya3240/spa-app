-- Comprehensive verification script for treatment_addon_associations table
-- This script tests all functionality and ensures everything is working correctly

-- Step 1: Verify table structure
SELECT 
    'Table structure verification' as test_step,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Step 2: Verify constraints
SELECT 
    'Constraint verification' as test_step,
    constraint_name,
    constraint_type
FROM information_schema.table_constraints 
WHERE table_schema = 'public' 
AND table_name = 'treatment_addon_associations'
ORDER BY constraint_type, constraint_name;

-- Step 3: Verify indexes
SELECT 
    'Index verification' as test_step,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename = 'treatment_addon_associations'
ORDER BY indexname;

-- Step 4: Test basic CRUD operations
DO $$
DECLARE
    test_treatment_id UUID;
    test_addon_id UUID;
    test_association_id UUID;
    association_count INTEGER;
BEGIN
    -- Get a test treatment (create one if none exists)
    SELECT id INTO test_treatment_id FROM treatments LIMIT 1;
    
    IF test_treatment_id IS NULL THEN
        INSERT INTO treatments (name, description, duration_minutes, base_price, is_active)
        VALUES ('Test Treatment for Associations', 'Test treatment for verification', 60, 100.00, true)
        RETURNING id INTO test_treatment_id;
        RAISE NOTICE 'Created test treatment: %', test_treatment_id;
    END IF;
    
    -- Get a test addon (create one if none exists)
    SELECT id INTO test_addon_id FROM treatment_addons LIMIT 1;
    
    IF test_addon_id IS NULL THEN
        INSERT INTO treatment_addons (name, description, additional_time_minutes, additional_price, is_active)
        VALUES ('Test Addon for Associations', 'Test addon for verification', 15, 25.00, true)
        RETURNING id INTO test_addon_id;
        RAISE NOTICE 'Created test addon: %', test_addon_id;
    END IF;
    
    -- Test INSERT operation
    INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
    VALUES (test_treatment_id, test_addon_id, true)
    ON CONFLICT (treatment_id, addon_id) DO UPDATE SET
        is_active = EXCLUDED.is_active,
        updated_at = NOW()
    RETURNING id INTO test_association_id;
    
    RAISE NOTICE 'Test association created/updated: %', test_association_id;
    
    -- Test SELECT operation
    SELECT COUNT(*) INTO association_count
    FROM treatment_addon_associations
    WHERE treatment_id = test_treatment_id 
    AND addon_id = test_addon_id 
    AND is_active = true;
    
    IF association_count = 1 THEN
        RAISE NOTICE 'SELECT test passed: Found active association';
    ELSE
        RAISE NOTICE 'SELECT test failed: Expected 1, found %', association_count;
    END IF;
    
    -- Test UPDATE operation
    UPDATE treatment_addon_associations
    SET is_active = false,
        updated_at = NOW()
    WHERE id = test_association_id;
    
    -- Verify UPDATE
    SELECT COUNT(*) INTO association_count
    FROM treatment_addon_associations
    WHERE id = test_association_id 
    AND is_active = false;
    
    IF association_count = 1 THEN
        RAISE NOTICE 'UPDATE test passed: Association deactivated';
    ELSE
        RAISE NOTICE 'UPDATE test failed: Association not properly deactivated';
    END IF;
    
    -- Test reactivation
    UPDATE treatment_addon_associations
    SET is_active = true,
        updated_at = NOW()
    WHERE id = test_association_id;
    
    RAISE NOTICE 'CRUD operations test completed successfully';
    
END $$;

-- Step 5: Test query performance with indexes
EXPLAIN (ANALYZE, BUFFERS) 
SELECT taa.*, t.name as treatment_name, ta.name as addon_name
FROM treatment_addon_associations taa
JOIN treatments t ON taa.treatment_id = t.id
JOIN treatment_addons ta ON taa.addon_id = ta.id
WHERE taa.is_active = true;

-- Step 6: Test foreign key constraints
DO $$
DECLARE
    constraint_test_passed BOOLEAN := true;
BEGIN
    -- Test treatment_id foreign key constraint
    BEGIN
        INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
        VALUES ('00000000-0000-0000-0000-000000000000', 
                (SELECT id FROM treatment_addons LIMIT 1), 
                true);
        RAISE NOTICE 'Foreign key constraint test FAILED: Invalid treatment_id was accepted';
        constraint_test_passed := false;
    EXCEPTION WHEN foreign_key_violation THEN
        RAISE NOTICE 'Foreign key constraint test PASSED: Invalid treatment_id rejected';
    END;
    
    -- Test addon_id foreign key constraint
    BEGIN
        INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
        VALUES ((SELECT id FROM treatments LIMIT 1),
                '00000000-0000-0000-0000-000000000000', 
                true);
        RAISE NOTICE 'Foreign key constraint test FAILED: Invalid addon_id was accepted';
        constraint_test_passed := false;
    EXCEPTION WHEN foreign_key_violation THEN
        RAISE NOTICE 'Foreign key constraint test PASSED: Invalid addon_id rejected';
    END;
    
    IF constraint_test_passed THEN
        RAISE NOTICE 'All foreign key constraint tests passed';
    END IF;
    
END $$;

-- Step 7: Test unique constraint
DO $$
DECLARE
    test_treatment_id UUID;
    test_addon_id UUID;
BEGIN
    SELECT id INTO test_treatment_id FROM treatments LIMIT 1;
    SELECT id INTO test_addon_id FROM treatment_addons LIMIT 1;
    
    -- Try to insert duplicate
    BEGIN
        INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
        VALUES (test_treatment_id, test_addon_id, true);
        
        INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
        VALUES (test_treatment_id, test_addon_id, true);
        
        RAISE NOTICE 'Unique constraint test FAILED: Duplicate was accepted';
    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE 'Unique constraint test PASSED: Duplicate rejected';
    END;
    
END $$;

-- Step 8: Final data summary
SELECT 
    'Final verification summary' as test_step,
    COUNT(*) as total_associations,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_associations,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_associations,
    COUNT(DISTINCT treatment_id) as treatments_with_addons,
    COUNT(DISTINCT addon_id) as addons_in_use,
    MIN(created_at) as earliest_association,
    MAX(created_at) as latest_association
FROM treatment_addon_associations;

-- Step 9: Performance verification
SELECT 
    'Performance check' as test_step,
    schemaname,
    tablename,
    indexname,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes 
WHERE schemaname = 'public' 
AND tablename = 'treatment_addon_associations'
ORDER BY indexname;

-- Final completion message
SELECT 
    'Verification complete' as test_step,
    'All tests completed - check results above' as message,
    NOW() as completion_time;
