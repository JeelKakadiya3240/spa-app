-- Diagnose treatment_addons table structure and data
-- Run this to check if the table exists and has the correct columns

-- Check if treatment_addons table exists
SELECT 
    table_name,
    table_schema
FROM information_schema.tables 
WHERE table_name = 'treatment_addons';

-- Check table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addons'
ORDER BY ordinal_position;

-- Check if there are any records
SELECT 
    COUNT(*) as total_addons,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_addons,
    COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as addons_with_treatment
FROM treatment_addons;

-- Show sample data
SELECT 
    id,
    name,
    description,
    duration,
    base_price,
    treatment_id,
    is_active,
    created_at
FROM treatment_addons
ORDER BY created_at DESC
LIMIT 10;

-- Check if treatments table exists for reference
SELECT 
    COUNT(*) as total_treatments
FROM treatments
WHERE is_active = true;
