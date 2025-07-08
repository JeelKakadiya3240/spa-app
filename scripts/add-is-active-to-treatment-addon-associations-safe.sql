-- Safely add is_active column to treatment_addon_associations table
-- This script handles the column addition with proper defaults and data migration

DO $$
BEGIN
    -- Check if is_active column already exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
    ) THEN
        -- Add the is_active column with default value
        ALTER TABLE treatment_addon_associations 
        ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        
        RAISE NOTICE '✅ Added is_active column to treatment_addon_associations table';
        
        -- Add comment to document the column
        COMMENT ON COLUMN treatment_addon_associations.is_active IS 
        'Indicates if this treatment-addon association is currently active';
        
        -- Create index for better query performance
        CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active 
        ON treatment_addon_associations (treatment_id, is_active);
        
        RAISE NOTICE '✅ Created index for active associations';
        
    ELSE
        RAISE NOTICE 'ℹ️ is_active column already exists in treatment_addon_associations table';
    END IF;
    
    -- Verify the column was added correctly
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
        AND data_type = 'boolean'
        AND is_nullable = 'NO'
    ) THEN
        RAISE NOTICE '✅ Column verification passed - is_active column is properly configured';
    ELSE
        RAISE EXCEPTION 'Column verification failed - is_active column not properly configured';
    END IF;
    
END $$;

-- Show the updated table structure
SELECT 
    'Updated Table Structure' as report_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Show sample data to verify the column is working
SELECT 
    'Sample Data' as report_type,
    taa.id,
    t.name as treatment_name,
    ta.name as addon_name,
    taa.is_active,
    taa.created_at
FROM treatment_addon_associations taa
LEFT JOIN treatments t ON taa.treatment_id = t.id
LEFT JOIN treatment_addons ta ON taa.addon_id = ta.id
ORDER BY taa.created_at DESC
LIMIT 5;
