-- Diagnose current treatment_addon_associations table structure
-- This script checks the current state of the table and identifies missing columns

-- Check if the table exists
SELECT 
    'Table Existence' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'treatment_addon_associations'
        ) THEN 'EXISTS'
        ELSE 'MISSING'
    END as status,
    'treatment_addon_associations table' as details;

-- Get current table structure
SELECT 
    'Current Columns' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Check for is_active column specifically
SELECT 
    'is_active Column Check' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'treatment_addon_associations'
            AND column_name = 'is_active'
        ) THEN 'EXISTS'
        ELSE 'MISSING'
    END as status,
    'is_active column in treatment_addon_associations' as details;

-- Check current data in the table
SELECT 
    'Current Data Count' as check_type,
    COUNT(*) as total_records,
    'Records in treatment_addon_associations' as details
FROM treatment_addon_associations;

-- Check for any constraints
SELECT 
    'Table Constraints' as check_type,
    constraint_name,
    constraint_type,
    column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_schema = 'public'
AND tc.table_name = 'treatment_addon_associations'
ORDER BY constraint_type, constraint_name;

-- Check foreign key relationships
SELECT 
    'Foreign Key Relationships' as check_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_schema = 'public'
AND tc.table_name = 'treatment_addon_associations';

-- Sample of current data structure
SELECT 
    'Sample Data' as check_type,
    *
FROM treatment_addon_associations
LIMIT 5;

-- Final assessment
SELECT 
    'Assessment' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'treatment_addon_associations'
            AND column_name = 'is_active'
        ) THEN 'COMPLETE - is_active column already exists'
        ELSE 'ACTION NEEDED - is_active column must be added'
    END as status,
    'Next step: Run add-is-active-to-treatment-addon-associations-safe.sql' as recommendation;
