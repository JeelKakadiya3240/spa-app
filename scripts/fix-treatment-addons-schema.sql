-- Fix treatment addons schema and create sample data
-- This script adds the missing treatment_categories column to treatment_addons table
-- and creates sample addon data with proper relationships

-- First, let's check if the column already exists
DO $$ 
BEGIN
    -- Add treatment_categories column to treatment_addons if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_addons' 
        AND column_name = 'treatment_categories'
    ) THEN
        ALTER TABLE treatment_addons 
        ADD COLUMN treatment_categories UUID REFERENCES treatment_categories(id);
        
        RAISE NOTICE 'Added treatment_categories column to treatment_addons table';
    ELSE
        RAISE NOTICE 'treatment_categories column already exists in treatment_addons table';
    END IF;
END $$;

-- Ensure we have basic categories
INSERT INTO treatment_categories (id, name, color, icon, display_order, is_active)
VALUES 
    ('9b447073-870a-488a-bd07-6dccf429592c', 'General', '#6B7280', 'package', 1, true),
    ('094fe632-ebe2-477c-af2a-226897891f04', 'Wellness', '#10B981', 'heart', 2, true),
    ('a486b453-5f19-4d9b-9ec2-b27e6d2fcbf0', 'Skincare', '#3B82F6', 'sparkles', 3, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    color = EXCLUDED.color,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order,
    is_active = EXCLUDED.is_active;

-- Clear existing addon data to avoid conflicts
DELETE FROM treatment_addons WHERE name IN (
    'Hydrating Mask', 'Eye Treatment Add-on', 'Lymphatic Drainage', 
    'Collagen Boost Serum', 'PRP Enhancement', 'Hot Stone Addition',
    'Recovery Kit', 'Enzyme Booster', 'Aromatherapy Enhancement', 'Home Care System'
);

-- Insert sample treatment addons with proper categories and realistic pricing
INSERT INTO treatment_addons (
    id,
    name, 
    description, 
    duration, 
    base_price, 
    treatment_categories, 
    is_active,
    created_at,
    updated_at
)
SELECT 
    gen_random_uuid(),
    addon_name,
    addon_description,
    addon_duration,
    addon_price,
    addon_category,
    true,
    NOW(),
    NOW()
FROM (
    VALUES 
        ('Hydrating Mask', 'Deep hydration facial mask', 20, 45.00, 'a486b453-5f19-4d9b-9ec2-b27e6d2fcbf0'),
        ('Eye Treatment Add-on', 'Specialized eye area treatment', 15, 35.00, 'a486b453-5f19-4d9b-9ec2-b27e6d2fcbf0'),
        ('Lymphatic Drainage', 'Gentle massage to reduce puffiness', 20, 40.00, '094fe632-ebe2-477c-af2a-226897891f04'),
        ('Collagen Boost Serum', 'Premium anti-aging serum application', 5, 65.00, 'a486b453-5f19-4d9b-9ec2-b27e6d2fcbf0'),
        ('PRP Enhancement', 'Platelet-rich plasma application', 30, 150.00, 'a486b453-5f19-4d9b-9ec2-b27e6d2fcbf0'),
        ('Hot Stone Addition', 'Warm stones for enhanced relaxation', 15, 25.00, '094fe632-ebe2-477c-af2a-226897891f04'),
        ('Recovery Kit', 'Professional aftercare products', 0, 75.00, '9b447073-870a-488a-bd07-6dccf429592c'),
        ('Enzyme Booster', 'Additional enzyme treatment', 10, 30.00, 'a486b453-5f19-4d9b-9ec2-b27e6d2fcbf0'),
        ('Aromatherapy Enhancement', 'Add relaxing essential oils to any treatment', 0, 15.00, '094fe632-ebe2-477c-af2a-226897891f04'),
        ('Home Care System', 'Complete post-treatment skincare regimen', 0, 85.00, '9b447073-870a-488a-bd07-6dccf429592c')
) AS addon_data(addon_name, addon_description, addon_duration, addon_price, addon_category);

-- Create treatment_addon_associations table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, addon_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_categories ON treatment_addons(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment ON treatment_addon_associations(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon ON treatment_addon_associations(addon_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_active ON treatment_addon_associations(is_active);

-- Add updated_at trigger for treatment_addons
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_treatment_addons_updated_at ON treatment_addons;
CREATE TRIGGER update_treatment_addons_updated_at
    BEFORE UPDATE ON treatment_addons
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_treatment_addon_associations_updated_at ON treatment_addon_associations;
CREATE TRIGGER update_treatment_addon_associations_updated_at
    BEFORE UPDATE ON treatment_addon_associations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS on treatment_addons
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view active treatment addons" ON treatment_addons;
DROP POLICY IF EXISTS "Admins can manage treatment addons" ON treatment_addons;
DROP POLICY IF EXISTS "Users can view treatment addon associations" ON treatment_addon_associations;
DROP POLICY IF EXISTS "Admins can manage treatment addon associations" ON treatment_addon_associations;

-- Create RLS policies for treatment_addons
CREATE POLICY "Users can view active treatment addons" ON treatment_addons
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage treatment addons" ON treatment_addons
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

-- Create RLS policies for treatment_addon_associations
CREATE POLICY "Users can view treatment addon associations" ON treatment_addon_associations
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage treatment addon associations" ON treatment_addon_associations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

-- Verification queries
SELECT 'Treatment Addons Count:' as info, COUNT(*) as count FROM treatment_addons WHERE is_active = true;
SELECT 'Categories Count:' as info, COUNT(*) as count FROM treatment_categories WHERE is_active = true;

-- Show sample data
SELECT 
    ta.name,
    ta.description,
    ta.duration,
    ta.base_price,
    tc.name as category_name,
    tc.color as category_color
FROM treatment_addons ta
LEFT JOIN treatment_categories tc ON ta.treatment_categories = tc.id
WHERE ta.is_active = true
ORDER BY ta.name
LIMIT 5;

RAISE NOTICE 'Treatment addons schema fix completed successfully!';
