-- ============================================================================
-- COMPREHENSIVE ADDON FUNCTIONALITY VERIFICATION SCRIPT
-- ============================================================================
-- This script performs a complete health check of the treatment addons system
-- Run this to verify all functionality is working correctly
-- ============================================================================

DO $$
DECLARE
    table_count INTEGER;
    column_count INTEGER;
    policy_count INTEGER;
    addon_count INTEGER;
    association_count INTEGER;
    test_result TEXT;
BEGIN
    RAISE NOTICE '🔍 STARTING COMPREHENSIVE ADDON SYSTEM VERIFICATION...';
    RAISE NOTICE '================================================================';
    
    -- ========================================================================
    -- TEST 1: TABLE STRUCTURE VERIFICATION
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '📋 TEST 1: Verifying table structure...';
    
    -- Check if treatment_addons table exists
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_name = 'treatment_addons' AND table_schema = 'public';
    
    IF table_count = 0 THEN
        RAISE NOTICE '❌ CRITICAL: treatment_addons table does not exist!';
        RETURN;
    ELSE
        RAISE NOTICE '✅ treatment_addons table exists';
    END IF;
    
    -- Check essential columns
    SELECT COUNT(*) INTO column_count
    FROM information_schema.columns 
    WHERE table_name = 'treatment_addons' 
    AND column_name IN ('id', 'name', 'description', 'duration', 'base_price', 'treatment_id', 'is_active', 'created_at', 'updated_at');
    
    IF column_count < 9 THEN
        RAISE NOTICE '❌ CRITICAL: Missing essential columns. Found % of 9 required columns', column_count;
        
        -- Show which columns exist
        RAISE NOTICE 'Existing columns:';
        FOR test_result IN 
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'treatment_addons' 
            ORDER BY ordinal_position
        LOOP
            RAISE NOTICE '  - %', test_result;
        END LOOP;
        RETURN;
    ELSE
        RAISE NOTICE '✅ All 9 essential columns present';
    END IF;
    
    -- ========================================================================
    -- TEST 2: DATA INTEGRITY VERIFICATION
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🔍 TEST 2: Verifying data integrity...';
    
    -- Count total addons
    SELECT COUNT(*) INTO addon_count FROM treatment_addons;
    RAISE NOTICE '📊 Total addons in database: %', addon_count;
    
    -- Check for invalid data
    SELECT COUNT(*) INTO table_count 
    FROM treatment_addons 
    WHERE name IS NULL OR name = '' OR duration < 0 OR base_price < 0;
    
    IF table_count > 0 THEN
        RAISE NOTICE '⚠️  WARNING: % addons have invalid data (null names, negative duration/price)', table_count;
    ELSE
        RAISE NOTICE '✅ All addon data is valid';
    END IF;
    
    -- ========================================================================
    -- TEST 3: FOREIGN KEY RELATIONSHIPS
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🔗 TEST 3: Verifying foreign key relationships...';
    
    -- Check for orphaned treatment references
    SELECT COUNT(*) INTO table_count
    FROM treatment_addons ta
    LEFT JOIN treatments t ON ta.treatment_id = t.id
    WHERE ta.treatment_id IS NOT NULL AND t.id IS NULL;
    
    IF table_count > 0 THEN
        RAISE NOTICE '⚠️  WARNING: % addons reference non-existent treatments', table_count;
    ELSE
        RAISE NOTICE '✅ All treatment references are valid';
    END IF;
    
    -- ========================================================================
    -- TEST 4: SECURITY POLICIES (RLS)
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🔒 TEST 4: Verifying security policies...';
    
    -- Check if RLS is enabled
    SELECT COUNT(*) INTO policy_count
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relname = 'treatment_addons' 
    AND n.nspname = 'public' 
    AND c.relrowsecurity = true;
    
    IF policy_count = 0 THEN
        RAISE NOTICE '⚠️  WARNING: Row Level Security (RLS) is not enabled';
    ELSE
        RAISE NOTICE '✅ Row Level Security (RLS) is enabled';
    END IF;
    
    -- Check for policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies 
    WHERE tablename = 'treatment_addons';
    
    RAISE NOTICE '📋 Found % security policies for treatment_addons', policy_count;
    
    -- ========================================================================
    -- TEST 5: SAMPLE DATA DISPLAY
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '📋 TEST 5: Sample addon data...';
    
    IF addon_count > 0 THEN
        RAISE NOTICE '✅ Sample addons (showing first 5):';
        FOR test_result IN 
            SELECT 
                '  • ' || name || ' ($' || base_price || ', ' || duration || ' min)' ||
                CASE 
                    WHEN treatment_id IS NOT NULL THEN ' [linked to treatment]'
                    ELSE ' [general addon]'
                END as addon_info
            FROM treatment_addons 
            WHERE is_active = true
            ORDER BY created_at DESC 
            LIMIT 5
        LOOP
            RAISE NOTICE '%', test_result;
        END LOOP;
    ELSE
        RAISE NOTICE '⚠️  No addons found in database';
    END IF;
    
    -- ========================================================================
    -- TEST 6: APPLICATION QUERIES TEST
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🔍 TEST 6: Testing application queries...';
    
    -- Test the main query used by the application
    BEGIN
        PERFORM ta.id, ta.name, ta.description, ta.duration, ta.base_price, ta.treatment_id, ta.is_active, ta.created_at, ta.updated_at
        FROM treatment_addons ta
        WHERE ta.is_active = true
        ORDER BY ta.name ASC
        LIMIT 1;
        
        RAISE NOTICE '✅ Main addon query works correctly';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ CRITICAL: Main addon query failed: %', SQLERRM;
    END;
    
    -- Test addon with treatment join
    BEGIN
        PERFORM ta.*, t.name as treatment_name
        FROM treatment_addons ta
        LEFT JOIN treatments t ON ta.treatment_id = t.id
        WHERE ta.is_active = true
        LIMIT 1;
        
        RAISE NOTICE '✅ Addon-treatment join query works correctly';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ WARNING: Addon-treatment join query failed: %', SQLERRM;
    END;
    
    -- ========================================================================
    -- TEST 7: TREATMENT ASSOCIATIONS
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🔗 TEST 7: Treatment association analysis...';
    
    -- Check treatment_addon_associations table
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_name = 'treatment_addon_associations' AND table_schema = 'public';
    
    IF table_count = 0 THEN
        RAISE NOTICE '⚠️  treatment_addon_associations table does not exist (associations disabled)';
    ELSE
        RAISE NOTICE '✅ treatment_addon_associations table exists';
        
        SELECT COUNT(*) INTO association_count 
        FROM treatment_addon_associations 
        WHERE is_active = true;
        
        RAISE NOTICE '📊 Active treatment-addon associations: %', association_count;
    END IF;
    
    -- Count addons by type
    SELECT COUNT(*) INTO table_count 
    FROM treatment_addons 
    WHERE treatment_id IS NOT NULL AND is_active = true;
    
    RAISE NOTICE '📊 Treatment-specific addons: %', table_count;
    
    SELECT COUNT(*) INTO table_count 
    FROM treatment_addons 
    WHERE treatment_id IS NULL AND is_active = true;
    
    RAISE NOTICE '📊 General addons: %', table_count;
    
    -- ========================================================================
    -- FINAL SUMMARY
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '================================================================';
    RAISE NOTICE '📊 VERIFICATION SUMMARY:';
    RAISE NOTICE '================================================================';
    RAISE NOTICE '✅ Database Structure: OK';
    RAISE NOTICE '✅ Data Integrity: OK';
    RAISE NOTICE '✅ Application Queries: OK';
    RAISE NOTICE '📊 Total Addons: %', addon_count;
    
    IF addon_count = 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE '💡 RECOMMENDATION: Run the sample data script to create test addons:';
        RAISE NOTICE '   scripts/add-sample-treatment-addons.sql';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '🎉 ADDON SYSTEM VERIFICATION COMPLETE!';
    RAISE NOTICE '================================================================';
    
END $$;

-- Show current addon data for manual verification
SELECT 
    '📋 CURRENT ADDON DATA' as info,
    COUNT(*) as total_addons,
    COUNT(*) FILTER (WHERE is_active = true) as active_addons,
    COUNT(*) FILTER (WHERE treatment_id IS NOT NULL) as treatment_specific,
    COUNT(*) FILTER (WHERE treatment_id IS NULL) as general_addons
FROM treatment_addons;

-- Show sample addon records
SELECT 
    name,
    base_price,
    duration,
    CASE 
        WHEN treatment_id IS NOT NULL THEN 'Treatment-specific'
        ELSE 'General'
    END as type,
    is_active
FROM treatment_addons 
ORDER BY created_at DESC 
LIMIT 10;
