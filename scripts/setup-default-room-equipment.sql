-- Phase 2: Setup default room equipment
-- This script assigns default equipment to room types and creates sample rooms

-- First, let's ensure we have the basic equipment types
INSERT INTO equipment (id, name, description, category, is_portable, is_active) VALUES
-- Facial Room Equipment
('550e8400-e29b-41d4-a716-446655440001', 'Basic Facial Equipment', 'Standard facial bed, steamer, magnifying lamp, and basic skincare tools', 'facial', false, true),
('550e8400-e29b-41d4-a716-446655440002', 'Red Light Therapy Equipment', 'Professional red light therapy panel for anti-aging treatments', 'facial', false, true),
('550e8400-e29b-41d4-a716-446655440003', 'Microneedling Equipment', 'Professional microneedling device with sterile needle cartridges', 'facial', true, true),
('550e8400-e29b-41d4-a716-446655440004', 'Chemical Peel Equipment', 'Chemical peel solutions, neutralizers, and application tools', 'facial', true, true),

-- Wellness Room Equipment
('550e8400-e29b-41d4-a716-446655440005', 'Sauna Equipment', 'Infrared sauna with temperature and humidity controls', 'wellness', false, true),
('550e8400-e29b-41d4-a716-446655440006', 'Red Light Bed', 'Full-body red light therapy bed for wellness treatments', 'wellness', false, true),

-- Laser Room Equipment
('550e8400-e29b-41d4-a716-446655440007', 'Laser Machine', 'Professional laser device for various laser treatments', 'laser', false, true),

-- Shared/Portable Equipment
('550e8400-e29b-41d4-a716-446655440008', 'Towel Warmer', 'Electric towel warmer for client comfort', 'comfort', true, true),
('550e8400-e29b-41d4-a716-446655440009', 'Essential Oil Diffuser', 'Aromatherapy diffuser for relaxation', 'comfort', true, true),
('550e8400-e29b-41d4-a716-446655440010', 'Sound System', 'Bluetooth speaker system for ambient music', 'comfort', true, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    is_portable = EXCLUDED.is_portable,
    is_active = EXCLUDED.is_active;

-- Create sample rooms for each location if they don't exist
DO $$
DECLARE
    location_record RECORD;
    room_type_record RECORD;
    facial_room_type_id UUID;
    wellness_room_type_id UUID;
    laser_room_type_id UUID;
    new_room_id UUID;
BEGIN
    -- Get room type IDs
    SELECT id INTO facial_room_type_id FROM room_types WHERE name = 'Facial Room' LIMIT 1;
    SELECT id INTO wellness_room_type_id FROM room_types WHERE name = 'Wellness Room' LIMIT 1;
    SELECT id INTO laser_room_type_id FROM room_types WHERE name = 'Laser Room' LIMIT 1;
    
    -- Loop through each active location
    FOR location_record IN 
        SELECT id, name, slug FROM locations WHERE is_active = true
    LOOP
        RAISE NOTICE 'Setting up rooms for location: %', location_record.name;
        
        -- Create Facial Room 1
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            gen_random_uuid(),
            'Facial Room 1',
            'Primary facial treatment room with full equipment setup',
            location_record.id,
            facial_room_type_id,
            1,
            true
        )
        ON CONFLICT (location_id, name) DO NOTHING
        RETURNING id INTO new_room_id;
        
        -- If room was created, assign equipment
        IF new_room_id IS NOT NULL THEN
            -- Assign built-in facial equipment
            INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
            (new_room_id, '550e8400-e29b-41d4-a716-446655440001', true, 1), -- Basic Facial Equipment
            (new_room_id, '550e8400-e29b-41d4-a716-446655440002', true, 1), -- Red Light Therapy Equipment
            (new_room_id, '550e8400-e29b-41d4-a716-446655440008', false, 1), -- Towel Warmer
            (new_room_id, '550e8400-e29b-41d4-a716-446655440009', false, 1), -- Essential Oil Diffuser
            (new_room_id, '550e8400-e29b-41d4-a716-446655440010', false, 1); -- Sound System
            
            RAISE NOTICE 'Created and equipped Facial Room 1 for %', location_record.name;
        END IF;
        
        -- Create Facial Room 2
        new_room_id := NULL;
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            gen_random_uuid(),
            'Facial Room 2',
            'Secondary facial treatment room for basic treatments',
            location_record.id,
            facial_room_type_id,
            1,
            true
        )
        ON CONFLICT (location_id, name) DO NOTHING
        RETURNING id INTO new_room_id;
        
        IF new_room_id IS NOT NULL THEN
            -- Assign basic facial equipment only
            INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
            (new_room_id, '550e8400-e29b-41d4-a716-446655440001', true, 1), -- Basic Facial Equipment
            (new_room_id, '550e8400-e29b-41d4-a716-446655440008', false, 1), -- Towel Warmer
            (new_room_id, '550e8400-e29b-41d4-a716-446655440010', false, 1); -- Sound System
            
            RAISE NOTICE 'Created and equipped Facial Room 2 for %', location_record.name;
        END IF;
        
        -- Create Wellness Room
        new_room_id := NULL;
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            gen_random_uuid(),
            'Wellness Suite',
            'Relaxation room with sauna and red light therapy bed',
            location_record.id,
            wellness_room_type_id,
            1,
            true
        )
        ON CONFLICT (location_id, name) DO NOTHING
        RETURNING id INTO new_room_id;
        
        IF new_room_id IS NOT NULL THEN
            -- Assign wellness equipment
            INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
            (new_room_id, '550e8400-e29b-41d4-a716-446655440005', true, 1), -- Sauna Equipment
            (new_room_id, '550e8400-e29b-41d4-a716-446655440006', true, 1), -- Red Light Bed
            (new_room_id, '550e8400-e29b-41d4-a716-446655440009', false, 1), -- Essential Oil Diffuser
            (new_room_id, '550e8400-e29b-41d4-a716-446655440010', false, 1); -- Sound System
            
            RAISE NOTICE 'Created and equipped Wellness Suite for %', location_record.name;
        END IF;
        
        -- Create Laser Room
        new_room_id := NULL;
        INSERT INTO rooms (id, name, description, location_id, room_type_id, capacity, is_active)
        VALUES (
            gen_random_uuid(),
            'Laser Treatment Room',
            'Specialized room for laser treatments with safety equipment',
            location_record.id,
            laser_room_type_id,
            1,
            true
        )
        ON CONFLICT (location_id, name) DO NOTHING
        RETURNING id INTO new_room_id;
        
        IF new_room_id IS NOT NULL THEN
            -- Assign laser equipment
            INSERT INTO room_equipment (room_id, equipment_id, is_built_in, quantity) VALUES
            (new_room_id, '550e8400-e29b-41d4-a716-446655440007', true, 1), -- Laser Machine
            (new_room_id, '550e8400-e29b-41d4-a716-446655440008', false, 1), -- Towel Warmer
            (new_room_id, '550e8400-e29b-41d4-a716-446655440010', false, 1); -- Sound System
            
            RAISE NOTICE 'Created and equipped Laser Treatment Room for %', location_record.name;
        END IF;
        
    END LOOP;
END $$;

-- Verify the room setup
SELECT 
    l.name as location_name,
    r.name as room_name,
    rt.name as room_type,
    r.capacity,
    COUNT(re.equipment_id) as equipment_count
FROM rooms r
JOIN locations l ON r.location_id = l.id
JOIN room_types rt ON r.room_type_id = rt.id
LEFT JOIN room_equipment re ON r.id = re.room_id
WHERE r.is_active = true
GROUP BY l.name, r.name, rt.name, r.capacity
ORDER BY l.name, rt.name, r.name;

-- Show equipment assignments
SELECT 
    l.name as location_name,
    r.name as room_name,
    e.name as equipment_name,
    re.is_built_in,
    re.quantity
FROM room_equipment re
JOIN rooms r ON re.room_id = r.id
JOIN locations l ON r.location_id = l.id
JOIN equipment e ON re.equipment_id = e.id
WHERE r.is_active = true
ORDER BY l.name, r.name, re.is_built_in DESC, e.name;
