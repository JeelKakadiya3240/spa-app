-- Add treatment_categories column to treatments table
-- This script adds a foreign key reference to the treatment_categories table

-- First, let's check if the column already exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'treatments' 
        AND column_name = 'treatment_categories'
    ) THEN
        -- Add the treatment_categories column as a UUID foreign key
        ALTER TABLE treatments 
        ADD COLUMN treatment_categories UUID REFERENCES treatment_categories(id);
        
        -- Create an index for better performance
        CREATE INDEX IF NOT EXISTS idx_treatments_treatment_categories 
        ON treatments(treatment_categories);
        
        RAISE NOTICE 'Added treatment_categories column to treatments table';
    ELSE
        RAISE NOTICE 'treatment_categories column already exists in treatments table';
    END IF;
END $$;

-- Also add treatment_categories column to treatment_addons table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
        AND column_name = 'treatment_categories'
    ) THEN
        -- Add the treatment_categories column as a UUID foreign key
        ALTER TABLE treatment_addons 
        ADD COLUMN treatment_categories UUID REFERENCES treatment_categories(id);
        
        -- Create an index for better performance
        CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_categories 
        ON treatment_addons(treatment_categories);
        
        RAISE NOTICE 'Added treatment_categories column to treatment_addons table';
    ELSE
        RAISE NOTICE 'treatment_categories column already exists in treatment_addons table';
    END IF;
END $$;

-- Insert some default categories if the treatment_categories table is empty
INSERT INTO treatment_categories (id, name, description, is_active)
SELECT 
    gen_random_uuid(),
    category_name,
    'Default category for ' || category_name,
    true
FROM (
    VALUES 
        ('Facial'),
        ('Body Treatment'),
        ('Massage'),
        ('Skincare'),
        ('Anti-Aging'),
        ('Acne Treatment'),
        ('Hydration'),
        ('Exfoliation'),
        ('Enhancement'),
        ('Aftercare'),
        ('Upgrade'),
        ('Add-on')
) AS categories(category_name)
WHERE NOT EXISTS (
    SELECT 1 FROM treatment_categories WHERE name = category_name
);

-- Optional: Update existing treatments to assign them to categories based on their current category field
-- Uncomment the following if you want to migrate existing data:

/*
UPDATE treatments 
SET treatment_categories = tc.id
FROM treatment_categories tc
WHERE treatments.category = tc.name
AND treatments.treatment_categories IS NULL;

UPDATE treatment_addons 
SET treatment_categories = tc.id
FROM treatment_categories tc
WHERE treatment_addons.category = tc.name
AND treatment_addons.treatment_categories IS NULL;
*/

-- Verify the changes
SELECT 
    'treatments' as table_name,
    COUNT(*) as total_records,
    COUNT(treatment_categories) as records_with_category
FROM treatments
UNION ALL
SELECT 
    'treatment_addons' as table_name,
    COUNT(*) as total_records,
    COUNT(treatment_categories) as records_with_category
FROM treatment_addons
UNION ALL
SELECT 
    'treatment_categories' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN is_active THEN 1 END) as active_categories
FROM treatment_categories;
