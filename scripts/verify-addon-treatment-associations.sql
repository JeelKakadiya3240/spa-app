-- Verify the addon-treatment association system is working correctly

-- 1. Check the structure of the new junction table
SELECT 'Junction table structure verification:' as info;
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- 2. Count total associations created
SELECT 'Total associations created:' as info;
SELECT COUNT(*) as total_associations
FROM treatment_addon_associations
WHERE is_active = true;

-- 3. Show treatments with their associated addons
SELECT 'Treatments with their addons:' as info;
SELECT 
  t.name as treatment_name,
  COUNT(taa.addon_id) as addon_count,
  STRING_AGG(ta.name, ', ') as associated_addons
FROM treatments t
LEFT JOIN treatment_addon_associations taa ON t.id = taa.treatment_id AND taa.is_active = true
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id AND ta.is_active = true
WHERE t.is_active = true
GROUP BY t.id, t.name
ORDER BY t.name;

-- 4. Show addons and which treatments they're associated with
SELECT 'Addons with their treatments:' as info;
SELECT 
  ta.name as addon_name,
  COUNT(taa.treatment_id) as treatment_count,
  STRING_AGG(t.name, ', ') as associated_treatments
FROM treatment_addons ta
LEFT JOIN treatment_addon_associations taa ON ta.id = taa.addon_id AND taa.is_active = true
LEFT JOIN treatments t ON taa.treatment_id = t.id AND t.is_active = true
WHERE ta.is_active = true
GROUP BY ta.id, ta.name
ORDER BY ta.name;

-- 5. Check for any orphaned addons (not associated with any treatment)
SELECT 'Orphaned addons (not associated with any treatment):' as info;
SELECT 
  ta.name as orphaned_addon_name,
  ta.base_price,
  ta.duration
FROM treatment_addons ta
LEFT JOIN treatment_addon_associations taa ON ta.id = taa.addon_id AND taa.is_active = true
WHERE ta.is_active = true 
  AND taa.addon_id IS NULL
ORDER BY ta.name;

-- 6. Verify RLS policies are in place
SELECT 'RLS policies verification:' as info;
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  roles
FROM pg_policies 
WHERE tablename = 'treatment_addon_associations'
ORDER BY policyname;

-- 7. Sample data for testing the UI
SELECT 'Sample treatment with addons for UI testing:' as info;
SELECT 
  t.id as treatment_id,
  t.name as treatment_name,
  t.base_price as treatment_price,
  t.duration as treatment_duration,
  json_agg(
    json_build_object(
      'id', ta.id,
      'name', ta.name,
      'price', ta.base_price,
      'duration', ta.duration
    )
  ) as addons
FROM treatments t
JOIN treatment_addon_associations taa ON t.id = taa.treatment_id AND taa.is_active = true
JOIN treatment_addons ta ON taa.addon_id = ta.id AND ta.is_active = true
WHERE t.is_active = true
GROUP BY t.id, t.name, t.base_price, t.duration
LIMIT 3;
