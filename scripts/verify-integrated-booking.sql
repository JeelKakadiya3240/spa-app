-- Verify the latest integrated booking
-- Run this after making a test booking

-- Check the latest appointment
SELECT 
    a.id,
    a.appointment_date,
    a.start_time,
    a.end_time,
    a.status,
    a.total_amount,
    cp.first_name || ' ' || cp.last_name as client_name,
    cp.email as client_email,
    t.name as treatment_name,
    l.name as location_name,
    a.created_at
FROM appointments a
JOIN client_profiles cp ON a.client_id = cp.id
JOIN treatments t ON a.treatment_id = t.id
JOIN locations l ON a.location_id = l.id
ORDER BY a.created_at DESC
LIMIT 1;

-- Check the corresponding room booking
SELECT 
    rb.id,
    rb.title,
    rb.booking_type,
    rb.status,
    rb.start_time,
    rb.end_time,
    r.name as room_name,
    r.room_number,
    rt.name as room_type_name,
    rb.created_at
FROM room_bookings rb
JOIN rooms r ON rb.room_id = r.id
JOIN room_types rt ON r.room_type_id = rt.id
WHERE rb.booking_type = 'appointment'
ORDER BY rb.created_at DESC
LIMIT 1;

-- Check equipment bookings (if any)
SELECT 
    eb.id,
    eb.quantity_reserved,
    eb.status,
    eb.start_time,
    eb.end_time,
    e.name as equipment_name,
    e.is_portable,
    rb.title as booking_title
FROM equipment_bookings eb
JOIN equipment e ON eb.equipment_id = e.id
JOIN room_bookings rb ON eb.room_booking_id = rb.id
ORDER BY eb.created_at DESC
LIMIT 5;

-- Check for any booking conflicts
SELECT 
    bc.id,
    bc.conflict_type,
    bc.severity,
    bc.title,
    bc.description,
    bc.status,
    bc.created_at
FROM booking_conflicts bc
WHERE bc.status = 'unresolved'
ORDER BY bc.created_at DESC
LIMIT 5;

-- Verify the integration worked correctly
SELECT 
    'Integration Check' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM appointments a
            JOIN room_bookings rb ON rb.appointment_id = a.id
            WHERE a.created_at > NOW() - INTERVAL '1 hour'
        ) THEN 'SUCCESS: Appointment linked to room booking'
        ELSE 'ISSUE: No linked room booking found'
    END as result;
