-- Diagnose current treatment_addon_associations table structure
-- This will show us what columns exist and what data we have

DO $$
BEGIN
    RAISE NOTICE '=== DIAGNOSING TREATMENT ADDON ASSOCIATIONS TABLE ===';
    
    -- Check if table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'treatment_addon_associations') THEN
        RAISE NOTICE '✅ Table exists';
        
        -- Show table structure
        RAISE NOTICE '📋 Current table structure:';
        FOR rec IN 
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'treatment_addon_associations' 
                AND table_schema = 'public'
            ORDER BY ordinal_position
        LOOP
            RAISE NOTICE '  - %: % (nullable: %, default: %)', 
                rec.column_name, rec.data_type, rec.is_nullable, COALESCE(rec.column_default, 'none');
        END LOOP;
        
        -- Show constraints
        RAISE NOTICE '🔗 Current constraints:';
        FOR rec IN 
            SELECT constraint_name, constraint_type
            FROM information_schema.table_constraints 
            WHERE table_name = 'treatment_addon_associations'
        LOOP
            RAISE NOTICE '  - %: %', rec.constraint_name, rec.constraint_type;
        END LOOP;
        
        -- Show indexes
        RAISE NOTICE '📊 Current indexes:';
        FOR rec IN 
            SELECT indexname, indexdef
            FROM pg_indexes 
            WHERE tablename = 'treatment_addon_associations'
        LOOP
            RAISE NOTICE '  - %', rec.indexname;
        END LOOP;
        
        -- Show row count
        EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations' INTO rec;
        RAISE NOTICE '📈 Current row count: %', rec.count;
        
        -- Show sample data
        RAISE NOTICE '📄 Sample data (first 5 rows):';
        FOR rec IN 
            SELECT id, treatment_id, addon_id, created_at, updated_at
            FROM treatment_addon_associations 
            LIMIT 5
        LOOP
            RAISE NOTICE '  - ID: %, Treatment: %, Addon: %, Created: %', 
                rec.id, rec.treatment_id, rec.addon_id, rec.created_at;
        END LOOP;
        
        -- Check for missing is_active column specifically
        RAISE NOTICE '🔍 Checking for is_active column:';
        EXECUTE 'SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_name = ''treatment_addon_associations'' 
                AND column_name = ''is_active''
                AND table_schema = ''public''
        ) as has_is_active_column' INTO rec;
        IF rec.has_is_active_column THEN
            RAISE NOTICE '✅ is_active column EXISTS';
        ELSE
            RAISE NOTICE '❌ is_active column MISSING';
        END IF;
        
        -- Count total associations
        RAISE NOTICE '📊 Counting total associations:';
        EXECUTE 'SELECT COUNT(*) as total_records FROM treatment_addon_associations' INTO rec;
        RAISE NOTICE '📈 Total associations: %', rec.total_records;
        
    ELSE
        RAISE NOTICE '❌ Table does not exist';
    END IF;
    
    RAISE NOTICE '=== DIAGNOSIS COMPLETE ===';
END $$;

-- Also show the data in a readable format
SELECT 
    'Current Data' as info,
    id,
    treatment_id,
    addon_id,
    created_at,
    updated_at
FROM treatment_addon_associations
ORDER BY created_at DESC
LIMIT 10;
