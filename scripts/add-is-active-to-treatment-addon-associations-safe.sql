-- Safely add is_active column to treatment_addon_associations table
-- This will check if the column exists first and add it if missing

-- Step 1: Check current table structure
SELECT 
    'Pre-Migration Check' as step,
    'Checking current table structure' as description;

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 2: Add is_active column if it doesn't exist
DO $$
BEGIN
    -- Check if is_active column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
        AND table_schema = 'public'
    ) THEN
        -- Add the is_active column
        ALTER TABLE treatment_addon_associations 
        ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        
        RAISE NOTICE 'Added is_active column to treatment_addon_associations table';
    ELSE
        RAISE NOTICE 'is_active column already exists in treatment_addon_associations table';
    END IF;
END $$;

-- Step 3: Verify the column was added
SELECT 
    'Post-Migration Check' as step,
    'Verifying is_active column exists' as description;

SELECT 
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
        AND table_schema = 'public'
    ) THEN 'SUCCESS - is_active column exists' 
    ELSE 'FAILED - is_active column missing' 
    END as result;

-- Step 4: Show updated table structure
SELECT 
    'Updated Table Structure' as step,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 5: Update any existing records to be active by default
UPDATE treatment_addon_associations 
SET is_active = true 
WHERE is_active IS NULL;

-- Step 6: Show sample of updated data
SELECT 
    'Sample Updated Records' as step,
    COUNT(*) as total_records,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_records,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_records
FROM treatment_addon_associations;

SELECT 
    'Migration Complete' as status,
    'is_active column has been safely added to treatment_addon_associations' as result;
