-- Fix treatment schema to work with existing multi-location architecture
-- This script works with your existing location_treatments and location_addons tables

-- Fix treatments table structure
DO $$ 
BEGIN
    -- Check if we need to rename price to base_price
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'treatments' AND column_name = 'price') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'treatments' AND column_name = 'base_price') THEN
        ALTER TABLE treatments RENAME COLUMN price TO base_price;
    END IF;
    
    -- Add base_price column if it doesn't exist at all
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'base_price') THEN
        ALTER TABLE treatments ADD COLUMN base_price DECIMAL(10,2) DEFAULT 0;
    END IF;
    
    -- Add duration column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'duration') THEN
        ALTER TABLE treatments ADD COLUMN duration INTEGER DEFAULT 60;
    END IF;
    
    -- Add treatment_categories column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'treatment_categories') THEN
        ALTER TABLE treatments ADD COLUMN treatment_categories UUID REFERENCES treatment_categories(id);
    END IF;
    
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'is_active') THEN
        ALTER TABLE treatments ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;
    
    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'created_at') THEN
        ALTER TABLE treatments ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatments' AND column_name = 'updated_at') THEN
        ALTER TABLE treatments ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Fix treatment_addons table structure
DO $$ 
BEGIN
    -- Check if we need to rename price to base_price
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'treatment_addons' AND column_name = 'price') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'treatment_addons' AND column_name = 'base_price') THEN
        ALTER TABLE treatment_addons RENAME COLUMN price TO base_price;
    END IF;
    
    -- Add base_price column if it doesn't exist at all
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'base_price') THEN
        ALTER TABLE treatment_addons ADD COLUMN base_price DECIMAL(10,2) DEFAULT 0;
    END IF;
    
    -- Add duration column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'duration') THEN
        ALTER TABLE treatment_addons ADD COLUMN duration INTEGER DEFAULT 0;
    END IF;
    
    -- Add treatment_categories column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'treatment_categories') THEN
        ALTER TABLE treatment_addons ADD COLUMN treatment_categories UUID REFERENCES treatment_categories(id);
    END IF;
    
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'is_active') THEN
        ALTER TABLE treatment_addons ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;
    
    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'created_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_addons' AND column_name = 'updated_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Ensure treatment_categories table has all required columns
DO $$ 
BEGIN
    -- Add color column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'color') THEN
        ALTER TABLE treatment_categories ADD COLUMN color VARCHAR(7) DEFAULT '#3B82F6';
    END IF;
    
    -- Add icon column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'icon') THEN
        ALTER TABLE treatment_categories ADD COLUMN icon VARCHAR(50) DEFAULT '✨';
    END IF;
    
    -- Add display_order column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'display_order') THEN
        ALTER TABLE treatment_categories ADD COLUMN display_order INTEGER DEFAULT 0;
    END IF;

    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'is_active') THEN
        ALTER TABLE treatment_categories ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'created_at') THEN
        ALTER TABLE treatment_categories ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'treatment_categories' AND column_name = 'updated_at') THEN
        ALTER TABLE treatment_categories ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Ensure location_treatments table exists with correct structure
CREATE TABLE IF NOT EXISTS location_treatments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    custom_price DECIMAL(10,2),
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(location_id, treatment_id)
);

-- Ensure location_addons table exists with correct structure
CREATE TABLE IF NOT EXISTS location_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    custom_price DECIMAL(10,2),
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(location_id, addon_id)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_location_treatments_location ON location_treatments(location_id);
CREATE INDEX IF NOT EXISTS idx_location_treatments_treatment ON location_treatments(treatment_id);
CREATE INDEX IF NOT EXISTS idx_location_addons_location ON location_addons(location_id);
CREATE INDEX IF NOT EXISTS idx_location_addons_addon ON location_addons(addon_id);
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_category ON treatment_addons(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatments_active ON treatments(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_active ON treatment_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_display_order ON treatment_categories(display_order);

-- Create RPC function for category usage statistics
CREATE OR REPLACE FUNCTION get_categories_with_usage()
RETURNS TABLE (
    id UUID,
    name TEXT,
    description TEXT,
    color TEXT,
    icon TEXT,
    display_order INTEGER,
    is_active BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    treatment_count BIGINT,
    addon_count BIGINT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        tc.id,
        tc.name,
        tc.description,
        tc.color,
        tc.icon,
        tc.display_order,
        tc.is_active,
        tc.created_at,
        tc.updated_at,
        COALESCE(t_count.count, 0) as treatment_count,
        COALESCE(a_count.count, 0) as addon_count
    FROM treatment_categories tc
    LEFT JOIN (
        SELECT treatment_categories, COUNT(*) as count
        FROM treatments 
        WHERE is_active = true
        GROUP BY treatment_categories
    ) t_count ON tc.id::text = t_count.treatment_categories
    LEFT JOIN (
        SELECT treatment_categories, COUNT(*) as count
        FROM treatment_addons 
        WHERE is_active = true
        GROUP BY treatment_categories
    ) a_count ON tc.id::text = a_count.treatment_categories
    WHERE tc.is_active = true
    ORDER BY tc.display_order, tc.name;
END;
$$;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION get_categories_with_usage() TO authenticated;
GRANT EXECUTE ON FUNCTION get_categories_with_usage() TO anon;

-- Enable RLS on location tables if not already enabled
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_addons ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for location_treatments
DROP POLICY IF EXISTS "Users can view location treatments for their locations" ON location_treatments;
CREATE POLICY "Users can view location treatments for their locations" ON location_treatments
    FOR SELECT USING (
        location_id IN (
            SELECT location_id FROM user_location_assignments 
            WHERE user_id = auth.uid()
        )
        OR 
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

DROP POLICY IF EXISTS "Admins can manage location treatments" ON location_treatments;
CREATE POLICY "Admins can manage location treatments" ON location_treatments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create RLS policies for location_addons
DROP POLICY IF EXISTS "Users can view location addons for their locations" ON location_addons;
CREATE POLICY "Users can view location addons for their locations" ON location_addons
    FOR SELECT USING (
        location_id IN (
            SELECT location_id FROM user_location_assignments 
            WHERE user_id = auth.uid()
        )
        OR 
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

DROP POLICY IF EXISTS "Admins can manage location addons" ON location_addons;
CREATE POLICY "Admins can manage location addons" ON location_addons
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Update any existing null values
UPDATE treatments SET base_price = 0 WHERE base_price IS NULL;
UPDATE treatment_addons SET base_price = 0 WHERE base_price IS NULL;
UPDATE treatment_categories SET color = '#3B82F6' WHERE color IS NULL;
UPDATE treatment_categories SET icon = '✨' WHERE icon IS NULL;
UPDATE treatment_categories SET display_order = 0 WHERE display_order IS NULL;
UPDATE treatment_categories SET is_active = true WHERE is_active IS NULL;

-- Create default categories if they don't exist
DO $$
DECLARE
    facial_category_id UUID;
    body_category_id UUID;
    laser_category_id UUID;
    injectable_category_id UUID;
    peels_category_id UUID;
    wellness_category_id UUID;
BEGIN
    -- Create categories if they don't exist
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Facial Treatments') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Facial Treatments', 'Professional facial treatments for skin health and beauty', '#FF6B6B', '✨', true, 1, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Body Treatments') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Body Treatments', 'Full body treatments and massage therapy', '#4ECDC4', '💆', true, 2, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Laser Treatments') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Laser Treatments', 'Advanced laser therapy and light treatments', '#45B7D1', '⚡', true, 3, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Injectable Treatments') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Injectable Treatments', 'Botox, fillers, and other injectable services', '#96CEB4', '💉', true, 4, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Chemical Peels') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Chemical Peels', 'Professional chemical peels and skin resurfacing', '#FFEAA7', '🧴', true, 5, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Wellness') THEN
        INSERT INTO treatment_categories (id, name, description, color, icon, is_active, display_order, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Wellness', 'Holistic wellness and health treatments', '#DDA0DD', '🌿', true, 6, NOW(), NOW());
    END IF;
END $$;

COMMIT;
