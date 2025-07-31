-- Debug script to check treatment addons and their associations

-- 1. Check all treatment addons
SELECT 
    id,
    name,
    description,
    base_price,
    duration,
    is_active,
    created_at
FROM treatment_addons
ORDER BY name;

-- 2. Check all treatment addon associations
SELECT 
    taa.id,
    taa.addon_id,
    taa.treatment_id,
    ta.name as addon_name,
    t.name as treatment_name,
    taa.created_at,
    taa.is_active
FROM treatment_addon_associations taa
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
LEFT JOIN treatments t ON taa.treatment_id = t.id
ORDER BY ta.name, t.name;

-- 3. Check addons with their associated treatments (grouped)
SELECT 
    ta.id as addon_id,
    ta.name as addon_name,
    COUNT(CASE WHEN taa.is_active = true THEN taa.treatment_id END) as active_treatment_count,
    COUNT(taa.treatment_id) as total_treatment_count,
    STRING_AGG(
        CASE WHEN taa.is_active = true THEN t.name END, 
        ', ' ORDER BY t.name
    ) as active_associated_treatments,
    STRING_AGG(t.name, ', ' ORDER BY t.name) as all_associated_treatments
FROM treatment_addons ta
LEFT JOIN treatment_addon_associations taa ON ta.id = taa.addon_id
LEFT JOIN treatments t ON taa.treatment_id = t.id
WHERE ta.is_active = true
GROUP BY ta.id, ta.name
ORDER BY ta.name;

-- 4. Check for orphaned associations (associations without valid addon or treatment)
SELECT 
    taa.id,
    taa.addon_id,
    taa.treatment_id,
    taa.is_active as association_active,
    CASE WHEN ta.id IS NULL THEN 'Missing Addon' ELSE ta.name END as addon_status,
    CASE WHEN t.id IS NULL THEN 'Missing Treatment' ELSE t.name END as treatment_status
FROM treatment_addon_associations taa
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
LEFT JOIN treatments t ON taa.treatment_id = t.id
WHERE ta.id IS NULL OR t.id IS NULL OR taa.is_active = false;

-- 5. Check specific addon associations (replace 'addon-id-here' with actual addon ID)
-- SELECT 
--     taa.treatment_id,
--     t.name as treatment_name,
--     taa.is_active
-- FROM treatment_addon_associations taa
-- LEFT JOIN treatments t ON taa.treatment_id = t.id
-- WHERE taa.addon_id = 'addon-id-here'
-- ORDER BY t.name;

-- 6. Show table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- 7. Count total associations
SELECT 
    COUNT(*) as total_associations,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_associations,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_associations
FROM treatment_addon_associations;
