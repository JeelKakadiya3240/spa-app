-- Safe script to add is_active column to treatment_addon_associations table
-- This script checks for existing column and handles data migration safely

-- Step 1: Check current table structure
DO $$
DECLARE
    column_exists BOOLEAN := FALSE;
    table_exists BOOLEAN := FALSE;
    row_count INTEGER := 0;
BEGIN
    -- Check if table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'treatment_addon_associations'
    ) INTO table_exists;
    
    IF NOT table_exists THEN
        RAISE NOTICE 'Table treatment_addon_associations does not exist. Creating it first...';
        
        -- Create the table with all required columns
        CREATE TABLE treatment_addon_associations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            treatment_id UUID NOT NULL,
            addon_id UUID NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT true,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            CONSTRAINT treatment_addon_associations_treatment_id_fkey 
                FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE,
            CONSTRAINT treatment_addon_associations_addon_id_fkey 
                FOREIGN KEY (addon_id) REFERENCES treatment_addons(id) ON DELETE CASCADE,
            CONSTRAINT treatment_addon_associations_treatment_id_addon_id_key 
                UNIQUE (treatment_id, addon_id)
        );
        
        RAISE NOTICE 'Table treatment_addon_associations created successfully with is_active column';
        RETURN;
    END IF;
    
    -- Check if is_active column exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
    ) INTO column_exists;
    
    -- Get current row count
    EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations' INTO row_count;
    
    RAISE NOTICE 'Table exists: %, Column exists: %, Row count: %', table_exists, column_exists, row_count;
    
    IF column_exists THEN
        RAISE NOTICE 'Column is_active already exists in treatment_addon_associations table';
        
        -- Check for NULL values and fix them
        UPDATE treatment_addon_associations 
        SET is_active = true 
        WHERE is_active IS NULL;
        
        GET DIAGNOSTICS row_count = ROW_COUNT;
        IF row_count > 0 THEN
            RAISE NOTICE 'Updated % rows with NULL is_active values to true', row_count;
        END IF;
        
    ELSE
        RAISE NOTICE 'Adding is_active column to treatment_addon_associations table...';
        
        -- Add the column with default value
        ALTER TABLE treatment_addon_associations 
        ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        
        RAISE NOTICE 'Column is_active added successfully';
        
        -- Update any existing records to ensure they have the default value
        UPDATE treatment_addon_associations 
        SET is_active = true 
        WHERE is_active IS NULL;
        
        GET DIAGNOSTICS row_count = ROW_COUNT;
        RAISE NOTICE 'Updated % existing records to have is_active = true', row_count;
    END IF;
    
    -- Ensure proper indexing for performance
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'treatment_addon_associations' 
        AND indexname = 'idx_treatment_addon_associations_is_active'
    ) THEN
        CREATE INDEX idx_treatment_addon_associations_is_active 
        ON treatment_addon_associations (is_active);
        RAISE NOTICE 'Created index on is_active column';
    END IF;
    
    -- Create composite index for efficient queries
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'treatment_addon_associations' 
        AND indexname = 'idx_treatment_addon_associations_treatment_active'
    ) THEN
        CREATE INDEX idx_treatment_addon_associations_treatment_active 
        ON treatment_addon_associations (treatment_id, is_active);
        RAISE NOTICE 'Created composite index on treatment_id and is_active';
    END IF;
    
    -- Create another composite index for addon queries
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'treatment_addon_associations' 
        AND indexname = 'idx_treatment_addon_associations_addon_active'
    ) THEN
        CREATE INDEX idx_treatment_addon_associations_addon_active 
        ON treatment_addon_associations (addon_id, is_active);
        RAISE NOTICE 'Created composite index on addon_id and is_active';
    END IF;
    
    -- Add index for common query patterns
    CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active_treatment 
    ON treatment_addon_associations(treatment_id, is_active) 
    WHERE is_active = true;

    CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active_addon 
    ON treatment_addon_associations(addon_id, is_active) 
    WHERE is_active = true;
    
END $$;

-- Step 2: Verify the final state
SELECT 
    'Final verification' as step,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'treatment_addon_associations'
AND column_name = 'is_active';

-- Step 3: Show current data summary
SELECT 
    'Data summary after update' as step,
    COUNT(*) as total_associations,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_associations,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_associations,
    COUNT(CASE WHEN is_active IS NULL THEN 1 END) as null_values
FROM treatment_addon_associations;

-- Step 4: Show indexes
SELECT 
    'Index verification' as step,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename = 'treatment_addon_associations'
AND indexname LIKE '%is_active%'
ORDER BY indexname;

-- Show sample data to verify
SELECT 
    id,
    treatment_id,
    addon_id,
    is_active,
    created_at
FROM treatment_addon_associations 
LIMIT 5;

-- Show count of active vs inactive associations
SELECT 
    is_active,
    COUNT(*) as count
FROM treatment_addon_associations 
GROUP BY is_active;

RAISE NOTICE 'Script completed successfully. The is_active column has been safely added to treatment_addon_associations table.';
