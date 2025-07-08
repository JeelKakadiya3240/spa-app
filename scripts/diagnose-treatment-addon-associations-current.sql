-- Diagnose current treatment_addon_associations table structure
-- This script checks the current state and identifies what needs to be fixed

-- Check if the table exists and its structure
SELECT 
    'Table Structure Check' as report_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Check for existing data
SELECT 
    'Data Check' as report_type,
    COUNT(*) as total_records,
    COUNT(*) FILTER (WHERE is_active IS NOT NULL) as records_with_is_active,
    COUNT(*) FILTER (WHERE is_active = true) as active_records,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_records
FROM treatment_addon_associations;

-- Check foreign key relationships
SELECT 
    'Foreign Key Check' as report_type,
    taa.id,
    taa.treatment_id,
    taa.addon_id,
    t.name as treatment_name,
    ta.name as addon_name,
    CASE 
        WHEN t.id IS NULL THEN 'Missing Treatment'
        WHEN ta.id IS NULL THEN 'Missing Addon'
        ELSE 'Valid'
    END as relationship_status
FROM treatment_addon_associations taa
LEFT JOIN treatments t ON taa.treatment_id = t.id
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
LIMIT 10;

-- Check constraints
SELECT 
    'Constraints Check' as report_type,
    constraint_name,
    constraint_type
FROM information_schema.table_constraints 
WHERE table_name = 'treatment_addon_associations';
