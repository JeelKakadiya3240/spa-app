-- Add is_active column to treatment_addon_associations table
-- This script will safely add the missing column and set up the table structure

-- Create temporary table to track our progress
CREATE TEMP TABLE IF NOT EXISTS addon_fix_progress (
    step_number INTEGER,
    step_name TEXT,
    status TEXT,
    details TEXT,
    timestamp TIMESTAMP DEFAULT NOW()
);

-- Clear any existing progress
DELETE FROM addon_fix_progress;

DO $$
DECLARE
    rec RECORD;
    table_exists BOOLEAN := FALSE;
    column_exists BOOLEAN := FALSE;
    step_counter INTEGER := 1;
    record_count INTEGER;
BEGIN
    INSERT INTO addon_fix_progress VALUES (step_counter, 'Starting Addon Fix', 'INFO', 'Beginning treatment addon associations fix', NOW());
    
    -- Check if treatment_addon_associations table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'treatment_addon_associations'
    ) INTO table_exists;
    
    IF NOT table_exists THEN
        INSERT INTO addon_fix_progress VALUES (step_counter, 'Creating Table', 'WORKING', 'treatment_addon_associations table does not exist, creating it...', NOW());
        
        -- Create the table with all necessary columns
        CREATE TABLE treatment_addon_associations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
            addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
            is_active BOOLEAN NOT NULL DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(treatment_id, addon_id)
        );
        
        -- Add indexes for performance
        CREATE INDEX idx_treatment_addon_associations_treatment_id ON treatment_addon_associations(treatment_id);
        CREATE INDEX idx_treatment_addon_associations_addon_id ON treatment_addon_associations(addon_id);
        CREATE INDEX idx_treatment_addon_associations_active ON treatment_addon_associations(is_active);
        
        -- Add trigger to update updated_at timestamp
        CREATE OR REPLACE FUNCTION update_treatment_addon_associations_updated_at()
        RETURNS TRIGGER AS $trigger$
        BEGIN
            NEW.updated_at = NOW();
            RETURN NEW;
        END;
        $trigger$ LANGUAGE plpgsql;
        
        CREATE TRIGGER trigger_update_treatment_addon_associations_updated_at
            BEFORE UPDATE ON treatment_addon_associations
            FOR EACH ROW
            EXECUTE FUNCTION update_treatment_addon_associations_updated_at();
        
        INSERT INTO addon_fix_progress VALUES (step_counter, 'Table Created', 'SUCCESS', 'Created treatment_addon_associations table with indexes and triggers', NOW());
        
    ELSE
        INSERT INTO addon_fix_progress VALUES (step_counter, 'Table Check', 'INFO', 'treatment_addon_associations table already exists', NOW());
        
        -- Check if is_active column exists
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'treatment_addon_associations' AND column_name = 'is_active'
        ) INTO column_exists;
        
        IF NOT column_exists THEN
            INSERT INTO addon_fix_progress VALUES (step_counter, 'Adding Column', 'WORKING', 'Adding is_active column to existing table...', NOW());
            
            -- Add the is_active column
            ALTER TABLE treatment_addon_associations 
            ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
            
            -- Add index for the new column
            CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active ON treatment_addon_associations(is_active);
            
            -- Set all existing records to active
            UPDATE treatment_addon_associations SET is_active = true WHERE is_active IS NULL;
            
            INSERT INTO addon_fix_progress VALUES (step_counter, 'Column Added', 'SUCCESS', 'Added is_active column and set all existing records to active', NOW());
            
        ELSE
            INSERT INTO addon_fix_progress VALUES (step_counter, 'Column Check', 'INFO', 'is_active column already exists', NOW());
        END IF;
    END IF;
    
    step_counter := step_counter + 1;
    
    -- Check current data in the table
    SELECT COUNT(*) INTO record_count FROM treatment_addon_associations;
    INSERT INTO addon_fix_progress VALUES (step_counter, 'Data Analysis', 'INFO', 
        'Current records in treatment_addon_associations: ' || record_count::TEXT, NOW());
    
    IF record_count = 0 THEN
        INSERT INTO addon_fix_progress VALUES (step_counter, 'Sample Data', 'WORKING', 'No data found. Creating sample associations...', NOW());
        
        -- Create sample associations between treatments and addons
        DECLARE
            treatment_count INTEGER;
            addon_count INTEGER;
            associations_created INTEGER := 0;
        BEGIN
            SELECT COUNT(*) INTO treatment_count FROM treatments WHERE is_active = true;
            SELECT COUNT(*) INTO addon_count FROM treatment_addons WHERE is_active = true;
            
            INSERT INTO addon_fix_progress VALUES (step_counter, 'Available Data', 'INFO', 
                'Found ' || treatment_count::TEXT || ' active treatments and ' || addon_count::TEXT || ' active addons', NOW());
            
            IF treatment_count > 0 AND addon_count > 0 THEN
                -- Create associations for each treatment with compatible addons
                FOR rec IN 
                    SELECT t.id as treatment_id, ta.id as addon_id
                    FROM treatments t
                    CROSS JOIN treatment_addons ta
                    WHERE t.is_active = true 
                    AND ta.is_active = true
                    -- Limit to reasonable associations (not every treatment with every addon)
                    AND (
                        -- Associate facial treatments with facial addons
                        (LOWER(t.name) LIKE '%facial%' AND LOWER(ta.name) LIKE '%facial%') OR
                        -- Associate massage treatments with massage addons
                        (LOWER(t.name) LIKE '%massage%' AND LOWER(ta.name) LIKE '%massage%') OR
                        -- Associate general addons with all treatments
                        (LOWER(ta.name) LIKE '%consultation%' OR LOWER(ta.name) LIKE '%aftercare%') OR
                        -- Create some random associations for demonstration
                        (RANDOM() < 0.3) -- 30% chance for random association
                    )
                    LIMIT 50 -- Limit to prevent too many associations
                LOOP
                    INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_active)
                    VALUES (rec.treatment_id, rec.addon_id, true)
                    ON CONFLICT (treatment_id, addon_id) DO NOTHING;
                    
                    associations_created := associations_created + 1;
                END LOOP;
                
                INSERT INTO addon_fix_progress VALUES (step_counter, 'Sample Data Created', 'SUCCESS', 
                    'Created ' || associations_created::TEXT || ' sample treatment-addon associations', NOW());
            ELSE
                INSERT INTO addon_fix_progress VALUES (step_counter, 'Sample Data Skipped', 'WARNING', 
                    'Cannot create sample data - need active treatments and addons first', NOW());
            END IF;
        END;
    ELSE
        -- Analyze existing data
        DECLARE
            active_count INTEGER;
            inactive_count INTEGER;
        BEGIN
            SELECT COUNT(*) INTO active_count FROM treatment_addon_associations WHERE is_active = true;
            SELECT COUNT(*) INTO inactive_count FROM treatment_addon_associations WHERE is_active = false;
            
            INSERT INTO addon_fix_progress VALUES (step_counter, 'Data Breakdown', 'INFO', 
                'Active associations: ' || active_count::TEXT || ', Inactive: ' || inactive_count::TEXT, NOW());
        END;
    END IF;
    
    step_counter := step_counter + 1;
    
    -- Create helper functions for addon management
    INSERT INTO addon_fix_progress VALUES (step_counter, 'Function Creation', 'WORKING', 'Creating helper functions...', NOW());
    
    -- Drop existing functions first to avoid conflicts
    DROP FUNCTION IF EXISTS get_treatment_addons(UUID);
    DROP FUNCTION IF EXISTS get_addon_treatments(UUID);
    
    -- Function to get treatment addons
    CREATE OR REPLACE FUNCTION get_treatment_addons(target_treatment_id UUID)
    RETURNS TABLE (
        addon_id UUID,
        addon_name TEXT,
        addon_description TEXT,
        addon_price DECIMAL,
        is_active BOOLEAN,
        association_active BOOLEAN
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            ta.id,
            ta.name::TEXT,
            ta.description::TEXT,
            ta.price,
            ta.is_active,
            taa.is_active as association_active
        FROM treatment_addons ta
        JOIN treatment_addon_associations taa ON ta.id = taa.addon_id
        WHERE taa.treatment_id = target_treatment_id
        ORDER BY ta.name;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    -- Function to get addon treatments
    CREATE OR REPLACE FUNCTION get_addon_treatments(target_addon_id UUID)
    RETURNS TABLE (
        treatment_id UUID,
        treatment_name TEXT,
        treatment_description TEXT,
        treatment_price DECIMAL,
        is_active BOOLEAN,
        association_active BOOLEAN
    ) AS $func$
    BEGIN
        RETURN QUERY
        SELECT 
            t.id,
            t.name::TEXT,
            t.description::TEXT,
            t.base_price,
            t.is_active,
            taa.is_active as association_active
        FROM treatments t
        JOIN treatment_addon_associations taa ON t.id = taa.treatment_id
        WHERE taa.addon_id = target_addon_id
        ORDER BY t.name;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    
    INSERT INTO addon_fix_progress VALUES (step_counter, 'Functions Created', 'SUCCESS', 
        'Created get_treatment_addons and get_addon_treatments functions', NOW());
    
    step_counter := step_counter + 1;
    
    -- Final verification
    SELECT COUNT(*) INTO record_count FROM treatment_addon_associations;
    INSERT INTO addon_fix_progress VALUES (step_counter, 'Final Verification', 'SUCCESS', 
        'Total associations in database: ' || record_count::TEXT, NOW());
    
END $$;

-- Display the fix progress
SELECT 
    step_number as "Step",
    step_name as "Action",
    status as "Status",
    details as "Details",
    timestamp as "Time"
FROM addon_fix_progress 
ORDER BY step_number, timestamp;

-- Show current table structure
SELECT 
    'TABLE STRUCTURE' as "Info Type",
    column_name as "Column",
    data_type as "Type",
    is_nullable as "Nullable",
    column_default as "Default"
FROM information_schema.columns 
WHERE table_name = 'treatment_addon_associations'
ORDER BY ordinal_position;

-- Show summary statistics
SELECT 
    'SUMMARY STATISTICS' as "Summary",
    COUNT(*) as "Total Associations",
    COUNT(CASE WHEN is_active THEN 1 END) as "Active Associations",
    COUNT(CASE WHEN NOT is_active THEN 1 END) as "Inactive Associations",
    COUNT(DISTINCT treatment_id) as "Treatments with Addons",
    COUNT(DISTINCT addon_id) as "Addons in Use"
FROM treatment_addon_associations;

-- Show sample associations if any exist
SELECT 
    'SAMPLE ASSOCIATIONS' as "Type",
    t.name as "Treatment",
    ta.name as "Addon",
    taa.is_active as "Association Active",
    taa.created_at as "Created"
FROM treatment_addon_associations taa
JOIN treatments t ON taa.treatment_id = t.id
JOIN treatment_addons ta ON taa.addon_id = ta.id
ORDER BY taa.created_at DESC
LIMIT 10;

-- Test the functions if we have data
SELECT 
    'FUNCTION TEST' as "Test Type",
    t.name as "Treatment",
    COUNT(addons.addon_id) as "Associated Addons"
FROM treatments t
LEFT JOIN LATERAL get_treatment_addons(t.id) as addons ON true
WHERE t.is_active = true
GROUP BY t.id, t.name
HAVING COUNT(addons.addon_id) > 0
ORDER BY t.name
LIMIT 5;

-- Show treatments that need addon associations
SELECT 
    'TREATMENTS WITHOUT ADDONS' as "Analysis",
    t.name as "Treatment Name",
    t.base_price as "Base Price",
    'Needs addon associations' as "Status"
FROM treatments t
WHERE t.is_active = true
AND NOT EXISTS (
    SELECT 1 FROM treatment_addon_associations taa 
    WHERE taa.treatment_id = t.id AND taa.is_active = true
)
ORDER BY t.name
LIMIT 10;

-- Show addons that aren't associated with any treatments
SELECT 
    'UNUSED ADDONS' as "Analysis",
    ta.name as "Addon Name",
    ta.price as "Price",
    'Available for association' as "Status"
FROM treatment_addons ta
WHERE ta.is_active = true
AND NOT EXISTS (
    SELECT 1 FROM treatment_addon_associations taa 
    WHERE taa.addon_id = ta.id AND taa.is_active = true
)
ORDER BY ta.name
LIMIT 10;

-- Clean up
DROP TABLE addon_fix_progress;
