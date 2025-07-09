-- Verify that treatment_addon_associations table is properly set up
-- This will confirm all required columns and constraints are in place

-- Step 1: Verify table exists
SELECT 
    'Table Verification' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = 'treatment_addon_associations' 
            AND table_schema = 'public'
        ) THEN 'EXISTS' 
        ELSE 'MISSING - TABLE NOT FOUND' 
    END as table_status;

-- Step 2: Check all expected columns exist
SELECT 
    'Column Verification' as check_type,
    'id' as expected_column,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'id'
    ) THEN 'EXISTS' ELSE 'MISSING' END as status
UNION ALL
SELECT 
    'Column Verification' as check_type,
    'treatment_id' as expected_column,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'treatment_id'
    ) THEN 'EXISTS' ELSE 'MISSING' END as status
UNION ALL
SELECT 
    'Column Verification' as check_type,
    'addon_id' as expected_column,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'addon_id'
    ) THEN 'EXISTS' ELSE 'MISSING' END as status
UNION ALL
SELECT 
    'Column Verification' as check_type,
    'is_active' as expected_column,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
    ) THEN 'EXISTS' ELSE 'MISSING' END as status
UNION ALL
SELECT 
    'Column Verification' as check_type,
    'created_at' as expected_column,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'created_at'
    ) THEN 'EXISTS' ELSE 'MISSING' END as status
UNION ALL
SELECT 
    'Column Verification' as check_type,
    'updated_at' as expected_column,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'updated_at'
    ) THEN 'EXISTS' ELSE 'MISSING' END as status;

-- Step 3: Show complete table structure
SELECT 
    'Complete Table Structure' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 4: Check constraints
SELECT 
    'Table Constraints' as constraint_info,
    c.conname as constraint_name,
    c.contype as constraint_type,
    CASE c.contype
        WHEN 'c' THEN 'Check constraint'
        WHEN 'f' THEN 'Foreign key'
        WHEN 'p' THEN 'Primary key'
        WHEN 'u' THEN 'Unique constraint'
        ELSE 'Other'
    END as constraint_description,
    pg_get_constraintdef(c.oid) as constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' AND t.relname = 'treatment_addon_associations'
ORDER BY c.conname;

-- Step 5: Check data integrity
SELECT 
    'Data Integrity Check' as check_type,
    COUNT(*) as total_records,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_records,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_records,
    COUNT(CASE WHEN is_active IS NULL THEN 1 END) as null_is_active
FROM treatment_addon_associations;

-- Step 6: Sample data
SELECT 
    'Sample Data' as info,
    id,
    treatment_id,
    addon_id,
    is_active,
    created_at,
    updated_at
FROM treatment_addon_associations
ORDER BY created_at DESC
LIMIT 5;

-- Step 7: Final verification summary
SELECT 
    'Verification Summary' as summary,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'treatment_addon_associations' 
            AND column_name = 'is_active'
        ) THEN 'SUCCESS - Table is properly configured with is_active column'
        ELSE 'FAILED - is_active column is missing'
    END as final_status;
