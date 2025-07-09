-- Safely add missing is_active column to existing treatment_addon_associations table
-- This script checks for the column first and only adds it if missing

-- Step 1: Check if column already exists
DO $$
BEGIN
    -- Check if is_active column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'treatment_addon_associations'
        AND column_name = 'is_active'
    ) THEN
        -- Add the is_active column
        ALTER TABLE treatment_addon_associations 
        ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        
        RAISE NOTICE 'SUCCESS: is_active column added to treatment_addon_associations table';
    ELSE
        RAISE NOTICE 'INFO: is_active column already exists in treatment_addon_associations table';
    END IF;
END $$;

-- Step 2: Ensure all existing records have is_active = true
UPDATE treatment_addon_associations 
SET is_active = true 
WHERE is_active IS NULL;

-- Step 3: Add helpful comment to the column
COMMENT ON COLUMN treatment_addon_associations.is_active IS 'Indicates if this treatment-addon association is currently active';

-- Step 4: Create index for better performance on is_active queries
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_is_active 
ON treatment_addon_associations(is_active);

-- Step 5: Create composite index for common queries
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment_active 
ON treatment_addon_associations(treatment_id, is_active);

-- Step 6: Verify the changes
SELECT 
    'Verification' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'treatment_addon_associations'
AND column_name = 'is_active';

-- Step 7: Show updated table structure
SELECT 
    'Updated Table Structure' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Step 8: Show sample data with new column
SELECT 
    'Sample Data with is_active' as check_type,
    id,
    treatment_id,
    addon_id,
    is_active,
    created_at
FROM treatment_addon_associations
LIMIT 5;

-- Final success message
SELECT 
    'Result' as check_type,
    'SUCCESS: is_active column has been safely added to treatment_addon_associations table' as message;
