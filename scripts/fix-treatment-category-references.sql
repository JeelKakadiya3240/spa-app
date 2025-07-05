-- Fix treatment category column references
-- This script migrates from the old 'category' column to the new 'treatment_categories' column

-- First, let's check if we need to migrate data from old category column
DO $$
BEGIN
    -- Check if old category column exists in treatments table
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'category'
    ) THEN
        -- Create a temporary mapping for existing categories
        INSERT INTO treatment_categories (name, color, is_active)
        SELECT DISTINCT 
            category as name,
            '#' || LPAD(TO_HEX((RANDOM() * 16777215)::INTEGER), 6, '0') as color,
            true as is_active
        FROM treatments 
        WHERE category IS NOT NULL 
        AND category != ''
        AND NOT EXISTS (
            SELECT 1 FROM treatment_categories tc WHERE tc.name = treatments.category
        );

        -- Update treatments to use treatment_categories foreign key
        UPDATE treatments 
        SET treatment_categories = tc.id
        FROM treatment_categories tc
        WHERE treatments.category = tc.name
        AND treatments.treatment_categories IS NULL;

        -- Drop the old category column
        ALTER TABLE treatments DROP COLUMN IF EXISTS category;
        
        RAISE NOTICE 'Migrated treatments category data successfully';
    END IF;

    -- Check if old category column exists in treatment_addons table
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' AND column_name = 'category'
    ) THEN
        -- Create categories for addons if they don't exist
        INSERT INTO treatment_categories (name, color, is_active)
        SELECT DISTINCT 
            category as name,
            '#' || LPAD(TO_HEX((RANDOM() * 16777215)::INTEGER), 6, '0') as color,
            true as is_active
        FROM treatment_addons 
        WHERE category IS NOT NULL 
        AND category != ''
        AND NOT EXISTS (
            SELECT 1 FROM treatment_categories tc WHERE tc.name = treatment_addons.category
        );

        -- Update treatment_addons to use treatment_categories foreign key
        UPDATE treatment_addons 
        SET treatment_categories = tc.id
        FROM treatment_categories tc
        WHERE treatment_addons.category = tc.name
        AND treatment_addons.treatment_categories IS NULL;

        -- Drop the old category column
        ALTER TABLE treatment_addons DROP COLUMN IF EXISTS category;
        
        RAISE NOTICE 'Migrated treatment_addons category data successfully';
    END IF;
END $$;

-- Create some default categories if none exist
INSERT INTO treatment_categories (name, description, color, is_active)
SELECT * FROM (VALUES
    ('Facial Treatments', 'Professional facial and skincare treatments', '#3B82F6', true),
    ('Body Treatments', 'Full body wellness and beauty treatments', '#10B981', true),
    ('Massage Therapy', 'Therapeutic and relaxation massage services', '#8B5CF6', true),
    ('Aesthetic Services', 'Advanced aesthetic and cosmetic procedures', '#F59E0B', true),
    ('Wellness', 'Health and wellness focused treatments', '#EF4444', true)
) AS default_categories(name, description, color, is_active)
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories WHERE is_active = true);

-- Verify the migration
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
