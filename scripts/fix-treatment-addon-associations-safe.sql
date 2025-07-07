-- Safely add missing is_active column to existing treatment_addon_associations table
-- This script will not create duplicates or lose existing data

DO $$
DECLARE
    rec RECORD;
BEGIN
    RAISE NOTICE '=== SAFELY FIXING TREATMENT ADDON ASSOCIATIONS TABLE ===';
    
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addon_associations' 
        AND column_name = 'is_active'
    ) THEN
        RAISE NOTICE '📝 Adding is_active column...';
        ALTER TABLE treatment_addon_associations 
        ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
        
        -- Update all existing rows to be active
        UPDATE treatment_addon_associations SET is_active = true;
        
        RAISE NOTICE '✅ Added is_active column and set all existing associations to active';
    ELSE
        RAISE NOTICE '✅ is_active column already exists';
    END IF;
    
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
        RAISE NOTICE '📝 Adding is_active index...';
        CREATE INDEX idx_treatment_addon_associations_active 
        ON treatment_addon_associations(is_active) 
        WHERE is_active = true;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE tablename = 'treatment_addon_associations' 
        AND indexname = 'idx_treatment_addon_associations_treatment_active'
    ) THEN
        RAISE NOTICE '📝 Adding treatment_id + is_active index...';
        CREATE INDEX idx_treatment_addon_associations_treatment_active 
        ON treatment_addon_associations(treatment_id, is_active) 
        WHERE is_active = true;
    END IF;
    
    -- Create or replace the updated_at trigger function
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
    END;
    $$ language 'plpgsql';
    
    -- Add updated_at trigger if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.triggers 
        WHERE trigger_name = 'update_treatment_addon_associations_updated_at'
        AND event_object_table = 'treatment_addon_associations'
    ) THEN
        RAISE NOTICE '📝 Adding updated_at trigger...';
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
    EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations WHERE is_active = true' INTO rec;
    RAISE NOTICE '✅ Active associations: %', rec.count;
    
    EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations' INTO rec;
    RAISE NOTICE '✅ Total associations: %', rec.count;
    
    RAISE NOTICE '=== SAFE FIX COMPLETE ===';
    RAISE NOTICE 'Your existing data has been preserved and the is_active column has been added!';
END $$;

-- Show the updated structure
SELECT 
    'Updated Structure' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Show sample of updated data
SELECT 
    'Updated Data Sample' as info,
    id,
    treatment_id,
    addon_id,
    is_active,
    created_at,
    updated_at
FROM treatment_addon_associations
ORDER BY created_at DESC
LIMIT 5;
