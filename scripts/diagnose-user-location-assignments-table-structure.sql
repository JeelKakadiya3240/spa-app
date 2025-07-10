-- Diagnose the user_location_assignments table structure and constraints
-- This will help identify why location assignments are failing

-- Check if the table exists and its structure
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments'
ORDER BY ordinal_position;

-- Check constraints on the table
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu 
    ON tc.constraint_name = ccu.constraint_name
WHERE tc.table_name = 'user_location_assignments';

-- Check if there are any triggers on the table
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'user_location_assignments';

-- Check current data in the table
SELECT 
    id,
    user_id,
    location_id,
    is_active,
    assigned_at,
    assigned_until,
    created_at,
    updated_at
FROM user_location_assignments 
ORDER BY created_at DESC 
LIMIT 10;

-- Check if there are any existing location IDs to test with
SELECT 
    id,
    name,
    city,
    state,
    is_active
FROM locations 
WHERE is_active = true
ORDER BY name
LIMIT 5;

-- Check if there are any existing user profiles to test with
SELECT 
    id,
    email,
    full_name,
    role,
    is_active
FROM user_profiles 
WHERE is_active = true
ORDER BY created_at DESC
LIMIT 5;
