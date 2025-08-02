-- Check the structure of the equipment table and related tables
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('equipment', 'room_equipment', 'treatment_equipment_requirements', 'equipment_bookings')
    AND table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- Also check if the tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_name IN ('equipment', 'room_equipment', 'treatment_equipment_requirements', 'equipment_bookings');

-- Check constraints on equipment table
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'equipment' 
    AND tc.table_schema = 'public';
