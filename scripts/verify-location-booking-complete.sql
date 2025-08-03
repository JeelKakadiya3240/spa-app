-- Comprehensive verification script for the location booking system
-- This script checks all the data relationships and provides detailed information

-- Check locations
SELECT 'LOCATIONS' as section, '=' as separator, '=' as separator2;
SELECT 
  id,
  name,
  slug,
  city,
  state,
  is_active,
  created_at::date as created_date
FROM locations 
WHERE is_active = true
ORDER BY name;

-- Check treatment categories
SELECT 'TREATMENT CATEGORIES' as section, '=' as separator, '=' as separator2;
SELECT 
  id,
  name,
  color,
  description,
  is_active,
  created_at::date as created_date
FROM treatment_categories 
WHERE is_active = true
ORDER BY name;

-- Check treatments
SELECT 'TREATMENTS' as section, '=' as separator, '=' as separator2;
SELECT 
  t.id,
  t.name,
  t.base_price,
  t.duration,
  tc.name as category,
  t.consent_required,
  t.is_active,
  t.created_at::date as created_date
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.is_active = true
ORDER BY t.name;

-- Check room types
SELECT 'ROOM TYPES' as section, '=' as separator, '=' as separator2;
SELECT 
  id,
  name,
  description,
  color,
  icon,
  is_active,
  created_at::date as created_date
FROM room_types 
WHERE is_active = true
ORDER BY name;

-- Check equipment
SELECT 'EQUIPMENT' as section, '=' as separator, '=' as separator2;
SELECT 
  id,
  name,
  description,
  is_portable,
  is_active,
  created_at::date as created_date
FROM equipment 
WHERE is_active = true
ORDER BY name;

-- Check rooms with their locations and types
SELECT 'ROOMS' as section, '=' as separator, '=' as separator2;
SELECT 
  r.id,
  r.name as room_name,
  l.name as location_name,
  rt.name as room_type,
  r.capacity,
  r.is_active,
  r.created_at::date as created_date
FROM rooms r
JOIN locations l ON r.location_id = l.id
JOIN room_types rt ON r.room_type_id = rt.id
WHERE r.is_active = true
ORDER BY l.name, r.name;

-- Check room equipment assignments
SELECT 'ROOM EQUIPMENT' as section, '=' as separator, '=' as separator2;
SELECT 
  l.name as location,
  r.name as room,
  e.name as equipment,
  re.quantity,
  re.is_built_in,
  re.created_at::date as assigned_date
FROM room_equipment re
JOIN rooms r ON re.room_id = r.id
JOIN locations l ON r.location_id = l.id
JOIN equipment e ON re.equipment_id = e.id
WHERE r.is_active = true
ORDER BY l.name, r.name, e.name;

-- Check treatment equipment requirements
SELECT 'TREATMENT EQUIPMENT REQUIREMENTS' as section, '=' as separator, '=' as separator2;
SELECT 
  t.name as treatment,
  e.name as required_equipment,
  ter.created_at::date as requirement_date
FROM treatment_equipment_requirements ter
JOIN treatments t ON ter.treatment_id = t.id
JOIN equipment e ON ter.equipment_id = e.id
WHERE t.is_active = true
ORDER BY t.name, e.name;

-- Check location treatments (availability)
SELECT 'LOCATION TREATMENTS' as section, '=' as separator, '=' as separator2;
SELECT 
  l.name as location,
  t.name as treatment,
  lt.price,
  lt.duration_minutes,
  lt.is_active,
  lt.created_at::date as available_since
FROM location_treatments lt
JOIN locations l ON lt.location_id = l.id
JOIN treatments t ON lt.treatment_id = t.id
WHERE lt.is_active = true
ORDER BY l.name, t.name;

-- Check clients
SELECT 'CLIENTS' as section, '=' as separator, '=' as separator2;
SELECT 
  id,
  full_name,
  email,
  phone,
  membership_number,
  total_visits,
  is_active,
  created_at::date as member_since
FROM client_profiles 
WHERE is_active = true
ORDER BY full_name;

-- Summary counts
SELECT 'SUMMARY COUNTS' as section, '=' as separator, '=' as separator2;
SELECT 
  'Locations' as item,
  count(*) as total,
  count(*) filter (where is_active = true) as active
FROM locations
UNION ALL
SELECT 
  'Treatments' as item,
  count(*) as total,
  count(*) filter (where is_active = true) as active
FROM treatments
UNION ALL
SELECT 
  'Rooms' as item,
  count(*) as total,
  count(*) filter (where is_active = true) as active
FROM rooms
UNION ALL
SELECT 
  'Equipment' as item,
  count(*) as total,
  count(*) filter (where is_active = true) as active
FROM equipment
UNION ALL
SELECT 
  'Clients' as item,
  count(*) as total,
  count(*) filter (where is_active = true) as active
FROM client_profiles
UNION ALL
SELECT 
  'Room Types' as item,
  count(*) as total,
  count(*) filter (where is_active = true) as active
FROM room_types
UNION ALL
SELECT 
  'Treatment Categories' as item,
  count(*) as total,
  count(*) filter (where is_active = true) as active
FROM treatment_categories;

-- Relationship integrity checks
SELECT 'INTEGRITY CHECKS' as section, '=' as separator, '=' as separator2;

-- Check for treatments without location availability
SELECT 
  'Treatments without location availability' as check_type,
  count(*) as count
FROM treatments t
WHERE t.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM location_treatments lt 
    WHERE lt.treatment_id = t.id AND lt.is_active = true
  );

-- Check for rooms without equipment
SELECT 
  'Rooms without equipment' as check_type,
  count(*) as count
FROM rooms r
WHERE r.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM room_equipment re 
    WHERE re.room_id = r.id
  );

-- Check for treatments that can't be performed (no rooms with required equipment)
WITH treatment_room_compatibility AS (
  SELECT DISTINCT
    t.id as treatment_id,
    t.name as treatment_name,
    r.id as room_id,
    r.name as room_name,
    l.name as location_name
  FROM treatments t
  CROSS JOIN rooms r
  JOIN locations l ON r.location_id = l.id
  WHERE t.is_active = true 
    AND r.is_active = true
    AND l.is_active = true
    AND (
      -- Treatment has no equipment requirements
      NOT EXISTS (
        SELECT 1 FROM treatment_equipment_requirements ter 
        WHERE ter.treatment_id = t.id
      )
      OR
      -- Room has all required equipment
      NOT EXISTS (
        SELECT ter.equipment_id
        FROM treatment_equipment_requirements ter
        WHERE ter.treatment_id = t.id
        EXCEPT
        SELECT re.equipment_id
        FROM room_equipment re
        WHERE re.room_id = r.id
      )
    )
)
SELECT 
  'Treatments that can be performed' as check_type,
  count(DISTINCT treatment_id) as count
FROM treatment_room_compatibility;

SELECT 'VERIFICATION COMPLETE' as status, now()::timestamp as completed_at;
