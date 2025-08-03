-- Verify Room Equipment Table Structure
-- This script checks that the room_equipment table has the correct columns

DO $$
DECLARE
    column_exists BOOLEAN;
    table_exists BOOLEAN;
    column_name_var TEXT;
    record_count INTEGER;
BEGIN
    -- Check if table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'room_equipment'
    ) INTO table_exists;
    
    IF NOT table_exists THEN
        RAISE NOTICE 'ERROR: room_equipment table does not exist';
        RETURN;
    END IF;
    
    RAISE NOTICE 'Room Equipment Table Structure Verification:';
    RAISE NOTICE '================================================';
    
    -- Check for is_built_in column (correct)
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'room_equipment' 
        AND column_name = 'is_built_in'
    ) INTO column_exists;
    
    IF column_exists THEN
        RAISE NOTICE '✅ is_built_in column exists (CORRECT)';
    ELSE
        RAISE NOTICE '❌ is_built_in column missing (PROBLEM)';
    END IF;
    
    -- Check for is_permanent column (should NOT exist)
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'room_equipment' 
        AND column_name = 'is_permanent'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        RAISE NOTICE '✅ is_permanent column does not exist (CORRECT)';
    ELSE
        RAISE NOTICE '❌ is_permanent column exists (PROBLEM - should be is_built_in)';
    END IF;
    
    -- Check for is_active column
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'room_equipment' 
        AND column_name = 'is_active'
    ) INTO column_exists;
    
    IF column_exists THEN
        RAISE NOTICE '✅ is_active column exists (CORRECT)';
    ELSE
        RAISE NOTICE '❌ is_active column missing (PROBLEM)';
    END IF;
    
    -- Show all columns in the table
    RAISE NOTICE '';
    RAISE NOTICE 'All columns in room_equipment table:';
    RAISE NOTICE '-----------------------------------';
    
    FOR column_name_var IN 
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'room_equipment' 
        ORDER BY ordinal_position
    LOOP
        RAISE NOTICE '- %', column_name_var;
    END LOOP;
    
    -- Count records
    SELECT COUNT(*) INTO record_count FROM room_equipment;
    RAISE NOTICE '';
    RAISE NOTICE 'Total room equipment records: %', record_count;
    
    -- Show sample data
    RAISE NOTICE '';
    RAISE NOTICE 'Sample room equipment data:';
    RAISE NOTICE '----------------------------';
    
    FOR column_name_var IN 
        SELECT 
            r.name || ' -> ' || e.name || ' (built_in: ' || re.is_built_in || ', active: ' || re.is_active || ')'
        FROM room_equipment re
        JOIN rooms r ON re.room_id = r.id
        JOIN equipment e ON re.equipment_id = e.id
        LIMIT 5
    LOOP
        RAISE NOTICE '- %', column_name_var;
    END LOOP;
    
END $$;
