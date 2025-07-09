-- Diagnose the role constraint issue that's blocking user creation
-- This will show us what roles are allowed and fix the constraint

-- 1. Check current role constraint
SELECT 
    'Current Role Constraint' as check_type,
    c.conname as constraint_name,
    pg_get_constraintdef(c.oid) as constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' 
  AND t.relname = 'user_profiles' 
  AND c.conname LIKE '%role%';

-- 2. Check what roles currently exist in the table
SELECT 
    'Existing Roles in Database' as check_type,
    role,
    COUNT(*) as user_count
FROM user_profiles
GROUP BY role
ORDER BY user_count DESC;

-- 3. Show the table structure for user_profiles
SELECT 
    'User Profiles Table Structure' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Check all constraints on user_profiles table
SELECT 
    'All User Profiles Constraints' as check_type,
    c.conname as constraint_name,
    c.contype as constraint_type,
    CASE c.contype
        WHEN 'c' THEN 'Check constraint'
        WHEN 'f' THEN 'Foreign key'
        WHEN 'p' THEN 'Primary key'
        WHEN 'u' THEN 'Unique constraint'
        WHEN 'x' THEN 'Exclusion constraint'
        ELSE 'Other'
    END as constraint_description,
    pg_get_constraintdef(c.oid) as constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' AND t.relname = 'user_profiles'
ORDER BY c.conname;
