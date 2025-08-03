-- Database Health Check Script
-- This script verifies all tables exist and have data

DO $$
DECLARE
    table_name TEXT;
    record_count INTEGER;
    total_tables INTEGER := 0;
    tables_with_data INTEGER := 0;
BEGIN
    RAISE NOTICE 'Database Health Check';
    RAISE NOTICE '====================';
    RAISE NOTICE '';
    
    -- Check each main table
    FOR table_name IN 
        SELECT t.table_name 
        FROM information_schema.tables t
        WHERE t.table_schema = 'public' 
        AND t.table_type = 'BASE TABLE'
        AND t.table_name NOT LIKE 'pg_%'
        ORDER BY t.table_name
    LOOP
        total_tables := total_tables + 1;
        
        EXECUTE format('SELECT COUNT(*) FROM %I', table_name) INTO record_count;
        
        IF record_count > 0 THEN
            tables_with_data := tables_with_data + 1;
            RAISE NOTICE '✅ % - % records', table_name, record_count;
        ELSE
            RAISE NOTICE '⚠️  % - 0 records (empty)', table_name;
        END IF;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Summary:';
    RAISE NOTICE '--------';
    RAISE NOTICE 'Total tables: %', total_tables;
    RAISE NOTICE 'Tables with data: %', tables_with_data;
    RAISE NOTICE 'Empty tables: %', (total_tables - tables_with_data);
    
    IF tables_with_data >= 10 THEN
        RAISE NOTICE '✅ Database appears healthy with sample data';
    ELSE
        RAISE NOTICE '⚠️  Database may need sample data population';
    END IF;
    
END $$;
