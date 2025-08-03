-- Force Populate Room Equipment Assignments
-- This script ensures room equipment assignments exist for testing

DO $$
DECLARE
    room_record RECORD;
    equipment_record RECORD;
    assignment_count INTEGER := 0;
BEGIN
    RAISE NOTICE 'Force Populating Room Equipment Assignments';
    RAISE NOTICE '==========================================';
    
    -- Clear existing assignments first
    DELETE FROM room_equipment;
    RAISE NOTICE 'Cleared existing room equipment assignments';
    
    -- Create assignments for every room with basic equipment
    FOR room_record IN 
        SELECT id, name FROM rooms WHERE is_active = true
    LOOP
        RAISE NOTICE 'Processing room: %', room_record.name;
        
        -- Add basic equipment to every room
        FOR equipment_record IN 
            SELECT id, name FROM equipment WHERE is_active = true LIMIT 3
        LOOP
            INSERT INTO room_equipment (
                room_id,
                equipment_id,
                quantity,
                is_built_in,
                is_active
            ) VALUES (
                room_record.id,
                equipment_record.id,
                1,
                true,
                true
            );
            
            assignment_count := assignment_count + 1;
            RAISE NOTICE '  - Added: % to %', equipment_record.name, room_record.name;
        END LOOP;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Summary:';
    RAISE NOTICE '--------';
    RAISE NOTICE 'Total assignments created: %', assignment_count;
    
    -- Verify assignments exist
    DECLARE
        verification_count INTEGER;
    BEGIN
        SELECT COUNT(*) INTO verification_count FROM room_equipment;
        RAISE NOTICE 'Verification: % assignments found in database', verification_count;
        
        IF verification_count > 0 THEN
            RAISE NOTICE '✅ Room equipment assignments successfully created!';
        ELSE
            RAISE NOTICE '❌ No room equipment assignments found after creation';
        END IF;
    END;
    
END $$;
