-- Test script to verify the room bookings setup works correctly

SELECT 'Testing room bookings setup...' as info;

-- 1. Check table exists and has data
SELECT 'Step 1: Checking table structure' as step;
SELECT COUNT(*) as total_bookings FROM room_bookings;

-- 2. Test the availability function
SELECT 'Step 2: Testing availability function' as step;
SELECT check_room_availability(
    'cc0e8400-e29b-41d4-a716-446655440001'::uuid,
    NOW() + INTERVAL '30 minutes',
    NOW() + INTERVAL '90 minutes'
) as room_available_should_be_false;

SELECT check_room_availability(
    'cc0e8400-e29b-41d4-a716-446655440999'::uuid, -- different room
    NOW() + INTERVAL '30 minutes',
    NOW() + INTERVAL '90 minutes'
) as room_available_should_be_true;

-- 3. Test the get_room_bookings function with explicit type casting
SELECT 'Step 3: Testing get_room_bookings function' as step;
SELECT * FROM get_room_bookings(
    NULL::uuid, 
    CURRENT_DATE::date, 
    (CURRENT_DATE + INTERVAL '7 days')::date
);

-- 4. Test inserting a new booking
SELECT 'Step 4: Testing booking insertion' as step;
INSERT INTO room_bookings (
    room_id,
    client_id,
    title,
    description,
    start_time,
    end_time,
    booking_type,
    status
) VALUES (
    'cc0e8400-e29b-41d4-a716-446655440999'::uuid,
    'aa0e8400-e29b-41d4-a716-446655440001'::uuid,
    'API Test Booking',
    'Testing booking creation via API',
    NOW() + INTERVAL '8 hours',
    NOW() + INTERVAL '9 hours',
    'appointment',
    'scheduled'
) RETURNING id, title, start_time;

-- 5. Show all bookings with client info
SELECT 'Step 5: Final verification - all bookings with client info' as step;
SELECT 
    rb.id,
    rb.title,
    rb.start_time,
    rb.end_time,
    rb.status,
    rb.booking_type,
    cp.full_name as client_name,
    cp.email as client_email
FROM room_bookings rb
LEFT JOIN client_profiles cp ON rb.client_id = cp.id
ORDER BY rb.start_time;

-- 6. Check foreign key constraints
SELECT 'Step 6: Checking foreign key constraints' as step;
SELECT 
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS references_table,
    ccu.column_name AS references_column
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'room_bookings';

-- 7. Test different date ranges
SELECT 'Step 7: Testing different date ranges' as step;
SELECT COUNT(*) as bookings_today FROM get_room_bookings(
    NULL::uuid, 
    CURRENT_DATE::date, 
    CURRENT_DATE::date
);

SELECT COUNT(*) as bookings_this_week FROM get_room_bookings(
    NULL::uuid, 
    CURRENT_DATE::date, 
    (CURRENT_DATE + INTERVAL '7 days')::date
);

-- 8. Test room-specific bookings
SELECT 'Step 8: Testing room-specific bookings' as step;
SELECT COUNT(*) as room_specific_bookings FROM get_room_bookings(
    'cc0e8400-e29b-41d4-a716-446655440001'::uuid, 
    CURRENT_DATE::date, 
    (CURRENT_DATE + INTERVAL '7 days')::date
);

SELECT 'Room bookings setup test completed!' as final_status;
