-- Fix treatment addons schema and create sample data
-- This script adds the missing treatment_categories column to treatment_addons table
-- and creates sample addon data with proper relationships

BEGIN;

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

-- Get existing category IDs or create them if they don't exist
DO $$
DECLARE
    v_general_category_id UUID;
    v_wellness_category_id UUID;
    v_skincare_category_id UUID;
BEGIN
    -- Get existing General category or create it
    SELECT id INTO v_general_category_id FROM treatment_categories WHERE LOWER(name) = 'general' LIMIT 1;
    IF v_general_category_id IS NULL THEN
        INSERT INTO treatment_categories (name, color, icon, display_order, is_active)
        VALUES ('General', '#6B7280', 'package', 1, true)
        RETURNING id INTO v_general_category_id;
        RAISE NOTICE 'Created General category with id: %', v_general_category_id;
    ELSE
        RAISE NOTICE 'Using existing General category with id: %', v_general_category_id;
    END IF;

    -- Get existing Wellness category or create it
    SELECT id INTO v_wellness_category_id FROM treatment_categories WHERE LOWER(name) = 'wellness' LIMIT 1;
    IF v_wellness_category_id IS NULL THEN
        INSERT INTO treatment_categories (name, color, icon, display_order, is_active)
        VALUES ('Wellness', '#10B981', 'heart', 2, true)
        RETURNING id INTO v_wellness_category_id;
        RAISE NOTICE 'Created Wellness category with id: %', v_wellness_category_id;
    ELSE
        RAISE NOTICE 'Using existing Wellness category with id: %', v_wellness_category_id;
    END IF;

    -- Get existing Skincare category or create it
    SELECT id INTO v_skincare_category_id FROM treatment_categories WHERE LOWER(name) = 'skincare' LIMIT 1;
    IF v_skincare_category_id IS NULL THEN
        INSERT INTO treatment_categories (name, color, icon, display_order, is_active)
        VALUES ('Skincare', '#3B82F6', 'sparkles', 3, true)
        RETURNING id INTO v_skincare_category_id;
        RAISE NOTICE 'Created Skincare category with id: %', v_skincare_category_id;
    ELSE
        RAISE NOTICE 'Using existing Skincare category with id: %', v_skincare_category_id;
    END IF;

    -- Clear existing addon data to avoid conflicts (only our sample data)
    DELETE FROM treatment_addons WHERE name IN (
        'Hydrating Mask', 'Eye Treatment Add-on', 'Lymphatic Drainage', 
        'Collagen Boost Serum', 'PRP Enhancement', 'Hot Stone Addition',
        'Recovery Kit', 'Enzyme Booster', 'Aromatherapy Enhancement', 'Home Care System'
    );

    -- Insert sample addons directly in this block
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
    ) VALUES 
        (gen_random_uuid(), 'Hydrating Mask', 'Deep hydration facial mask', 20, 45.00, v_skincare_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Eye Treatment Add-on', 'Specialized eye area treatment', 15, 35.00, v_skincare_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Lymphatic Drainage', 'Gentle massage to reduce puffiness', 20, 40.00, v_wellness_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Collagen Boost Serum', 'Premium anti-aging serum application', 5, 65.00, v_skincare_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'PRP Enhancement', 'Platelet-rich plasma application', 30, 150.00, v_skincare_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Hot Stone Addition', 'Warm stones for enhanced relaxation', 15, 25.00, v_wellness_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Recovery Kit', 'Professional aftercare products', 0, 75.00, v_general_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Enzyme Booster', 'Additional enzyme treatment', 10, 30.00, v_skincare_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Aromatherapy Enhancement', 'Add relaxing essential oils to any treatment', 0, 15.00, v_wellness_category_id, true, NOW(), NOW()),
        (gen_random_uuid(), 'Home Care System', 'Complete post-treatment skincare regimen', 0, 85.00, v_general_category_id, true, NOW(), NOW());

    RAISE NOTICE 'Inserted 10 sample treatment addons';
END $$;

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

COMMIT;

-- Verification queries (these run after the transaction)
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
