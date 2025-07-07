-- Populate location_treatments table with initial data for testing
-- This will create entries for all active treatments at all active locations

INSERT INTO location_treatments (location_id, treatment_id, is_available, is_active, price_adjustment, price, duration_minutes)
SELECT 
    l.id as location_id,
    t.id as treatment_id,
    true as is_available,
    true as is_active,
    0 as price_adjustment,
    t.base_price as price,
    t.duration as duration_minutes
FROM locations l
CROSS JOIN treatments t
WHERE l.is_active = true 
  AND t.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM location_treatments lt 
    WHERE lt.location_id = l.id AND lt.treatment_id = t.id
  );

-- Update some treatments to have different pricing at different locations (for testing)
UPDATE location_treatments 
SET 
    price_adjustment = 10,
    price = (SELECT base_price + 10 FROM treatments WHERE id = treatment_id)
WHERE location_id IN (
    SELECT id FROM locations WHERE name ILIKE '%downtown%' OR name ILIKE '%premium%' LIMIT 1
);

-- Set some treatments as unavailable at certain locations (for testing)
UPDATE location_treatments 
SET 
    is_available = false,
    is_active = false
WHERE location_id IN (
    SELECT id FROM locations ORDER BY created_at DESC LIMIT 1
)
AND treatment_id IN (
    SELECT id FROM treatments ORDER BY base_price DESC LIMIT 2
);

-- Show results
SELECT 
    l.name as location_name,
    t.name as treatment_name,
    lt.is_available,
    lt.is_active,
    t.base_price,
    lt.price_adjustment,
    lt.price as custom_price,
    (CASE 
        WHEN lt.price IS NOT NULL THEN lt.price
        ELSE t.base_price + COALESCE(lt.price_adjustment, 0)
    END) as final_price
FROM location_treatments lt
JOIN locations l ON lt.location_id = l.id
JOIN treatments t ON lt.treatment_id = t.id
ORDER BY l.name, t.name
LIMIT 20;
