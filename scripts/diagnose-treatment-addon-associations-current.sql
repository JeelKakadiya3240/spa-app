-- Diagnose current treatment_addon_associations table structure
-- This will help us understand what columns exist and what's missing

-- Check if the table exists
SELECT 
    'Table Existence Check' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = 'treatment_addon_associations' 
            AND table_schema = 'public'
        ) THEN 'EXISTS' 
        ELSE 'MISSING' 
    END as table_status;

-- Check table structure if it exists
SELECT 
    'Table Structure' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check for is_active column specifically
SELECT 
    'Is Active Column Check' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
        AND table_schema = 'public'
    ) THEN 'EXISTS' ELSE 'MISSING' END as is_active_status;

-- Check current data in the table
SELECT 
    'Current Data Sample' as check_type,
    COUNT(*) as total_records
FROM treatment_addon_associations;

-- Show sample records if they exist
SELECT 
    'Sample Records' as check_type,
    *
FROM treatment_addon_associations
LIMIT 5;

-- Check constraints on the table
SELECT 
    'Table Constraints' as check_type,
    c.conname as constraint_name,
    c.contype as constraint_type,
    CASE c.contype
        WHEN 'c' THEN 'Check constraint'
        WHEN 'f' THEN 'Foreign key'
        WHEN 'p' THEN 'Primary key'
        WHEN 'u' THEN 'Unique constraint'
        ELSE 'Other'
    END as constraint_description
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' AND t.relname = 'treatment_addon_associations'
ORDER BY c.conname;
