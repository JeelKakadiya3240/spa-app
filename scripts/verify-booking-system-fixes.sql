-- Verify Booking System Database Fixes
-- Run this script to confirm all fixes are working properly

-- 1. Check room_bookings table structure
SELECT 
    'room_bookings table structure' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'room_bookings'
ORDER BY ordinal_position;

-- 2. Check appointments table structure
SELECT 
    'appointments table structure' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'appointments'
ORDER BY ordinal_position;

-- 3. Check foreign key constraints
SELECT 
    'foreign key constraints' as check_type,
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name IN ('appointments', 'room_bookings')
ORDER BY tc.table_name, tc.constraint_name;

-- 4. Check indexes
SELECT 
    'indexes' as check_type,
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('appointments', 'room_bookings', 'client_profiles')
ORDER BY tablename, indexname;

-- 5. Test data integrity
SELECT 
    'data integrity check' as check_type,
    'appointments' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN client_id IS NOT NULL THEN 1 END) as records_with_client_id,
    COUNT(CASE WHEN appointment_date IS NOT NULL THEN 1 END) as records_with_date,
    COUNT(CASE WHEN appointment_time IS NOT NULL THEN 1 END) as records_with_time
FROM appointments

UNION ALL

SELECT 
    'data integrity check' as check_type,
    'room_bookings' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN room_id IS NOT NULL THEN 1 END) as records_with_room_id,
    COUNT(CASE WHEN booking_date IS NOT NULL THEN 1 END) as records_with_booking_date,
    COUNT(CASE WHEN start_time IS NOT NULL THEN 1 END) as records_with_start_time
FROM room_bookings;

-- 6. Test sample queries that were failing
SELECT 
    'sample query test' as check_type,
    'room availability query' as query_type,
    COUNT(*) as result_count
FROM room_bookings 
WHERE booking_date = CURRENT_DATE;

SELECT 
    'sample query test' as check_type,
    'appointments with client profiles' as query_type,
    COUNT(*) as result_count
FROM appointments a
JOIN client_profiles c ON a.client_id = c.id;

-- Success message
SELECT '✅ Database verification completed!' as status;
