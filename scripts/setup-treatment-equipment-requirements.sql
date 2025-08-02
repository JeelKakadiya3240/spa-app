-- Phase 2: Setup treatment equipment requirements
-- This script maps treatments to their required equipment

-- First, let's create a helper function to link treatments to equipment
CREATE OR REPLACE FUNCTION link_treatment_to_equipment(
    p_treatment_name VARCHAR,
    p_equipment_names VARCHAR[],
    p_primary_equipment VARCHAR DEFAULT NULL
) RETURNS void AS $$
DECLARE
    treatment_record RECORD;
    equipment_record RECORD;
    equipment_name VARCHAR;
    is_primary BOOLEAN;
BEGIN
    -- Get the treatment ID
    SELECT id INTO treatment_record FROM treatments WHERE name = p_treatment_name AND is_active = true;
    
    IF treatment_record.id IS NULL THEN
        RAISE NOTICE 'Treatment % not found', p_treatment_name;
        RETURN;
    END IF;
    
    -- Loop through each equipment name
    FOREACH equipment_name IN ARRAY p_equipment_names
    LOOP
        -- Get the equipment ID
        SELECT id INTO equipment_record FROM equipment WHERE name = equipment_name AND is_active = true;
        
        IF equipment_record.id IS NOT NULL THEN
            -- Check if this is the primary equipment
            is_primary := (equipment_name = p_primary_equipment);
            
            -- Insert the treatment-equipment requirement if it doesn't exist
            INSERT INTO treatment_equipment_requirements (treatment_id, equipment_id, is_required, is_primary)
            VALUES (treatment_record.id, equipment_record.id, true, is_primary)
            ON CONFLICT (treatment_id, equipment_id) DO UPDATE SET
                is_primary = EXCLUDED.is_primary;
            
            RAISE NOTICE 'Linked % to % (primary: %)', p_treatment_name, equipment_name, is_primary;
        ELSE
            RAISE NOTICE 'Equipment % not found for treatment %', equipment_name, p_treatment_name;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Link facial treatments to facial room equipment
SELECT link_treatment_to_equipment(
    'Classic Facial',
    ARRAY['Basic Facial Equipment'],
    'Basic Facial Equipment'
);

SELECT link_treatment_to_equipment(
    'Red Light Facial',
    ARRAY['Basic Facial Equipment', 'Red Light Therapy Equipment'],
    'Red Light Therapy Equipment'
);

SELECT link_treatment_to_equipment(
    'Microneedling Facial',
    ARRAY['Basic Facial Equipment', 'Microneedling Equipment'],
    'Microneedling Equipment'
);

SELECT link_treatment_to_equipment(
    'Chemical Peel',
    ARRAY['Basic Facial Equipment', 'Chemical Peel Equipment'],
    'Chemical Peel Equipment'
);

-- Link wellness treatments to wellness room equipment
SELECT link_treatment_to_equipment(
    'Sauna Session',
    ARRAY['Sauna Equipment'],
    'Sauna Equipment'
);

SELECT link_treatment_to_equipment(
    'Red Light Bed Session',
    ARRAY['Red Light Bed'],
    'Red Light Bed'
);

-- Link laser treatments to laser room equipment
-- Note: We'll need to check what laser treatments exist in your system
-- For now, let's create some common ones if they don't exist

-- First, let's see what treatments we have that might be laser treatments
DO $$
DECLARE
    treatment_record RECORD;
BEGIN
    -- Link any treatments with 'laser' in the name to laser equipment
    FOR treatment_record IN 
        SELECT id, name FROM treatments 
        WHERE LOWER(name) LIKE '%laser%' AND is_active = true
    LOOP
        INSERT INTO treatment_equipment_requirements (treatment_id, equipment_id, is_required, is_primary)
        SELECT 
            treatment_record.id,
            e.id,
            true,
            true
        FROM equipment e
        WHERE e.name = 'Laser Machine' AND e.is_active = true
        ON CONFLICT (treatment_id, equipment_id) DO NOTHING;
        
        RAISE NOTICE 'Linked laser treatment % to Laser Machine', treatment_record.name;
    END LOOP;
END $$;

-- Drop the helper function
DROP FUNCTION IF EXISTS link_treatment_to_equipment(VARCHAR, VARCHAR[], VARCHAR);

-- Verify the treatment-equipment mappings
SELECT 
    t.name as treatment_name,
    e.name as equipment_name,
    ter.is_required,
    ter.is_primary,
    CASE 
        WHEN e.name LIKE '%Facial%' OR e.name LIKE '%Red Light Therapy%' OR e.name LIKE '%Microneedling%' OR e.name LIKE '%Chemical Peel%' THEN 'Facial Room'
        WHEN e.name LIKE '%Sauna%' OR e.name LIKE '%Red Light Bed%' THEN 'Wellness Room'
        WHEN e.name LIKE '%Laser%' THEN 'Laser Room'
        ELSE 'Unknown'
    END as suggested_room_type
FROM treatment_equipment_requirements ter
JOIN treatments t ON ter.treatment_id = t.id
JOIN equipment e ON ter.equipment_id = e.id
WHERE ter.is_required = true
ORDER BY t.name, ter.is_primary DESC, e.name;
