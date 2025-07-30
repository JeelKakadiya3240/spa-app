-- Simple fix for membership_number NOT NULL constraint
-- This will handle the constraint removal step by step

-- Step 1: Check current constraint
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'client_profiles'::regclass
    AND contype IN ('c', 'n');

-- Step 2: Drop the NOT NULL constraint on membership_number
ALTER TABLE client_profiles 
ALTER COLUMN membership_number DROP NOT NULL;

-- Step 3: Drop the NOT NULL constraint on qr_code if it exists
ALTER TABLE client_profiles 
ALTER COLUMN qr_code DROP NOT NULL;

-- Step 4: Verify the changes
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'client_profiles' 
    AND column_name IN ('membership_number', 'qr_code')
ORDER BY column_name;

-- Step 5: Show current data to verify
SELECT 
    id,
    full_name,
    email,
    membership_number,
    qr_code,
    CASE 
        WHEN membership_number IS NULL THEN 'Regular Client'
        ELSE 'Member'
    END as client_type
FROM client_profiles 
ORDER BY created_at DESC
LIMIT 5;
