-- Fix treatment addons schema and create sample data
-- This script adds the missing treatment_categories column and creates sample addon data

BEGIN;

-- First, check if the treatment_categories column exists in treatment_addons
DO $$
BEGIN
    -- Add treatment_categories column if it doesn't exist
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

-- Ensure we have a "General" category for addons
INSERT INTO treatment_categories (id, name, description, color, icon, display_order, is_active, created_at, updated_at)
SELECT 
    gen_random_uuid(),
    'General',
    'General add-on services',
    '#6b7280',
    'plus-circle',
    999,
    true,
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM treatment_categories WHERE name = 'General'
);

-- Get the General category ID for use in addon creation
DO $$
DECLARE
    general_category_id UUID;
    wellness_category_id UUID;
    skincare_category_id UUID;
BEGIN
    -- Get category IDs
    SELECT id INTO general_category_id FROM treatment_categories WHERE name = 'General' LIMIT 1;
    SELECT id INTO wellness_category_id FROM treatment_categories WHERE name = 'Wellness' LIMIT 1;
    SELECT id INTO skincare_category_id FROM treatment_categories WHERE name = 'Skincare' LIMIT 1;
    
    -- If we don't have Wellness category, use General
    IF wellness_category_id IS NULL THEN
        wellness_category_id := general_category_id;
    END IF;
    
    -- If we don't have Skincare category, use General
    IF skincare_category_id IS NULL THEN
        skincare_category_id := general_category_id;
    END IF;
    
    -- Create sample treatment addons if none exist
    IF NOT EXISTS (SELECT 1 FROM treatment_addons LIMIT 1) THEN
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
        SELECT * FROM (VALUES
            (gen_random_uuid(), 'Hydrating Mask', 'Deep hydration facial mask', 20, 30.00, skincare_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Eye Treatment Add-on', 'Specialized eye area treatment', 15, 25.00, skincare_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Collagen Boost Serum', 'Premium anti-aging serum application', 5, 35.00, wellness_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Lymphatic Drainage', 'Gentle massage to reduce puffiness', 20, 40.00, wellness_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Aromatherapy Enhancement', 'Add relaxing essential oils to any treatment', 0, 15.00, wellness_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Hot Stone Addition', 'Warm stones for enhanced relaxation', 15, 25.00, wellness_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'LED Light Therapy', 'Red and blue light treatment for skin health', 10, 20.00, skincare_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Vitamin C Booster', 'Antioxidant vitamin C serum application', 5, 18.00, skincare_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Scalp Massage', 'Relaxing scalp and neck massage', 10, 15.00, wellness_category_id, true, NOW(), NOW()),
            (gen_random_uuid(), 'Paraffin Hand Treatment', 'Moisturizing paraffin wax for hands', 15, 22.00, general_category_id, true, NOW(), NOW())
        ) AS addon_data(id, name, description, duration, base_price, treatment_categories, is_active, created_at, updated_at);
        
        RAISE NOTICE 'Created sample treatment addons';
    ELSE
        RAISE NOTICE 'Treatment addons already exist, skipping sample data creation';
    END IF;
END $$;

-- Update RLS policies for treatment_addons table
DROP POLICY IF EXISTS "treatment_addons_select_policy" ON treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_insert_policy" ON treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_update_policy" ON treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_delete_policy" ON treatment_addons;

-- Create comprehensive RLS policies for treatment_addons
CREATE POLICY "treatment_addons_select_policy" ON treatment_addons
    FOR SELECT USING (true);

CREATE POLICY "treatment_addons_insert_policy" ON treatment_addons
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.role IN ('admin', 'manager')
            AND user_profiles.is_active = true
        )
    );

CREATE POLICY "treatment_addons_update_policy" ON treatment_addons
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.role IN ('admin', 'manager')
            AND user_profiles.is_active = true
        )
    );

CREATE POLICY "treatment_addons_delete_policy" ON treatment_addons
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.role IN ('admin', 'manager')
            AND user_profiles.is_active = true
        )
    );

-- Ensure RLS is enabled
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;

-- Create or update the treatment_addon_associations table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, addon_id)
);

-- Create RLS policies for treatment_addon_associations
DROP POLICY IF EXISTS "associations_select_policy" ON treatment_addon_associations;
DROP POLICY IF EXISTS "associations_insert_policy" ON treatment_addon_associations;
DROP POLICY IF EXISTS "associations_update_policy" ON treatment_addon_associations;
DROP POLICY IF EXISTS "associations_delete_policy" ON treatment_addon_associations;

CREATE POLICY "associations_select_policy" ON treatment_addon_associations
    FOR SELECT USING (true);

CREATE POLICY "associations_insert_policy" ON treatment_addon_associations
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.role IN ('admin', 'manager')
            AND user_profiles.is_active = true
        )
    );

CREATE POLICY "associations_update_policy" ON treatment_addon_associations
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.role IN ('admin', 'manager')
            AND user_profiles.is_active = true
        )
    );

CREATE POLICY "associations_delete_policy" ON treatment_addon_associations
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.role IN ('admin', 'manager')
            AND user_profiles.is_active = true
        )
    );

ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_categories ON treatment_addons(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_addon_associations_treatment ON treatment_addon_associations(treatment_id);
CREATE INDEX IF NOT EXISTS idx_addon_associations_addon ON treatment_addon_associations(addon_id);
CREATE INDEX IF NOT EXISTS idx_addon_associations_active ON treatment_addon_associations(is_active);

COMMIT;

-- Verification queries
SELECT 'Treatment Addons Count:' as info, COUNT(*) as count FROM treatment_addons;
SELECT 'Active Treatment Addons:' as info, COUNT(*) as count FROM treatment_addons WHERE is_active = true;
SELECT 'Treatment Categories:' as info, COUNT(*) as count FROM treatment_categories WHERE is_active = true;

-- Show sample of created addons
SELECT 
    name, 
    description, 
    duration, 
    base_price, 
    treatment_categories,
    (SELECT tc.name FROM treatment_categories tc WHERE tc.id = ta.treatment_categories) as category_name
FROM treatment_addons ta 
WHERE is_active = true 
ORDER BY name 
LIMIT 5;
