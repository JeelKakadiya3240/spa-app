-- Database Health Check Script
-- Comprehensive check of all database tables and relationships

DO $$
DECLARE
    rec RECORD;
    table_count INTEGER := 0;
    constraint_count INTEGER := 0;
    index_count INTEGER := 0;
    total_records INTEGER := 0;
BEGIN
    RAISE NOTICE '=================================';
    RAISE NOTICE 'DATABASE HEALTH CHECK';
    RAISE NOTICE '=================================';
    RAISE NOTICE '';
    
    -- Check all tables
    RAISE NOTICE '1. TABLE STRUCTURE CHECK';
    RAISE NOTICE '------------------------';
    
    FOR rec IN 
        SELECT 
            schemaname,
            tablename,
            hasindexes,
            hasrules,
            hastriggers
        FROM pg_tables 
        WHERE schemaname = 'public'
        ORDER BY tablename
    LOOP
        table_count := table_count + 1;
        RAISE NOTICE 'Table: % (indexes: %, rules: %, triggers: %)', 
            rec.tablename, rec.hasindexes, rec.hasrules, rec.hastriggers;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Total tables found: %', table_count;
    
    -- Check constraints
    RAISE NOTICE '';
    RAISE NOTICE '2. CONSTRAINT CHECK';
    RAISE NOTICE '-------------------';
    
    FOR rec IN
        SELECT 
            tc.table_name,
            tc.constraint_name,
            tc.constraint_type
        FROM information_schema.table_constraints tc
        WHERE tc.table_schema = 'public'
        AND tc.constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE')
        ORDER BY tc.table_name, tc.constraint_type
    LOOP
        constraint_count := constraint_count + 1;
        RAISE NOTICE '% - %: %', rec.table_name, rec.constraint_type, rec.constraint_name;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Total constraints found: %', constraint_count;
    
    -- Check indexes
    RAISE NOTICE '';
    RAISE NOTICE '3. INDEX CHECK';
    RAISE NOTICE '--------------';
    
    FOR rec IN
        SELECT 
            schemaname,
            tablename,
            indexname,
            indexdef
        FROM pg_indexes
        WHERE schemaname = 'public'
        ORDER BY tablename, indexname
    LOOP
        index_count := index_count + 1;
        RAISE NOTICE '%.%: %', rec.tablename, rec.indexname, 
            CASE WHEN length(rec.indexdef) > 80 THEN 
                substring(rec.indexdef from 1 for 77) || '...'
            ELSE rec.indexdef END;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Total indexes found: %', index_count;
    
    -- Check data counts
    RAISE NOTICE '';
    RAISE NOTICE '4. DATA COUNT CHECK';
    RAISE NOTICE '-------------------';
    
    -- Core business tables
    DECLARE
        locations_count INTEGER;
        rooms_count INTEGER;
        equipment_count INTEGER;
        room_equipment_count INTEGER;
        treatments_count INTEGER;
        clients_count INTEGER;
        appointments_count INTEGER;
        bookings_count INTEGER;
    BEGIN
        -- Safe counting with error handling
        BEGIN
            SELECT COUNT(*) INTO locations_count FROM locations;
        EXCEPTION WHEN OTHERS THEN
            locations_count := -1;
        END;
        
        BEGIN
            SELECT COUNT(*) INTO rooms_count FROM rooms;
        EXCEPTION WHEN OTHERS THEN
            rooms_count := -1;
        END;
        
        BEGIN
            SELECT COUNT(*) INTO equipment_count FROM equipment;
        EXCEPTION WHEN OTHERS THEN
            equipment_count := -1;
        END;
        
        BEGIN
            SELECT COUNT(*) INTO room_equipment_count FROM room_equipment;
        EXCEPTION WHEN OTHERS THEN
            room_equipment_count := -1;
        END;
        
        BEGIN
            SELECT COUNT(*) INTO treatments_count FROM treatments;
        EXCEPTION WHEN OTHERS THEN
            treatments_count := -1;
        END;
        
        BEGIN
            SELECT COUNT(*) INTO clients_count FROM client_profiles;
        EXCEPTION WHEN OTHERS THEN
            clients_count := -1;
        END;
        
        BEGIN
            SELECT COUNT(*) INTO appointments_count FROM appointments;
        EXCEPTION WHEN OTHERS THEN
            appointments_count := -1;
        END;
        
        BEGIN
            SELECT COUNT(*) INTO bookings_count FROM room_bookings;
        EXCEPTION WHEN OTHERS THEN
            bookings_count := -1;
        END;
        
        RAISE NOTICE 'Locations: %', CASE WHEN locations_count = -1 THEN 'ERROR' ELSE locations_count::text END;
        RAISE NOTICE 'Rooms: %', CASE WHEN rooms_count = -1 THEN 'ERROR' ELSE rooms_count::text END;
        RAISE NOTICE 'Equipment: %', CASE WHEN equipment_count = -1 THEN 'ERROR' ELSE equipment_count::text END;
        RAISE NOTICE 'Room Equipment: %', CASE WHEN room_equipment_count = -1 THEN 'ERROR' ELSE room_equipment_count::text END;
        RAISE NOTICE 'Treatments: %', CASE WHEN treatments_count = -1 THEN 'ERROR' ELSE treatments_count::text END;
        RAISE NOTICE 'Clients: %', CASE WHEN clients_count = -1 THEN 'ERROR' ELSE clients_count::text END;
        RAISE NOTICE 'Appointments: %', CASE WHEN appointments_count = -1 THEN 'ERROR' ELSE appointments_count::text END;
        RAISE NOTICE 'Room Bookings: %', CASE WHEN bookings_count = -1 THEN 'ERROR' ELSE bookings_count::text END;
        
        total_records := COALESCE(locations_count, 0) + COALESCE(rooms_count, 0) + 
                        COALESCE(equipment_count, 0) + COALESCE(room_equipment_count, 0) +
                        COALESCE(treatments_count, 0) + COALESCE(clients_count, 0) +
                        COALESCE(appointments_count, 0) + COALESCE(bookings_count, 0);
    END;
    
    -- Check critical relationships
    RAISE NOTICE '';
    RAISE NOTICE '5. RELATIONSHIP CHECK';
    RAISE NOTICE '---------------------';
    
    -- Room equipment relationships
    BEGIN
        IF EXISTS (
            SELECT 1 FROM room_equipment re
            JOIN rooms r ON re.room_id = r.id
            JOIN equipment e ON re.equipment_id = e.id
            LIMIT 1
        ) THEN
            RAISE NOTICE '✅ Room-Equipment relationships: OK';
        ELSE
            RAISE NOTICE '⚠️  Room-Equipment relationships: No data found';
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ Room-Equipment relationships: ERROR - %', SQLERRM;
    END;
    
    -- Room bookings relationships
    BEGIN
        IF EXISTS (
            SELECT 1 FROM room_bookings rb
            JOIN rooms r ON rb.room_id = r.id
            LIMIT 1
        ) THEN
            RAISE NOTICE '✅ Room-Booking relationships: OK';
        ELSE
            RAISE NOTICE '⚠️  Room-Booking relationships: No data found';
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ Room-Booking relationships: ERROR - %', SQLERRM;
    END;
    
    -- Summary
    RAISE NOTICE '';
    RAISE NOTICE '=================================';
    RAISE NOTICE 'HEALTH CHECK SUMMARY';
    RAISE NOTICE '=================================';
    RAISE NOTICE 'Tables: %', table_count;
    RAISE NOTICE 'Constraints: %', constraint_count;
    RAISE NOTICE 'Indexes: %', index_count;
    RAISE NOTICE 'Total Records: %', total_records;
    RAISE NOTICE '';
    RAISE NOTICE 'Database health check completed successfully!';
    RAISE NOTICE '=================================';
    
END $$;
