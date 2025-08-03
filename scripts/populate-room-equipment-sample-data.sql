-- Populate Room Equipment Sample Data
-- This script adds sample room equipment assignments to test the system

DO $$
DECLARE
    room_record RECORD;
    equipment_record RECORD;
    room_count INTEGER := 0;
    equipment_count INTEGER := 0;
BEGIN
    RAISE NOTICE 'Populating Room Equipment Sample Data';
    RAISE NOTICE '=====================================';
    
    -- Check if we have rooms and equipment
    SELECT COUNT(*) INTO room_count FROM rooms WHERE is_active = true;
    SELECT COUNT(*) INTO equipment_count FROM equipment WHERE is_active = true;
    
    RAISE NOTICE 'Found % active rooms and % active equipment items', room_count, equipment_count;
    
    IF room_count = 0 OR equipment_count = 0 THEN
        RAISE NOTICE 'ERROR: Need both rooms and equipment to create assignments';
        RETURN;
    END IF;
    
    -- Clear existing room equipment assignments
    DELETE FROM room_equipment;
    RAISE NOTICE 'Cleared existing room equipment assignments';
    
    -- Assign equipment to rooms
    FOR room_record IN 
        SELECT id, name, room_type_id 
        FROM rooms 
        WHERE is_active = true 
        ORDER BY name
    LOOP
        RAISE NOTICE 'Assigning equipment to room: %', room_record.name;
        
        -- Assign basic equipment to all rooms
        FOR equipment_record IN 
            SELECT id, name, is_portable 
            FROM equipment 
            WHERE is_active = true 
            AND name IN ('Massage Table', 'Chair', 'Towel Warmer', 'Sound System')
            ORDER BY name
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
                NOT equipment_record.is_portable, -- Built-in if not portable
                true
            ) ON CONFLICT (room_id, equipment_id) DO NOTHING;
            
            RAISE NOTICE '  - Added: %', equipment_record.name;
        END LOOP;
        
        -- Add specialized equipment based on room type
        IF room_record.room_type_id IS NOT NULL THEN
            -- Get room type name
            DECLARE
                room_type_name TEXT;
            BEGIN
                SELECT name INTO room_type_name 
                FROM room_types 
                WHERE id = room_record.room_type_id;
                
                -- Add specialized equipment for treatment rooms
                IF room_type_name ILIKE '%treatment%' OR room_type_name ILIKE '%therapy%' THEN
                    FOR equipment_record IN 
                        SELECT id, name, is_portable 
                        FROM equipment 
                        WHERE is_active = true 
                        AND name IN ('Sterilizer', 'UV Light', 'Essential Oil Diffuser')
                        ORDER BY name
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
                            NOT equipment_record.is_portable,
                            true
                        ) ON CONFLICT (room_id, equipment_id) DO NOTHING;
                        
                        RAISE NOTICE '  - Added specialized: %', equipment_record.name;
                    END LOOP;
                END IF;
                
                -- Add consultation-specific equipment
                IF room_type_name ILIKE '%consultation%' THEN
                    FOR equipment_record IN 
                        SELECT id, name, is_portable 
                        FROM equipment 
                        WHERE is_active = true 
                        AND name IN ('Computer', 'Printer', 'Scale')
                        ORDER BY name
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
                            NOT equipment_record.is_portable,
                            true
                        ) ON CONFLICT (room_id, equipment_id) DO NOTHING;
                        
                        RAISE NOTICE '  - Added consultation: %', equipment_record.name;
                    END LOOP;
                END IF;
            END;
        END IF;
    END LOOP;
    
    -- Show summary
    DECLARE
        total_assignments INTEGER;
    BEGIN
        SELECT COUNT(*) INTO total_assignments FROM room_equipment;
        RAISE NOTICE '';
        RAISE NOTICE 'Summary:';
        RAISE NOTICE '--------';
        RAISE NOTICE 'Total room equipment assignments created: %', total_assignments;
        RAISE NOTICE 'Average assignments per room: %', ROUND(total_assignments::DECIMAL / room_count, 1);
    END;
    
    -- Show sample assignments
    RAISE NOTICE '';
    RAISE NOTICE 'Sample room equipment assignments:';
    RAISE NOTICE '--------------------------------';
    
    FOR room_record IN 
        SELECT 
            r.name as room_name,
            e.name as equipment_name,
            re.quantity,
            re.is_built_in,
            re.is_active
        FROM room_equipment re
        JOIN rooms r ON re.room_id = r.id
        JOIN equipment e ON re.equipment_id = e.id
        ORDER BY r.name, e.name
        LIMIT 10
    LOOP
        RAISE NOTICE '% -> % (qty: %, built_in: %, active: %)', 
            room_record.room_name,
            room_record.equipment_name,
            room_record.quantity,
            room_record.is_built_in,
            room_record.is_active;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '✅ Room equipment sample data populated successfully!';
    
END $$;
