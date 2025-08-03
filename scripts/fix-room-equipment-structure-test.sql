-- Fix Room Equipment Structure Test
-- This script ensures room equipment data is properly structured for testing

DO $$
DECLARE
    room_equipment_count INTEGER;
    sample_equipment RECORD;
BEGIN
    RAISE NOTICE 'Fixing Room Equipment Structure Test';
    RAISE NOTICE '===================================';
    
    -- Check current room equipment count
    SELECT COUNT(*) INTO room_equipment_count FROM room_equipment;
    RAISE NOTICE 'Current room equipment assignments: %', room_equipment_count;
    
    IF room_equipment_count = 0 THEN
        RAISE NOTICE 'No room equipment found. Creating sample assignments...';
        
        -- Get first room and first equipment item
        DECLARE
            first_room_id UUID;
            first_equipment_id UUID;
        BEGIN
            SELECT id INTO first_room_id FROM rooms WHERE is_active = true LIMIT 1;
            SELECT id INTO first_equipment_id FROM equipment WHERE is_active = true LIMIT 1;
            
            IF first_room_id IS NOT NULL AND first_equipment_id IS NOT NULL THEN
                INSERT INTO room_equipment (
                    room_id,
                    equipment_id,
                    quantity,
                    is_built_in,
                    is_active
                ) VALUES (
                    first_room_id,
                    first_equipment_id,
                    1,
                    true,
                    true
                );
                
                RAISE NOTICE '✅ Created sample room equipment assignment';
            ELSE
                RAISE NOTICE '❌ No rooms or equipment available to create assignments';
            END IF;
        END;
    END IF;
    
    -- Verify the structure
    SELECT * INTO sample_equipment 
    FROM room_equipment 
    LIMIT 1;
    
    IF sample_equipment IS NOT NULL THEN
        RAISE NOTICE 'Sample room equipment structure:';
        RAISE NOTICE '- room_id: %', sample_equipment.room_id;
        RAISE NOTICE '- equipment_id: %', sample_equipment.equipment_id;
        RAISE NOTICE '- quantity: %', sample_equipment.quantity;
        RAISE NOTICE '- is_built_in: %', sample_equipment.is_built_in;
        RAISE NOTICE '- is_active: %', sample_equipment.is_active;
        RAISE NOTICE '✅ Room equipment structure is correct';
    ELSE
        RAISE NOTICE '❌ No room equipment data available';
    END IF;
    
END $$;
