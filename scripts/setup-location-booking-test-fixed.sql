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
DO $$
BEGIN
  -- Downtown Spa
  IF NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'downtown-spa') THEN
    INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, is_active)
    VALUES ('550e8400-e29b-41d4-a716-446655440001', 'Downtown Spa', 'downtown-spa', '123 Main Street', 'Downtown', 'CA', '90210', '(555) 123-4567', true);
  ELSE
    UPDATE locations SET 
      name = 'Downtown Spa',
      address = '123 Main Street',
      city = 'Downtown',
      state = 'CA',
      zip_code = '90210',
      phone = '(555) 123-4567',
      is_active = true,
      updated_at = NOW()
    WHERE slug = 'downtown-spa';
  END IF;

  -- Uptown Wellness
  IF NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'uptown-wellness') THEN
    INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, is_active)
    VALUES ('550e8400-e29b-41d4-a716-446655440002', 'Uptown Wellness', 'uptown-wellness', '456 Oak Avenue', 'Uptown', 'CA', '90211', '(555) 234-5678', true);
  ELSE
    UPDATE locations SET 
      name = 'Uptown Wellness',
      address = '456 Oak Avenue',
      city = 'Uptown',
      state = 'CA',
      zip_code = '90211',
      phone = '(555) 234-5678',
      is_active = true,
      updated_at = NOW()
    WHERE slug = 'uptown-wellness';
  END IF;

  -- Westside Clinic
  IF NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'westside-clinic') THEN
    INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, is_active)
    VALUES ('550e8400-e29b-41d4-a716-446655440003', 'Westside Clinic', 'westside-clinic', '789 Pine Boulevard', 'Westside', 'CA', '90212', '(555) 345-6789', true);
  ELSE
    UPDATE locations SET 
      name = 'Westside Clinic',
      address = '789 Pine Boulevard',
      city = 'Westside',
      state = 'CA',
      zip_code = '90212',
      phone = '(555) 345-6789',
      is_active = true,
      updated_at = NOW()
    WHERE slug = 'westside-clinic';
  END IF;
END $$;

-- Ensure we have room types (handle existing data)
DO $$
BEGIN
  -- Massage Room
  IF NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Massage Room') THEN
    INSERT INTO room_types (name, color, icon, description, is_active)
    VALUES ('Massage Room', '#10B981', 'bed', 'Private room for massage treatments', true);
  ELSE
    UPDATE room_types SET 
      color = '#10B981',
      icon = 'bed',
      description = 'Private room for massage treatments',
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Massage Room';
  END IF;

  -- Facial Room
  IF NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Facial Room') THEN
    INSERT INTO room_types (name, color, icon, description, is_active)
    VALUES ('Facial Room', '#3B82F6', 'sparkles', 'Specialized room for facial treatments', true);
  ELSE
    UPDATE room_types SET 
      color = '#3B82F6',
      icon = 'sparkles',
      description = 'Specialized room for facial treatments',
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Facial Room';
  END IF;

  -- Multi-Purpose Room
  IF NOT EXISTS (SELECT 1 FROM room_types WHERE name = 'Multi-Purpose Room') THEN
    INSERT INTO room_types (name, color, icon, description, is_active)
    VALUES ('Multi-Purpose Room', '#8B5CF6', 'home', 'Flexible room for various treatments', true);
  ELSE
    UPDATE room_types SET 
      color = '#8B5CF6',
      icon = 'home',
      description = 'Flexible room for various treatments',
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Multi-Purpose Room';
  END IF;
END $$;

-- Ensure we have rooms for each location
DO $$
DECLARE
  downtown_id UUID;
  uptown_id UUID;
  westside_id UUID;
  massage_room_type_id UUID;
  facial_room_type_id UUID;
  multi_room_type_id UUID;
BEGIN
  -- Get location IDs
  SELECT id INTO downtown_id FROM locations WHERE slug = 'downtown-spa';
  SELECT id INTO uptown_id FROM locations WHERE slug = 'uptown-wellness';
  SELECT id INTO westside_id FROM locations WHERE slug = 'westside-clinic';
  
  -- Get room type IDs
  SELECT id INTO massage_room_type_id FROM room_types WHERE name = 'Massage Room';
  SELECT id INTO facial_room_type_id FROM room_types WHERE name = 'Facial Room';
  SELECT id INTO multi_room_type_id FROM room_types WHERE name = 'Multi-Purpose Room';

  -- Downtown Spa rooms
  IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = downtown_id AND name = 'Serenity Suite') THEN
    INSERT INTO rooms (location_id, room_type_id, name, capacity, is_active)
    VALUES (downtown_id, massage_room_type_id, 'Serenity Suite', 1, true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = downtown_id AND name = 'Glow Room') THEN
    INSERT INTO rooms (location_id, room_type_id, name, capacity, is_active)
    VALUES (downtown_id, facial_room_type_id, 'Glow Room', 1, true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = downtown_id AND name = 'Harmony Room') THEN
    INSERT INTO rooms (location_id, room_type_id, name, capacity, is_active)
    VALUES (downtown_id, multi_room_type_id, 'Harmony Room', 1, true);
  END IF;

  -- Uptown Wellness rooms
  IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = uptown_id AND name = 'Tranquil Space') THEN
    INSERT INTO rooms (location_id, room_type_id, name, capacity, is_active)
    VALUES (uptown_id, massage_room_type_id, 'Tranquil Space', 1, true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = uptown_id AND name = 'Radiance Room') THEN
    INSERT INTO rooms (location_id, room_type_id, name, capacity, is_active)
    VALUES (uptown_id, facial_room_type_id, 'Radiance Room', 1, true);
  END IF;

  -- Westside Clinic rooms
  IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = westside_id AND name = 'Wellness Suite') THEN
    INSERT INTO rooms (location_id, room_type_id, name, capacity, is_active)
    VALUES (westside_id, massage_room_type_id, 'Wellness Suite', 1, true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM rooms WHERE location_id = westside_id AND name = 'Therapy Room') THEN
    INSERT INTO rooms (location_id, room_type_id, name, capacity, is_active)
    VALUES (westside_id, multi_room_type_id, 'Therapy Room', 1, true);
  END IF;
END $$;

-- Ensure we have basic equipment
DO $$
BEGIN
  -- Massage Table
  IF NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Massage Table') THEN
    INSERT INTO equipment (name, description, is_portable, requires_booking, is_active)
    VALUES ('Massage Table', 'Professional massage table', false, true, true);
  ELSE
    UPDATE equipment SET 
      description = 'Professional massage table',
      is_portable = false,
      requires_booking = true,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Massage Table';
  END IF;

  -- Facial Steamer
  IF NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Facial Steamer') THEN
    INSERT INTO equipment (name, description, is_portable, requires_booking, is_active)
    VALUES ('Facial Steamer', 'Professional facial steamer', false, true, true);
  ELSE
    UPDATE equipment SET 
      description = 'Professional facial steamer',
      is_portable = false,
      requires_booking = true,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Facial Steamer';
  END IF;

  -- Hot Stone Warmer
  IF NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Hot Stone Warmer') THEN
    INSERT INTO equipment (name, description, is_portable, requires_booking, is_active)
    VALUES ('Hot Stone Warmer', 'Electric hot stone warmer', true, true, true);
  ELSE
    UPDATE equipment SET 
      description = 'Electric hot stone warmer',
      is_portable = true,
      requires_booking = true,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Hot Stone Warmer';
  END IF;

  -- Essential Oil Diffuser
  IF NOT EXISTS (SELECT 1 FROM equipment WHERE name = 'Essential Oil Diffuser') THEN
    INSERT INTO equipment (name, description, is_portable, requires_booking, is_active)
    VALUES ('Essential Oil Diffuser', 'Aromatherapy diffuser', true, false, true);
  ELSE
    UPDATE equipment SET 
      description = 'Aromatherapy diffuser',
      is_portable = true,
      requires_booking = false,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Essential Oil Diffuser';
  END IF;
END $$;

-- Ensure we have treatments
DO $$
BEGIN
  -- Swedish Massage
  IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Swedish Massage') THEN
    INSERT INTO treatments (name, description, base_price, duration_minutes, is_active)
    VALUES ('Swedish Massage', 'Relaxing full-body massage with gentle pressure', 120.00, 60, true);
  ELSE
    UPDATE treatments SET 
      description = 'Relaxing full-body massage with gentle pressure',
      base_price = 120.00,
      duration_minutes = 60,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Swedish Massage';
  END IF;

  -- Deep Tissue Massage
  IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Deep Tissue Massage') THEN
    INSERT INTO treatments (name, description, base_price, duration_minutes, is_active)
    VALUES ('Deep Tissue Massage', 'Therapeutic massage targeting deep muscle layers', 140.00, 75, true);
  ELSE
    UPDATE treatments SET 
      description = 'Therapeutic massage targeting deep muscle layers',
      base_price = 140.00,
      duration_minutes = 75,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Deep Tissue Massage';
  END IF;

  -- Hydrating Facial
  IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hydrating Facial') THEN
    INSERT INTO treatments (name, description, base_price, duration_minutes, is_active)
    VALUES ('Hydrating Facial', 'Moisturizing facial treatment for all skin types', 95.00, 60, true);
  ELSE
    UPDATE treatments SET 
      description = 'Moisturizing facial treatment for all skin types',
      base_price = 95.00,
      duration_minutes = 60,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Hydrating Facial';
  END IF;

  -- Anti-Aging Facial
  IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Anti-Aging Facial') THEN
    INSERT INTO treatments (name, description, base_price, duration_minutes, is_active)
    VALUES ('Anti-Aging Facial', 'Advanced facial treatment to reduce signs of aging', 125.00, 75, true);
  ELSE
    UPDATE treatments SET 
      description = 'Advanced facial treatment to reduce signs of aging',
      base_price = 125.00,
      duration_minutes = 75,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Anti-Aging Facial';
  END IF;

  -- Hot Stone Massage
  IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hot Stone Massage') THEN
    INSERT INTO treatments (name, description, base_price, duration_minutes, is_active)
    VALUES ('Hot Stone Massage', 'Relaxing massage using heated stones', 160.00, 90, true);
  ELSE
    UPDATE treatments SET 
      description = 'Relaxing massage using heated stones',
      base_price = 160.00,
      duration_minutes = 90,
      is_active = true,
      updated_at = NOW()
    WHERE name = 'Hot Stone Massage';
  END IF;
END $$;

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
