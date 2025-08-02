-- Verification script for location-specific booking system
-- This checks that all required data is properly set up

SELECT '=== LOCATION BOOKING SYSTEM VERIFICATION ===' as header;

-- Check locations
SELECT 
  'LOCATIONS' as section,
  count(*) as total_count,
  count(*) FILTER (WHERE is_active = true) as active_count,
  count(*) FILTER (WHERE slug IS NOT NULL AND slug != '') as with_slug_count
FROM locations;

-- Show location details
SELECT 
  'Location Details:' as info,
  name,
  slug,
  city || ', ' || state as location,
  phone,
  CASE WHEN is_active THEN 'Active' ELSE 'Inactive' END as status
FROM locations 
ORDER BY name;

-- Check room types
SELECT 
  'ROOM TYPES' as section,
  count(*) as total_count,
  count(*) FILTER (WHERE is_active = true) as active_count
FROM room_types;

-- Show room type details
SELECT 
  'Room Type Details:' as info,
  name,
  color,
  icon,
  description,
  CASE WHEN is_active THEN 'Active' ELSE 'Inactive' END as status
FROM room_types 
ORDER BY name;

-- Check rooms per location
SELECT 
  'ROOMS BY LOCATION' as section,
  l.name as location_name,
  count(r.id) as room_count,
  count(r.id) FILTER (WHERE r.is_active = true) as active_rooms
FROM locations l
LEFT JOIN rooms r ON l.id = r.location_id
WHERE l.is_active = true
GROUP BY l.id, l.name
ORDER BY l.name;

-- Show room details
SELECT 
  'Room Details:' as info,
  l.name as location,
  r.name as room_name,
  rt.name as room_type,
  rt.color as type_color,
  r.capacity,
  CASE WHEN r.is_active THEN 'Active' ELSE 'Inactive' END as status
FROM rooms r
JOIN locations l ON r.location_id = l.id
JOIN room_types rt ON r.room_type_id = rt.id
WHERE l.is_active = true
ORDER BY l.name, r.name;

-- Check treatments
SELECT 
  'TREATMENTS' as section,
  count(*) as total_count,
  count(*) FILTER (WHERE is_active = true) as active_count,
  round(avg(base_price), 2) as avg_price,
  round(avg(duration_minutes), 0) as avg_duration_minutes
FROM treatments;

-- Show treatment details
SELECT 
  'Treatment Details:' as info,
  name,
  '$' || base_price as price,
  duration_minutes || ' min' as duration,
  CASE WHEN is_active THEN 'Active' ELSE 'Inactive' END as status
FROM treatments 
WHERE is_active = true
ORDER BY name;

-- Check equipment
SELECT 
  'EQUIPMENT' as section,
  count(*) as total_count,
  count(*) FILTER (WHERE is_active = true) as active_count,
  count(*) FILTER (WHERE requires_booking = true) as bookable_count
FROM equipment;

-- Show equipment details
SELECT 
  'Equipment Details:' as info,
  name,
  description,
  CASE WHEN is_portable THEN 'Portable' ELSE 'Fixed' END as portability,
  CASE WHEN requires_booking THEN 'Requires Booking' ELSE 'No Booking Required' END as booking_status,
  CASE WHEN is_active THEN 'Active' ELSE 'Inactive' END as status
FROM equipment 
WHERE is_active = true
ORDER BY name;

-- Check treatment room requirements
SELECT 
  'TREATMENT ROOM REQUIREMENTS' as section,
  count(*) as total_requirements,
  count(*) FILTER (WHERE is_required = true) as required_count,
  count(*) FILTER (WHERE is_preferred = true) as preferred_count
FROM treatment_room_requirements;

-- Show treatment room requirements
SELECT 
  'Treatment Room Requirements:' as info,
  t.name as treatment,
  rt.name as room_type,
  CASE WHEN trr.is_required THEN 'Required' ELSE 'Optional' END as requirement_level,
  CASE WHEN trr.is_preferred THEN 'Preferred' ELSE 'Not Preferred' END as preference,
  trr.priority
FROM treatment_room_requirements trr
JOIN treatments t ON trr.treatment_id = t.id
JOIN room_types rt ON trr.room_type_id = rt.id
WHERE t.is_active = true AND rt.is_active = true
ORDER BY t.name, trr.priority;

-- Check treatment equipment requirements
SELECT 
  'TREATMENT EQUIPMENT REQUIREMENTS' as section,
  count(*) as total_requirements,
  count(*) FILTER (WHERE is_required = true) as required_count,
  sum(quantity_required) as total_quantity_needed
FROM treatment_equipment_requirements;

-- Show treatment equipment requirements
SELECT 
  'Treatment Equipment Requirements:' as info,
  t.name as treatment,
  e.name as equipment,
  CASE WHEN ter.is_required THEN 'Required' ELSE 'Optional' END as requirement_level,
  ter.quantity_required as quantity
FROM treatment_equipment_requirements ter
JOIN treatments t ON ter.treatment_id = t.id
JOIN equipment e ON ter.equipment_id = e.id
WHERE t.is_active = true AND e.is_active = true
ORDER BY t.name, e.name;

-- Check equipment inventory by location
SELECT 
  'EQUIPMENT INVENTORY BY LOCATION' as section,
  l.name as location,
  count(ei.equipment_id) as equipment_types,
  sum(ei.quantity_total) as total_equipment_pieces,
  sum(ei.quantity_available) as available_equipment_pieces
FROM locations l
LEFT JOIN equipment_inventory ei ON l.id = ei.location_id
WHERE l.is_active = true
GROUP BY l.id, l.name
ORDER BY l.name;

-- Show detailed equipment inventory
SELECT 
  'Equipment Inventory Details:' as info,
  l.name as location,
  e.name as equipment,
  ei.quantity_available || '/' || ei.quantity_total as availability,
  CASE 
    WHEN ei.quantity_available = 0 THEN 'Out of Stock'
    WHEN ei.quantity_available < ei.quantity_total THEN 'Partially Available'
    ELSE 'Fully Available'
  END as status
FROM equipment_inventory ei
JOIN locations l ON ei.location_id = l.id
JOIN equipment e ON ei.equipment_id = e.id
WHERE l.is_active = true AND e.is_active = true
ORDER BY l.name, e.name;

-- Check for potential booking conflicts
SELECT 
  'POTENTIAL BOOKING READINESS' as section,
  l.name as location,
  count(DISTINCT r.id) as total_rooms,
  count(DISTINCT CASE WHEN r.is_active THEN r.id END) as active_rooms,
  count(DISTINCT rt.id) as room_types_available,
  count(DISTINCT ei.equipment_id) as equipment_types_available
FROM locations l
LEFT JOIN rooms r ON l.id = r.location_id
LEFT JOIN room_types rt ON r.room_type_id = rt.id AND rt.is_active = true
LEFT JOIN equipment_inventory ei ON l.id = ei.location_id AND ei.quantity_available > 0
WHERE l.is_active = true
GROUP BY l.id, l.name
ORDER BY l.name;

-- Final summary
SELECT 
  '=== SYSTEM READINESS SUMMARY ===' as summary,
  CASE 
    WHEN (SELECT count(*) FROM locations WHERE is_active = true AND slug IS NOT NULL) >= 3
         AND (SELECT count(*) FROM treatments WHERE is_active = true) >= 5
         AND (SELECT count(*) FROM rooms WHERE is_active = true) >= 5
         AND (SELECT count(*) FROM equipment WHERE is_active = true) >= 4
         AND (SELECT count(*) FROM treatment_room_requirements) >= 10
         AND (SELECT count(*) FROM treatment_equipment_requirements) >= 10
         AND (SELECT count(*) FROM equipment_inventory WHERE quantity_available > 0) >= 10
    THEN '✅ SYSTEM READY FOR TESTING'
    ELSE '❌ SYSTEM NOT READY - Missing required data'
  END as status;

-- Show booking URLs for testing
SELECT 
  '=== TESTING URLS ===' as testing_info,
  'Location: ' || name as location_info,
  'URL: http://localhost:3000/locations/' || slug || '/book' as booking_url
FROM locations 
WHERE is_active = true AND slug IS NOT NULL
ORDER BY name;
