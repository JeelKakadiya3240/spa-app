-- Diagnose current treatment_addon_associations table structure
-- This script will check the table structure and identify any missing columns

DO $$
BEGIN
    RAISE NOTICE '=== TREATMENT ADDON ASSOCIATIONS TABLE DIAGNOSIS ===';
    
    -- Check if table exists
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'treatment_addon_associations'
    ) THEN
        RAISE NOTICE '✅ Table treatment_addon_associations exists';
        
        -- Show current table structure
        RAISE NOTICE '';
        RAISE NOTICE '📋 Current table structure:';
        
        -- Get column information
        FOR rec IN 
            SELECT 
                column_name,
                data_type,
                is_nullable,
                column_default,
                character_maximum_length
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'treatment_addon_associations'
            ORDER BY ordinal_position
        LOOP
            RAISE NOTICE '  - % | % | Nullable: % | Default: %', 
                rec.column_name, 
                rec.data_type, 
                rec.is_nullable, 
                COALESCE(rec.column_default, 'NULL');
        END LOOP;
        
        -- Check if is_active column exists
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'treatment_addon_associations'
            AND column_name = 'is_active'
        ) THEN
            RAISE NOTICE '';
            RAISE NOTICE '✅ is_active column already exists';
        ELSE
            RAISE NOTICE '';
            RAISE NOTICE '❌ is_active column is MISSING';
            RAISE NOTICE '📝 Recommendation: Run add-is-active-to-treatment-addon-associations.sql';
        END IF;
        
        -- Show constraints
        RAISE NOTICE '';
        RAISE NOTICE '🔒 Table constraints:';
        FOR rec IN 
            SELECT 
                constraint_name,
                constraint_type
            FROM information_schema.table_constraints 
            WHERE table_schema = 'public' 
            AND table_name = 'treatment_addon_associations'
        LOOP
            RAISE NOTICE '  - % (%)', rec.constraint_name, rec.constraint_type;
        END LOOP;
        
        -- Show indexes
        RAISE NOTICE '';
        RAISE NOTICE '📊 Table indexes:';
        FOR rec IN 
            SELECT 
                indexname,
                indexdef
            FROM pg_indexes 
            WHERE schemaname = 'public' 
            AND tablename = 'treatment_addon_associations'
        LOOP
            RAISE NOTICE '  - %: %', rec.indexname, rec.indexdef;
        END LOOP;
        
        -- Show row count and sample data
        EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations' INTO rec;
        RAISE NOTICE '';
        RAISE NOTICE '📈 Total rows: %', rec.count;
        
        IF rec.count > 0 THEN
            RAISE NOTICE '';
            RAISE NOTICE '📋 Sample data (first 5 rows):';
            FOR rec IN 
                SELECT * FROM treatment_addon_associations LIMIT 5
            LOOP
                RAISE NOTICE '  Row: %', rec;
            END LOOP;
        END IF;
        
    ELSE
        RAISE NOTICE '❌ Table treatment_addon_associations does NOT exist';
        RAISE NOTICE '📝 Recommendation: Create the table first before adding is_active column';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '=== DIAGNOSIS COMPLETE ===';
END $$;
