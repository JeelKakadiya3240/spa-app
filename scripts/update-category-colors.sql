-- Update category colors to make them visually distinct
UPDATE treatment_categories 
SET 
  color = CASE 
    WHEN name = 'Facial' THEN '#3B82F6'  -- Blue
    WHEN name = 'Body' THEN '#10B981'    -- Emerald  
    WHEN name = 'Laser' THEN '#EF4444'   -- Red
    ELSE color
  END,
  icon = CASE 
    WHEN name = 'Facial' THEN '✨'
    WHEN name = 'Body' THEN '💆'
    WHEN name = 'Laser' THEN '⚡'
    ELSE icon
  END,
  display_order = CASE 
    WHEN name = 'Facial' THEN 1
    WHEN name = 'Body' THEN 2
    WHEN name = 'Laser' THEN 3
    ELSE display_order
  END,
  updated_at = NOW()
WHERE name IN ('Facial', 'Body', 'Laser');

-- Verify the updates
SELECT 
  name,
  color,
  icon,
  display_order,
  is_active
FROM treatment_categories 
WHERE is_active = true
ORDER BY display_order, name;
