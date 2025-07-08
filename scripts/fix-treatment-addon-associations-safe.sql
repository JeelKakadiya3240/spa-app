-- Safely add missing is_active column to existing treatment_addon_associations table
-- This script will not create duplicates or lose existing data

DO $$
DECLARE
    rec RECORD;
    count_result INTEGER;
BEGIN
    RAISE NOTICE '=== SAFELY FIXING TREATMENT ADDON ASSOCIATIONS TABLE ===';
    
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
    ) THEN
        RAISE NOTICE 'Adding is_active column...';
        ALTER TABLE treatment_addon_associations 
        ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
        
        RAISE NOTICE 'Added is_active column to treatment_addon_associations table';
    ELSE
        RAISE NOTICE 'is_active column already exists in treatment_addon_associations table';
    END IF;
    
    -- Update any existing records to have is_active = true
    UPDATE treatment_addon_associations 
    SET is_active = true 
    WHERE is_active IS NULL;
    
    -- Ensure created_at has proper default if null
    UPDATE treatment_addon_associations 
    SET created_at = NOW() 
    WHERE created_at IS NULL;
    
    -- Ensure updated_at has proper default if null
    UPDATE treatment_addon_associations 
    SET updated_at = NOW() 
    WHERE updated_at IS NULL;
    
    -- Add missing indexes if they don't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE tablename = 'treatment_addon_associations' 
        AND indexname = 'idx_treatment_addon_associations_active'
    ) THEN
        RAISE NOTICE 'Adding is_active index...';
        CREATE INDEX idx_treatment_addon_associations_active 
        ON treatment_addon_associations(is_active) 
        WHERE is_active = true;
    END IF;
    
    -- Add index for better performance
    CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_is_active 
    ON treatment_addon_associations(is_active);
    
    -- Create or replace the updated_at trigger function
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $trigger$
    BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
    END;
    $trigger$ language 'plpgsql';
    
    -- Add updated_at trigger if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.triggers 
        WHERE trigger_name = 'update_treatment_addon_associations_updated_at'
        AND event_object_table = 'treatment_addon_associations'
    ) THEN
        RAISE NOTICE 'Adding updated_at trigger...';
        CREATE TRIGGER update_treatment_addon_associations_updated_at
            BEFORE UPDATE ON treatment_addon_associations
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at_column();
    END IF;
    
    -- Ensure RLS is enabled
    ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;
    
    -- Drop existing policies to recreate them
    DROP POLICY IF EXISTS "treatment_addon_associations_select_policy" ON treatment_addon_associations;
    DROP POLICY IF EXISTS "treatment_addon_associations_insert_policy" ON treatment_addon_associations;
    DROP POLICY IF EXISTS "treatment_addon_associations_update_policy" ON treatment_addon_associations;
    DROP POLICY IF EXISTS "treatment_addon_associations_delete_policy" ON treatment_addon_associations;
    
    -- Create comprehensive RLS policies
    CREATE POLICY "treatment_addon_associations_select_policy" ON treatment_addon_associations
        FOR SELECT USING (true);
    
    CREATE POLICY "treatment_addon_associations_insert_policy" ON treatment_addon_associations
        FOR INSERT WITH CHECK (true);
    
    CREATE POLICY "treatment_addon_associations_update_policy" ON treatment_addon_associations
        FOR UPDATE USING (true);
    
    CREATE POLICY "treatment_addon_associations_delete_policy" ON treatment_addon_associations
        FOR DELETE USING (true);
    
    -- Final verification
    SELECT COUNT(*) INTO count_result FROM treatment_addon_associations WHERE is_active = true;
    RAISE NOTICE 'Active associations: %', count_result;
    
    SELECT COUNT(*) INTO count_result FROM treatment_addon_associations;
    RAISE NOTICE 'Total associations: %', count_result;
    
    RAISE NOTICE '=== SAFE FIX COMPLETE ===';
END $$;

-- Verify the fix
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Show sample data
SELECT COUNT(*) as total_associations,
       COUNT(*) FILTER (WHERE is_active = true) as active_associations,
       COUNT(*) FILTER (WHERE is_active = false) as inactive_associations
FROM treatment_addon_associations;
