-- Diagnose current treatment_addon_associations table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if is_active column exists
SELECT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
        AND table_schema = 'public'
) as is_active_column_exists;

-- Check current data in the table
SELECT 
    id,
    treatment_id,
    addon_id,
    created_at,
    updated_at,
    CASE 
        WHEN EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_name = 'treatment_addon_associations' 
                AND column_name = 'is_active'
                AND table_schema = 'public'
        ) THEN 'Column exists'
        ELSE 'Column missing'
    END as is_active_status
FROM treatment_addon_associations 
LIMIT 10;

-- Check table constraints
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'treatment_addon_associations'
    AND tc.table_schema = 'public';
