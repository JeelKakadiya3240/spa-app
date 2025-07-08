-- Safely add is_active column to treatment_addon_associations table if it doesn't exist

DO $$
BEGIN
    -- Check if is_active column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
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
    
    -- Ensure all existing records have is_active = true
    UPDATE treatment_addon_associations 
    SET is_active = true 
    WHERE is_active IS NULL;
    
    RAISE NOTICE 'Updated existing records to have is_active = true';
    
END $$;

-- Verify the column was added
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations' 
    AND table_schema = 'public'
    AND column_name = 'is_active';
