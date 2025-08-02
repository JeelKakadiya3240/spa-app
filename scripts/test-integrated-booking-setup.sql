-- Test setup for integrated booking system
-- This ensures all required data exists for testing

-- Check if we have locations
SELECT 'Locations:' as check_type, count(*) as count FROM locations WHERE is_active = true;

-- Check if we have room types
SELECT 'Room Types:' as check_type, count(*) as count FROM room_types WHERE is_active = true;

-- Check if we have rooms
SELECT 'Rooms:' as check_type, count(*) as count FROM rooms WHERE is_active = true;

-- Check if we have equipment
SELECT 'Equipment:' as check_type, count(*) as count FROM equipment WHERE is_active = true;

-- Check if we have treatments
SELECT 'Treatments:' as check_type, count(*) as count FROM treatments WHERE is_active = true;

-- Check treatment room requirements
SELECT 'Treatment Room Requirements:' as check_type, count(*) as count FROM treatment_room_requirements;

-- Check treatment equipment requirements
SELECT 'Treatment Equipment Requirements:' as check_type, count(*) as count FROM treatment_equipment_requirements;

-- If any counts are 0, run the setup data
DO $$
BEGIN
    -- Insert sample treatment room requirements if none exist
    IF NOT EXISTS (SELECT 1 FROM treatment_room_requirements LIMIT 1) THEN
        -- Link Swedish Massage to Massage Room
        INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required, is_preferred, priority)
        SELECT 
            t.id,
            rt.id,
            true,
            true,
            1
        FROM treatments t, room_types rt
        WHERE t.name = 'Swedish Massage' 
        AND rt.name = 'Massage Room'
        AND NOT EXISTS (
            SELECT 1 FROM treatment_room_requirements trr 
            WHERE trr.treatment_id = t.id AND trr.room_type_id = rt.id
        );

        -- Link Deep Tissue Massage to Massage Room
        INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required, is_preferred, priority)
        SELECT 
            t.id,
            rt.id,
            true,
            true,
            1
        FROM treatments t, room_types rt
        WHERE t.name = 'Deep Tissue Massage' 
        AND rt.name = 'Massage Room'
        AND NOT EXISTS (
            SELECT 1 FROM treatment_room_requirements trr 
            WHERE trr.treatment_id = t.id AND trr.room_type_id = rt.id
        );

        -- Link Facials to Facial Room
        INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required, is_preferred, priority)
        SELECT 
            t.id,
            rt.id,
            true,
            true,
            1
        FROM treatments t, room_types rt
        WHERE t.name IN ('Hydrating Facial', 'Anti-Aging Facial')
        AND rt.name = 'Facial Room'
        AND NOT EXISTS (
            SELECT 1 FROM treatment_room_requirements trr 
            WHERE trr.treatment_id = t.id AND trr.room_type_id = rt.id
        );

        RAISE NOTICE 'Added treatment room requirements';
    END IF;

    -- Insert sample treatment equipment requirements if none exist
    IF NOT EXISTS (SELECT 1 FROM treatment_equipment_requirements LIMIT 1) THEN
        -- Link massage treatments to massage table
        INSERT INTO treatment_equipment_requirements (treatment_id, equipment_id, is_required, quantity_required)
        SELECT 
            t.id,
            e.id,
            true,
            1
        FROM treatments t, equipment e
        WHERE t.name IN ('Swedish Massage', 'Deep Tissue Massage')
        AND e.name = 'Massage Table'
        AND NOT EXISTS (
            SELECT 1 FROM treatment_equipment_requirements ter 
            WHERE ter.treatment_id = t.id AND ter.equipment_id = e.id
        );

        -- Link facial treatments to facial steamer
        INSERT INTO treatment_equipment_requirements (treatment_id, equipment_id, is_required, quantity_required)
        SELECT 
            t.id,
            e.id,
            true,
            1
        FROM treatments t, equipment e
        WHERE t.name IN ('Hydrating Facial', 'Anti-Aging Facial')
        AND e.name = 'Facial Steamer'
        AND NOT EXISTS (
            SELECT 1 FROM treatment_equipment_requirements ter 
            WHERE ter.treatment_id = t.id AND ter.equipment_id = e.id
        );

        RAISE NOTICE 'Added treatment equipment requirements';
    END IF;

    -- Ensure we have some rooms for each location
    IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = '550e8400-e29b-41d4-a716-446655440001' LIMIT 1) THEN
        INSERT INTO rooms (id, location_id, room_type_id, name, room_number, capacity) VALUES
        ('770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', 'Serenity Suite', '101', 1),
        ('770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440002', 'Glow Room', '102', 1);
        
        RAISE NOTICE 'Added sample rooms';
    END IF;

END $$;

-- Final verification
SELECT 
    'Setup Complete!' as status,
    (SELECT count(*) FROM locations WHERE is_active = true) as locations,
    (SELECT count(*) FROM treatments WHERE is_active = true) as treatments,
    (SELECT count(*) FROM rooms WHERE is_active = true) as rooms,
    (SELECT count(*) FROM treatment_room_requirements) as room_requirements,
    (SELECT count(*) FROM treatment_equipment_requirements) as equipment_requirements;
