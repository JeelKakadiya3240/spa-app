-- Diagnose current treatment_addon_associations table structure
-- This script will help us understand the current state before making changes

DO $$
DECLARE
    table_exists boolean := false;
    column_exists boolean := false;
    table_info record;
    column_info record;
BEGIN
    -- Check if treatment_addon_associations table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'treatment_addon_associations'
    ) INTO table_exists;
    
    RAISE NOTICE '=== TREATMENT ADDON ASSOCIATIONS TABLE DIAGNOSIS ===';
    RAISE NOTICE 'Table exists: %', table_exists;
    
    IF table_exists THEN
        -- Get table structure
        RAISE NOTICE '';
        RAISE NOTICE '=== TABLE STRUCTURE ===';
        FOR table_info IN 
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
            RAISE NOTICE 'Column: % | Type: % | Nullable: % | Default: % | Max Length: %', 
                table_info.column_name, 
                table_info.data_type, 
                table_info.is_nullable, 
                COALESCE(table_info.column_default, 'NULL'),
                COALESCE(table_info.character_maximum_length::text, 'N/A');
        END LOOP;
        
        -- Check if is_active column exists
        SELECT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'treatment_addon_associations'
            AND column_name = 'is_active'
        ) INTO column_exists;
        
        RAISE NOTICE '';
        RAISE NOTICE '=== IS_ACTIVE COLUMN STATUS ===';
        RAISE NOTICE 'is_active column exists: %', column_exists;
        
        -- Get constraints
        RAISE NOTICE '';
        RAISE NOTICE '=== TABLE CONSTRAINTS ===';
        FOR table_info IN 
            SELECT 
                tc.constraint_name,
                tc.constraint_type,
                kcu.column_name,
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name
            FROM information_schema.table_constraints AS tc 
            JOIN information_schema.key_column_usage AS kcu
                ON tc.constraint_name = kcu.constraint_name
                AND tc.table_schema = kcu.table_schema
            LEFT JOIN information_schema.constraint_column_usage AS ccu
                ON ccu.constraint_name = tc.constraint_name
                AND ccu.table_schema = tc.table_schema
            WHERE tc.table_schema = 'public'
            AND tc.table_name = 'treatment_addon_associations'
        LOOP
            RAISE NOTICE 'Constraint: % | Type: % | Column: % | References: %.%', 
                table_info.constraint_name,
                table_info.constraint_type,
                table_info.column_name,
                COALESCE(table_info.foreign_table_name, 'N/A'),
                COALESCE(table_info.foreign_column_name, 'N/A');
        END LOOP;
        
        -- Get indexes
        RAISE NOTICE '';
        RAISE NOTICE '=== TABLE INDEXES ===';
        FOR table_info IN 
            SELECT 
                indexname,
                indexdef
            FROM pg_indexes 
            WHERE schemaname = 'public' 
            AND tablename = 'treatment_addon_associations'
        LOOP
            RAISE NOTICE 'Index: % | Definition: %', 
                table_info.indexname,
                table_info.indexdef;
        END LOOP;
        
        -- Get row count
        EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations' INTO table_info;
        RAISE NOTICE '';
        RAISE NOTICE '=== DATA SUMMARY ===';
        RAISE NOTICE 'Total rows: %', table_info.count;
        
        -- Sample data (first 5 rows)
        RAISE NOTICE '';
        RAISE NOTICE '=== SAMPLE DATA (First 5 rows) ===';
        FOR table_info IN 
            SELECT * FROM treatment_addon_associations LIMIT 5
        LOOP
            RAISE NOTICE 'Row: %', table_info;
        END LOOP;
        
    ELSE
        RAISE NOTICE 'Table treatment_addon_associations does not exist!';
        RAISE NOTICE 'You may need to create it first.';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '=== RECOMMENDATIONS ===';
    
    IF NOT table_exists THEN
        RAISE NOTICE '1. Create the treatment_addon_associations table first';
    ELSIF NOT column_exists THEN
        RAISE NOTICE '1. Safe to add is_active column with default value TRUE';
        RAISE NOTICE '2. Consider adding NOT NULL constraint after setting default values';
    ELSE
        RAISE NOTICE '1. is_active column already exists - no action needed';
    END IF;
    
END $$;
