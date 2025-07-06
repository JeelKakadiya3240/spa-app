-- Clean up treatment_addons table - keep only essential columns
-- This script handles existing RLS policies properly

-- First, let's see what we're working with
SELECT 'Before cleanup - Current columns:' as info;
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'treatment_addons' AND table_schema = 'public'
ORDER BY ordinal_position;

-- Start transaction for safety
BEGIN;

-- STEP 1: Drop all existing RLS policies first to avoid conflicts
DO $$
DECLARE
    policy_record RECORD;
BEGIN
    FOR policy_record IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'treatment_addons' AND schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON treatment_addons', policy_record.policyname);
        RAISE NOTICE 'Dropped policy: %', policy_record.policyname;
    END LOOP;
END $$;

-- STEP 2: Add missing essential columns if they don't exist
DO $$
BEGIN
    -- Add id column if missing (should be primary key)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'id') THEN
        ALTER TABLE treatment_addons ADD COLUMN id UUID PRIMARY KEY DEFAULT gen_random_uuid();
        RAISE NOTICE 'Added id column';
    END IF;

    -- Add name column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'name') THEN
        ALTER TABLE treatment_addons ADD COLUMN name VARCHAR(255) NOT NULL DEFAULT 'Unnamed Addon';
        RAISE NOTICE 'Added name column';
    END IF;

    -- Add description column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'description') THEN
        ALTER TABLE treatment_addons ADD COLUMN description TEXT;
        RAISE NOTICE 'Added description column';
    END IF;

    -- Add duration column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'duration') THEN
        ALTER TABLE treatment_addons ADD COLUMN duration INTEGER NOT NULL DEFAULT 0;
        RAISE NOTICE 'Added duration column';
    END IF;

    -- Add base_price column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'base_price') THEN
        ALTER TABLE treatment_addons ADD COLUMN base_price DECIMAL(10,2) NOT NULL DEFAULT 0.00;
        RAISE NOTICE 'Added base_price column';
    END IF;

    -- Add treatment_id column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'treatment_id') THEN
        ALTER TABLE treatment_addons ADD COLUMN treatment_id UUID REFERENCES treatments(id) ON DELETE SET NULL;
        RAISE NOTICE 'Added treatment_id column';
    END IF;

    -- Add is_active column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'is_active') THEN
        ALTER TABLE treatment_addons ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        RAISE NOTICE 'Added is_active column';
    END IF;

    -- Add created_at column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'created_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added created_at column';
    END IF;

    -- Add updated_at column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'updated_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added updated_at column';
    END IF;
END $$;

-- STEP 3: Now remove any columns that are NOT in our essential list
DO $$
DECLARE
    col_name TEXT;
    essential_columns TEXT[] := ARRAY['id', 'name', 'description', 'duration', 'base_price', 'treatment_id', 'is_active', 'created_at', 'updated_at'];
BEGIN
    -- Loop through all columns and drop the ones not in our essential list
    FOR col_name IN 
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
            AND table_schema = 'public'
            AND column_name != ALL(essential_columns)
    LOOP
        EXECUTE format('ALTER TABLE treatment_addons DROP COLUMN IF EXISTS %I CASCADE', col_name);
        RAISE NOTICE 'Dropped column: %', col_name;
    END LOOP;
END $$;

-- STEP 4: Fix column types and constraints (now that policies are gone)
DO $$
BEGIN
    -- Ensure name is VARCHAR(255) and NOT NULL
    BEGIN
        ALTER TABLE treatment_addons ALTER COLUMN name TYPE VARCHAR(255);
        ALTER TABLE treatment_addons ALTER COLUMN name SET NOT NULL;
        RAISE NOTICE 'Fixed name column type and constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not modify name column: %', SQLERRM;
    END;
    
    -- Ensure duration is INTEGER and NOT NULL with default 0
    BEGIN
        ALTER TABLE treatment_addons ALTER COLUMN duration TYPE INTEGER;
        ALTER TABLE treatment_addons ALTER COLUMN duration SET NOT NULL;
        ALTER TABLE treatment_addons ALTER COLUMN duration SET DEFAULT 0;
        RAISE NOTICE 'Fixed duration column type and constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not modify duration column: %', SQLERRM;
    END;
    
    -- Ensure base_price is DECIMAL(10,2) and NOT NULL with default 0.00
    BEGIN
        ALTER TABLE treatment_addons ALTER COLUMN base_price TYPE DECIMAL(10,2);
        ALTER TABLE treatment_addons ALTER COLUMN base_price SET NOT NULL;
        ALTER TABLE treatment_addons ALTER COLUMN base_price SET DEFAULT 0.00;
        RAISE NOTICE 'Fixed base_price column type and constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not modify base_price column: %', SQLERRM;
    END;
    
    -- Ensure is_active is BOOLEAN and NOT NULL with default true
    BEGIN
        ALTER TABLE treatment_addons ALTER COLUMN is_active TYPE BOOLEAN;
        ALTER TABLE treatment_addons ALTER COLUMN is_active SET NOT NULL;
        ALTER TABLE treatment_addons ALTER COLUMN is_active SET DEFAULT true;
        RAISE NOTICE 'Fixed is_active column type and constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not modify is_active column: %', SQLERRM;
    END;
END $$;

-- STEP 5: Create proper indexes
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON treatment_addons(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_name ON treatment_addons(name);

-- STEP 6: Ensure RLS is enabled
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;

-- STEP 7: Create new, clean RLS policies
CREATE POLICY "Enable read access for all users" ON treatment_addons
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON treatment_addons
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users only" ON treatment_addons
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Enable delete for authenticated users only" ON treatment_addons
    FOR DELETE USING (auth.role() = 'authenticated');

-- STEP 8: Update any NULL values to proper defaults
UPDATE treatment_addons SET 
    name = 'Unnamed Addon' WHERE name IS NULL OR name = '';

UPDATE treatment_addons SET 
    duration = 0 WHERE duration IS NULL;

UPDATE treatment_addons SET 
    base_price = 0.00 WHERE base_price IS NULL;

UPDATE treatment_addons SET 
    is_active = true WHERE is_active IS NULL;

UPDATE treatment_addons SET 
    created_at = NOW() WHERE created_at IS NULL;

UPDATE treatment_addons SET 
    updated_at = NOW() WHERE updated_at IS NULL;

-- Show final structure
SELECT 'After cleanup - Final columns:' as info;
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show data summary
SELECT 
    'Final data summary:' as info,
    COUNT(*) as total_records,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_records
FROM treatment_addons;

-- Show new policies
SELECT 'New RLS Policies:' as info;
SELECT policyname, cmd FROM pg_policies 
WHERE tablename = 'treatment_addons' AND schemaname = 'public';

-- Commit the changes
COMMIT;

SELECT 'Treatment addons table cleanup completed successfully!' as result;
