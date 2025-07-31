-- Fix any data issues with treatment addon associations

-- 1. Ensure all existing associations have is_active = true if not set
UPDATE treatment_addon_associations 
SET is_active = true, updated_at = now()
WHERE is_active IS NULL;

-- 2. Set updated_at for any records that don't have it
UPDATE treatment_addon_associations 
SET updated_at = created_at
WHERE updated_at IS NULL;

-- 3. Check for duplicate associations and mark older ones as inactive
WITH ranked_associations AS (
  SELECT 
    id,
    addon_id,
    treatment_id,
    created_at,
    ROW_NUMBER() OVER (
      PARTITION BY addon_id, treatment_id 
      ORDER BY created_at DESC
    ) as rn
  FROM treatment_addon_associations
  WHERE is_active = true
)
UPDATE treatment_addon_associations 
SET is_active = false, updated_at = now()
WHERE id IN (
  SELECT id 
  FROM ranked_associations 
  WHERE rn > 1
);

-- 4. Show final state
SELECT 
    ta.name as addon_name,
    COUNT(CASE WHEN taa.is_active = true THEN 1 END) as active_associations,
    COUNT(CASE WHEN taa.is_active = false THEN 1 END) as inactive_associations,
    STRING_AGG(
        CASE WHEN taa.is_active = true THEN t.name END, 
        ', ' ORDER BY t.name
    ) as active_treatments
FROM treatment_addons ta
LEFT JOIN treatment_addon_associations taa ON ta.id = taa.addon_id
LEFT JOIN treatments t ON taa.treatment_id = t.id
WHERE ta.is_active = true
GROUP BY ta.id, ta.name
ORDER BY ta.name;
