-- Fix duplicate addon associations by keeping only the most recent one for each addon-treatment pair

-- First, let's see what duplicates exist
SELECT 
    addon_id,
    treatment_id,
    COUNT(*) as duplicate_count,
    array_agg(id ORDER BY created_at DESC) as association_ids,
    array_agg(is_active ORDER BY created_at DESC) as active_statuses
FROM treatment_addon_associations 
GROUP BY addon_id, treatment_id 
HAVING COUNT(*) > 1;

-- For each duplicate group, keep the most recent one and deactivate the others
WITH duplicates AS (
    SELECT 
        addon_id,
        treatment_id,
        array_agg(id ORDER BY created_at DESC) as ids
    FROM treatment_addon_associations 
    GROUP BY addon_id, treatment_id 
    HAVING COUNT(*) > 1
),
ids_to_deactivate AS (
    SELECT unnest(ids[2:]) as id_to_deactivate
    FROM duplicates
)
UPDATE treatment_addon_associations 
SET 
    is_active = false,
    updated_at = NOW()
WHERE id IN (SELECT id_to_deactivate FROM ids_to_deactivate);

-- Show the results after cleanup
SELECT 
    addon_id,
    treatment_id,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_count
FROM treatment_addon_associations 
GROUP BY addon_id, treatment_id 
ORDER BY addon_id, treatment_id;
