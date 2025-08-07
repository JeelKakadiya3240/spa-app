-- Fix treatments table schema to match the application expectations
-- This script will add missing columns and ensure proper structure

-- First, let's check if the treatments table exists and what columns it has
DO $$
BEGIN
    -- Add category_id column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'category_id'
    ) THEN
        ALTER TABLE treatments ADD COLUMN category_id UUID REFERENCES treatment_categories(id);
        RAISE NOTICE 'Added category_id column to treatments table';
    END IF;

    -- Add requires_consent column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'requires_consent'
    ) THEN
        ALTER TABLE treatments ADD COLUMN requires_consent BOOLEAN DEFAULT FALSE;
        RAISE NOTICE 'Added requires_consent column to treatments table';
    END IF;

    -- Add consent_text column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'consent_text'
    ) THEN
        ALTER TABLE treatments ADD COLUMN consent_text TEXT DEFAULT '';
        RAISE NOTICE 'Added consent_text column to treatments table';
    END IF;

    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE treatments ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
        RAISE NOTICE 'Added is_active column to treatments table';
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'created_at'
    ) THEN
        ALTER TABLE treatments ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added created_at column to treatments table';
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatments' AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE treatments ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added updated_at column to treatments table';
    END IF;

END $$;

-- Create treatment_categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories if the table is empty
INSERT INTO treatment_categories (name, description, color, is_active)
SELECT * FROM (VALUES
    ('Massage', 'Various massage treatments', '#3B82F6', TRUE),
    ('Facial', 'Facial treatments and skincare', '#10B981', TRUE),
    ('Body Treatment', 'Body wraps and scrubs', '#F59E0B', TRUE),
    ('Wellness', 'Wellness and relaxation services', '#8B5CF6', TRUE),
    ('Beauty', 'Beauty enhancement services', '#EC4899', TRUE)
) AS v(name, description, color, is_active)
WHERE NOT EXISTS (SELECT 1 FROM treatment_categories);

-- Create or recreate the treatments table with proper structure if it doesn't exist
CREATE TABLE IF NOT EXISTS treatments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT DEFAULT '',
    base_price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL, -- duration in minutes
    category_id UUID REFERENCES treatment_categories(id),
    is_active BOOLEAN DEFAULT TRUE,
    requires_consent BOOLEAN DEFAULT FALSE,
    consent_text TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert sample treatments if the table is empty
INSERT INTO treatments (name, description, base_price, duration, category_id, is_active, requires_consent, consent_text)
SELECT 
    v.name, 
    v.description, 
    v.base_price, 
    v.duration, 
    tc.id, 
    v.is_active, 
    v.requires_consent, 
    v.consent_text
FROM (VALUES
    ('Swedish Massage', 'Relaxing full body massage with gentle pressure', 120.00, 60, 'Massage', TRUE, FALSE, ''),
    ('Deep Tissue Massage', 'Therapeutic massage targeting muscle tension', 150.00, 90, 'Massage', TRUE, TRUE, 'This treatment may cause some discomfort. Please inform your therapist if you experience any pain.'),
    ('Hot Stone Massage', 'Relaxing massage using heated volcanic stones', 140.00, 75, 'Massage', TRUE, FALSE, ''),
    ('European Facial', 'Classic European facial with cleansing and moisturizing', 95.00, 75, 'Facial', TRUE, FALSE, ''),
    ('Anti-Aging Facial', 'Advanced facial treatment for mature skin', 125.00, 90, 'Facial', TRUE, FALSE, ''),
    ('Microdermabrasion', 'Exfoliating treatment for skin renewal', 110.00, 45, 'Facial', TRUE, TRUE, 'This treatment involves skin exfoliation. Please inform us of any skin sensitivities.'),
    ('Body Wrap', 'Detoxifying body wrap with natural ingredients', 95.00, 60, 'Body Treatment', TRUE, FALSE, ''),
    ('Salt Scrub', 'Exfoliating salt scrub for smooth skin', 85.00, 45, 'Body Treatment', TRUE, FALSE, ''),
    ('Aromatherapy Session', 'Relaxing aromatherapy experience', 75.00, 30, 'Wellness', TRUE, FALSE, ''),
    ('Reflexology', 'Therapeutic foot massage and pressure point therapy', 80.00, 45, 'Wellness', TRUE, FALSE, '')
) AS v(name, description, base_price, duration, category_name, is_active, requires_consent, consent_text)
JOIN treatment_categories tc ON tc.name = v.category_name
WHERE NOT EXISTS (SELECT 1 FROM treatments);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatments_category_id ON treatments(category_id);
CREATE INDEX IF NOT EXISTS idx_treatments_is_active ON treatments(is_active);
CREATE INDEX IF NOT EXISTS idx_treatments_name ON treatments(name);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_is_active ON treatment_categories(is_active);

-- Update any existing treatments to have proper timestamps if they're null
UPDATE treatments 
SET 
    created_at = COALESCE(created_at, NOW()),
    updated_at = COALESCE(updated_at, NOW())
WHERE created_at IS NULL OR updated_at IS NULL;

-- Create a trigger to automatically update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply the trigger to treatments table
DROP TRIGGER IF EXISTS update_treatments_updated_at ON treatments;
CREATE TRIGGER update_treatments_updated_at
    BEFORE UPDATE ON treatments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Apply the trigger to treatment_categories table
DROP TRIGGER IF EXISTS update_treatment_categories_updated_at ON treatment_categories;
CREATE TRIGGER update_treatment_categories_updated_at
    BEFORE UPDATE ON treatment_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Grant necessary permissions (adjust as needed for your setup)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON treatments TO your_app_user;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON treatment_categories TO your_app_user;

-- Display final table structure for verification
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('treatments', 'treatment_categories')
ORDER BY table_name, ordinal_position;

-- Display sample data
SELECT 'Treatments count:' as info, COUNT(*)::text as value FROM treatments
UNION ALL
SELECT 'Categories count:' as info, COUNT(*)::text as value FROM treatment_categories
UNION ALL
SELECT 'Active treatments:' as info, COUNT(*)::text as value FROM treatments WHERE is_active = TRUE;
