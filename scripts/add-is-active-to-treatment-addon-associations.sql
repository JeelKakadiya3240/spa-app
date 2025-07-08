-- Safely add is_active column to treatment_addon_associations table
-- This script will only make changes if needed and safe to do so

DO $$
DECLARE
    table_exists boolean := false;
    column_exists boolean := false;
    row_count integer := 0;
BEGIN
    -- Check if treatment_addon_associations table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'treatment_addon_associations'
    ) INTO table_exists;
    
    IF NOT table_exists THEN
        RAISE EXCEPTION 'Table treatment_addon_associations does not exist. Please create it first.';
    END IF;
    
    -- Check if is_active column already exists
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'treatment_addon_associations'
        AND column_name = 'is_active'
    ) INTO column_exists;
    
    IF column_exists THEN
        RAISE NOTICE 'Column is_active already exists in treatment_addon_associations table.';
        RAISE NOTICE 'No changes needed.';
        RETURN;
    END IF;
    
    -- Get current row count
    EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations' INTO row_count;
    
    RAISE NOTICE 'Adding is_active column to treatment_addon_associations table...';
    RAISE NOTICE 'Current row count: %', row_count;
    
    -- Add the is_active column with default value TRUE
    ALTER TABLE treatment_addon_associations 
    ADD COLUMN is_active boolean DEFAULT true;
    
    RAISE NOTICE 'Successfully added is_active column with default value TRUE.';
    
    -- Update any existing NULL values to TRUE (shouldn't be any with DEFAULT, but just in case)
    UPDATE treatment_addon_associations 
    SET is_active = true 
    WHERE is_active IS NULL;
    
    -- Add NOT NULL constraint
    ALTER TABLE treatment_addon_associations 
    ALTER COLUMN is_active SET NOT NULL;
    
    RAISE NOTICE 'Successfully set NOT NULL constraint on is_active column.';
    
    -- Verify the changes
    EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations WHERE is_active = true' INTO row_count;
    RAISE NOTICE 'Verification: % rows have is_active = true', row_count;
    
    EXECUTE 'SELECT COUNT(*) FROM treatment_addon_associations WHERE is_active IS NULL' INTO row_count;
    RAISE NOTICE 'Verification: % rows have is_active = NULL (should be 0)', row_count;
    
    RAISE NOTICE 'Column is_active successfully added to treatment_addon_associations table!';
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Error adding is_active column: %', SQLERRM;
END $$;
