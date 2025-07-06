-- Clean up treatment_addons table - keep only essential columns
-- This script will remove unnecessary columns and ensure proper structure

-- First, let's see what we're working with
SELECT 'Before cleanup - Current columns:' as info;
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'treatment_addons' AND table_schema = 'public'
ORDER BY ordinal_position;

-- Start transaction for safety
BEGIN;

-- Essential columns we want to keep:
-- id, name, description, duration, base_price, treatment_id, is_active, created_at, updated_at

-- Add missing essential columns if they don't exist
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

-- Now remove any columns that are NOT in our essential list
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

-- Fix column types and constraints if needed
DO $$
BEGIN
    -- Ensure name is VARCHAR(255) and NOT NULL
    ALTER TABLE treatment_addons ALTER COLUMN name TYPE VARCHAR(255);
    ALTER TABLE treatment_addons ALTER COLUMN name SET NOT NULL;
    
    -- Ensure duration is INTEGER and NOT NULL with default 0
    ALTER TABLE treatment_addons ALTER COLUMN duration TYPE INTEGER;
    ALTER TABLE treatment_addons ALTER COLUMN duration SET NOT NULL;
    ALTER TABLE treatment_addons ALTER COLUMN duration SET DEFAULT 0;
    
    -- Ensure base_price is DECIMAL(10,2) and NOT NULL with default 0.00
    ALTER TABLE treatment_addons ALTER COLUMN base_price TYPE DECIMAL(10,2);
    ALTER TABLE treatment_addons ALTER COLUMN base_price SET NOT NULL;
    ALTER TABLE treatment_addons ALTER COLUMN base_price SET DEFAULT 0.00;
    
    -- Ensure is_active is BOOLEAN and NOT NULL with default true
    ALTER TABLE treatment_addons ALTER COLUMN is_active TYPE BOOLEAN;
    ALTER TABLE treatment_addons ALTER COLUMN is_active SET NOT NULL;
    ALTER TABLE treatment_addons ALTER COLUMN is_active SET DEFAULT true;
    
    RAISE NOTICE 'Fixed column types and constraints';
END $$;

-- Create proper indexes
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON treatment_addons(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_name ON treatment_addons(name);

-- Ensure RLS is enabled
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;

-- Create/update RLS policies
DROP POLICY IF EXISTS "Enable read access for all users" ON treatment_addons;
CREATE POLICY "Enable read access for all users" ON treatment_addons
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON treatment_addons;
CREATE POLICY "Enable insert for authenticated users only" ON treatment_addons
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for authenticated users only" ON treatment_addons;
CREATE POLICY "Enable update for authenticated users only" ON treatment_addons
    FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable delete for authenticated users only" ON treatment_addons;
CREATE POLICY "Enable delete for authenticated users only" ON treatment_addons
    FOR DELETE USING (auth.role() = 'authenticated');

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

-- Commit the changes
COMMIT;

SELECT 'Treatment addons table cleanup completed successfully!' as result;
