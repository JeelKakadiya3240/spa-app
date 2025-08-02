-- Setup script for location-specific booking testing
-- This ensures we have all required data for testing

-- First, let's check what we have
SELECT 'Current Data Check:' as info;
SELECT 'Locations' as table_name, count(*) as count FROM locations WHERE is_active = true
UNION ALL
SELECT 'Treatments', count(*) FROM treatments WHERE is_active = true
UNION ALL
SELECT 'Room Types', count(*) FROM room_types WHERE is_active = true
UNION ALL
SELECT 'Rooms', count(*) FROM rooms WHERE is_active = true
UNION ALL
SELECT 'Equipment', count(*) FROM equipment WHERE is_active = true
UNION ALL
SELECT 'Treatment Room Requirements', count(*) FROM treatment_room_requirements
UNION ALL
SELECT 'Treatment Equipment Requirements', count(*) FROM treatment_equipment_requirements;

-- Add slugs to locations if they don't exist
UPDATE locations 
SET slug = CASE 
  WHEN name = 'Downtown Spa' THEN 'downtown-spa'
  WHEN name = 'Uptown Wellness' THEN 'uptown-wellness'
  WHEN name = 'Westside Clinic' THEN 'westside-clinic'
  ELSE lower(replace(replace(name, ' ', '-'), '''', ''))
END
WHERE slug IS NULL OR slug = '';

-- Ensure we have some basic locations (handle existing data)
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, is_active)
VALUES 
  ('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa', 'downtown-spa', '123 Main Street', 'Downtown', 'CA', '90210', '(555) 123-4567', true),
  ('550e8400-e29b-41d4-a716-446655440002', 'Uptown Wellness', 'uptown-wellness', '456 Oak Avenue', 'Uptown', 'CA', '90211', '(555) 234-5678', true),
  ('550e8400-e29b-41d4-a716-446655440003', 'Westside Clinic', 'westside-clinic', '789 Pine Boulevard', 'Westside', 'CA', '90212', '(555) 345-6789', true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  address = EXCLUDED.address,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  zip_code = EXCLUDED.zip_code,
  phone = EXCLUDED.phone,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- Ensure we have room types (handle existing data by name)
INSERT INTO room_types (id, name, color, icon, description, is_active)
VALUES 
  ('660e8400-e29b-41d4-a716-446655440001', 'Massage Room', '#10B981', 'bed', 'Private room for massage treatments', true),
  ('660e8400-e29b-41d4-a716-446655440002', 'Facial Room', '#3B82F6', 'sparkles', 'Specialized room for facial treatments', true),
  ('660e8400-e29b-41d4-a716-446655440003', 'Multi-Purpose Room', '#8B5CF6', 'home', 'Flexible room for various treatments', true)
ON CONFLICT (name) DO UPDATE SET
  color = EXCLUDED.color,
  icon = EXCLUDED.icon,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- Ensure we have rooms for each location
INSERT INTO rooms (id, location_id, room_type_id, name, capacity, is_active)
VALUES 
  -- Downtown Spa rooms
  ('770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', (SELECT id FROM room_types WHERE name = 'Massage Room'), 'Serenity Suite', 1, true),
  ('770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', (SELECT id FROM room_types WHERE name = 'Facial Room'), 'Glow Room', 1, true),
  ('770e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', (SELECT id FROM room_types WHERE name = 'Multi-Purpose Room'), 'Harmony Room', 1, true),
  
  -- Uptown Wellness rooms
  ('770e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440002', (SELECT id FROM room_types WHERE name = 'Massage Room'), 'Tranquil Space', 1, true),
  ('770e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', (SELECT id FROM room_types WHERE name = 'Facial Room'), 'Radiance Room', 1, true),
  
  -- Westside Clinic rooms
  ('770e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440003', (SELECT id FROM room_types WHERE name = 'Massage Room'), 'Wellness Suite', 1, true),
  ('770e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440003', (SELECT id FROM room_types WHERE name = 'Multi-Purpose Room'), 'Therapy Room', 1, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  updated_at = NOW();

-- Ensure we have basic equipment (handle existing data by name)
INSERT INTO equipment (id, name, description, is_portable, requires_booking, is_active)
VALUES 
  ('880e8400-e29b-41d4-a716-446655440001', 'Massage Table', 'Professional massage table', false, true, true),
  ('880e8400-e29b-41d4-a716-446655440002', 'Facial Steamer', 'Professional facial steamer', false, true, true),
  ('880e8400-e29b-41d4-a716-446655440003', 'Hot Stone Warmer', 'Electric hot stone warmer', true, true, true),
  ('880e8400-e29b-41d4-a716-446655440004', 'Essential Oil Diffuser', 'Aromatherapy diffuser', true, false, true)
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  is_portable = EXCLUDED.is_portable,
  requires_booking = EXCLUDED.requires_booking,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- Ensure we have treatments (handle existing data by name)
INSERT INTO treatments (id, name, description, base_price, duration_minutes, is_active)
VALUES 
  ('990e8400-e29b-41d4-a716-446655440001', 'Swedish Massage', 'Relaxing full-body massage with gentle pressure', 120.00, 60, true),
  ('990e8400-e29b-41d4-a716-446655440002', 'Deep Tissue Massage', 'Therapeutic massage targeting deep muscle layers', 140.00, 75, true),
  ('990e8400-e29b-41d4-a716-446655440003', 'Hydrating Facial', 'Moisturizing facial treatment for all skin types', 95.00, 60, true),
  ('990e8400-e29b-41d4-a716-446655440004', 'Anti-Aging Facial', 'Advanced facial treatment to reduce signs of aging', 125.00, 75, true),
  ('990e8400-e29b-41d4-a716-446655440005', 'Hot Stone Massage', 'Relaxing massage using heated stones', 160.00, 90, true)
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  base_price = EXCLUDED.base_price,
  duration_minutes = EXCLUDED.duration_minutes,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- Link treatments to room requirements
INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required, is_preferred, priority)
SELECT t.id, rt.id, is_required, is_preferred, priority
FROM (VALUES
  ('Swedish Massage', 'Massage Room', true, true, 1),
  ('Deep Tissue Massage', 'Massage Room', true, true, 1),
  ('Hot Stone Massage', 'Massage Room', true, true, 1),
  ('Hydrating Facial', 'Facial Room', true, true, 1),
  ('Anti-Aging Facial', 'Facial Room', true, true, 1),
  ('Swedish Massage', 'Multi-Purpose Room', false, false, 2),
  ('Deep Tissue Massage', 'Multi-Purpose Room', false, false, 2),
  ('Hydrating Facial', 'Multi-Purpose Room', false, false, 2),
  ('Anti-Aging Facial', 'Multi-Purpose Room', false, false, 2),
  ('Hot Stone Massage', 'Multi-Purpose Room', false, false, 2)
) AS v(treatment_name, room_type_name, is_required, is_preferred, priority)
JOIN treatments t ON t.name = v.treatment_name
JOIN room_types rt ON rt.name = v.room_type_name
ON CONFLICT (treatment_id, room_type_id) DO UPDATE SET
  is_required = EXCLUDED.is_required,
  is_preferred = EXCLUDED.is_preferred,
  priority = EXCLUDED.priority;

-- Link treatments to equipment requirements
INSERT INTO treatment_equipment_requirements (treatment_id, equipment_id, is_required, quantity_required)
SELECT t.id, e.id, is_required, quantity_required
FROM (VALUES
  ('Swedish Massage', 'Massage Table', true, 1),
  ('Deep Tissue Massage', 'Massage Table', true, 1),
  ('Hot Stone Massage', 'Massage Table', true, 1),
  ('Hot Stone Massage', 'Hot Stone Warmer', true, 1),
  ('Hydrating Facial', 'Facial Steamer', true, 1),
  ('Anti-Aging Facial', 'Facial Steamer', true, 1),
  ('Swedish Massage', 'Essential Oil Diffuser', false, 1),
  ('Deep Tissue Massage', 'Essential Oil Diffuser', false, 1),
  ('Hydrating Facial', 'Essential Oil Diffuser', false, 1),
  ('Anti-Aging Facial', 'Essential Oil Diffuser', false, 1),
  ('Hot Stone Massage', 'Essential Oil Diffuser', false, 1)
) AS v(treatment_name, equipment_name, is_required, quantity_required)
JOIN treatments t ON t.name = v.treatment_name
JOIN equipment e ON e.name = v.equipment_name
ON CONFLICT (treatment_id, equipment_id) DO UPDATE SET
  is_required = EXCLUDED.is_required,
  quantity_required = EXCLUDED.quantity_required;

-- Ensure equipment inventory for all locations
INSERT INTO equipment_inventory (location_id, equipment_id, quantity_available, quantity_total)
SELECT l.id, e.id, 
  CASE 
    WHEN e.name = 'Massage Table' THEN 2
    WHEN e.name = 'Facial Steamer' THEN 1
    WHEN e.name = 'Hot Stone Warmer' THEN 1
    WHEN e.name = 'Essential Oil Diffuser' THEN 3
    ELSE 1
  END,
  CASE 
    WHEN e.name = 'Massage Table' THEN 2
    WHEN e.name = 'Facial Steamer' THEN 1
    WHEN e.name = 'Hot Stone Warmer' THEN 1
    WHEN e.name = 'Essential Oil Diffuser' THEN 3
    ELSE 1
  END
FROM locations l
CROSS JOIN equipment e
WHERE l.is_active = true AND e.is_active = true
ON CONFLICT (location_id, equipment_id) DO UPDATE SET
  quantity_available = EXCLUDED.quantity_available,
  quantity_total = EXCLUDED.quantity_total,
  updated_at = NOW();

-- Final verification
SELECT 'Setup Complete!' as status;
SELECT 
  'Locations: ' || count(*) as summary FROM locations WHERE is_active = true
UNION ALL
SELECT 'Treatments: ' || count(*) FROM treatments WHERE is_active = true
UNION ALL
SELECT 'Rooms: ' || count(*) FROM rooms WHERE is_active = true
UNION ALL
SELECT 'Equipment: ' || count(*) FROM equipment WHERE is_active = true
UNION ALL
SELECT 'Room Requirements: ' || count(*) FROM treatment_room_requirements
UNION ALL
SELECT 'Equipment Requirements: ' || count(*) FROM treatment_equipment_requirements
UNION ALL
SELECT 'Equipment Inventory: ' || count(*) FROM equipment_inventory;

-- Show the booking URLs
SELECT 
  'Booking URLs:' as info,
  'http://localhost:3000/locations/' || slug || '/book' as url,
  name as location_name
FROM locations 
WHERE is_active = true 
ORDER BY name;
