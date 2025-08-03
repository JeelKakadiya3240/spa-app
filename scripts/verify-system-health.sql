-- Verify System Health
-- This script checks all major system components

DO $$
DECLARE
    table_count INTEGER;
    room_count INTEGER;
    equipment_count INTEGER;
    room_equipment_count INTEGER;
    client_count INTEGER;
    location_count INTEGER;
    treatment_count INTEGER;
    booking_count INTEGER;
BEGIN
    RAISE NOTICE 'System Health Verification';
    RAISE NOTICE '========================';
    RAISE NOTICE '';
    
    -- Check core tables exist
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name IN (
        'rooms', 'equipment', 'room_equipment', 'client_profiles', 
        'locations', 'treatments', 'room_bookings', 'appointments'
    );
    
    RAISE NOTICE 'Core Tables: % of 8 found', table_count;
    
    -- Check data counts
    SELECT COUNT(*) INTO room_count FROM rooms WHERE is_active = true;
    SELECT COUNT(*) INTO equipment_count FROM equipment WHERE is_active = true;
    SELECT COUNT(*) INTO room_equipment_count FROM room_equipment WHERE is_active = true;
    SELECT COUNT(*) INTO client_count FROM client_profiles WHERE is_active = true;
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    SELECT COUNT(*) INTO treatment_count FROM treatments WHERE is_active = true;
    SELECT COUNT(*) INTO booking_count FROM room_bookings;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Data Summary:';
    RAISE NOTICE '-------------';
    RAISE NOTICE 'Active Rooms: %', room_count;
    RAISE NOTICE 'Active Equipment: %', equipment_count;
    RAISE NOTICE 'Room Equipment Assignments: %', room_equipment_count;
    RAISE NOTICE 'Active Clients: %', client_count;
    RAISE NOTICE 'Active Locations: %', location_count;
    RAISE NOTICE 'Active Treatments: %', treatment_count;
    RAISE NOTICE 'Room Bookings: %', booking_count;
    
    -- Check relationships
    RAISE NOTICE '';
    RAISE NOTICE 'Relationship Checks:';
    RAISE NOTICE '-------------------';
    
    -- Room equipment relationships
    IF room_equipment_count > 0 THEN
        RAISE NOTICE '✅ Room equipment assignments exist';
    ELSE
        RAISE NOTICE '❌ No room equipment assignments found';
    END IF;
    
    -- Client profiles relationship
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'room_bookings_client_id_fkey' 
        AND table_name = 'room_bookings'
    ) THEN
        RAISE NOTICE '✅ Room bookings client relationship exists';
    ELSE
        RAISE NOTICE '❌ Room bookings client relationship missing';
    END IF;
    
    -- Sample room equipment data
    IF room_equipment_count > 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE 'Sample Room Equipment:';
        RAISE NOTICE '---------------------';
        
        FOR room_count IN 1..3 LOOP
            DECLARE
                sample_record RECORD;
            BEGIN
                SELECT 
                    r.name as room_name,
                    e.name as equipment_name,
                    re.is_built_in,
                    re.is_active
                INTO sample_record
                FROM room_equipment re
                JOIN rooms r ON re.room_id = r.id
                JOIN equipment e ON re.equipment_id = e.id
                WHERE re.is_active = true
                ORDER BY r.name, e.name
                OFFSET (room_count - 1) LIMIT 1;
                
                IF FOUND THEN
                    RAISE NOTICE '% -> % (built_in: %, active: %)', 
                        sample_record.room_name,
                        sample_record.equipment_name,
                        sample_record.is_built_in,
                        sample_record.is_active;
                END IF;
            END;
        END LOOP;
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE 'System Health Check Complete!';
    
END $$;
