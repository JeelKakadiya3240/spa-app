-- Fix addon display issues and create comprehensive addon system
-- This script addresses UUID casting issues and creates a robust addon structure

BEGIN;

-- 1. First, let's check and fix the treatment_addons table structure
DO $$
BEGIN
    -- Check if treatment_addons table exists, if not create it
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'treatment_addons') THEN
        CREATE TABLE treatment_addons (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            description TEXT,
            duration INTEGER NOT NULL DEFAULT 0,
            base_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            treatment_id UUID REFERENCES treatments(id) ON DELETE SET NULL,
            is_active BOOLEAN NOT NULL DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        RAISE NOTICE 'Created treatment_addons table';
    END IF;
    
    -- Ensure all required columns exist with proper types
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'treatment_addons' AND column_name = 'treatment_id') THEN
        ALTER TABLE treatment_addons ADD COLUMN treatment_id UUID REFERENCES treatments(id) ON DELETE SET NULL;
        RAISE NOTICE 'Added treatment_id column to treatment_addons';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'treatment_addons' AND column_name = 'is_active') THEN
        ALTER TABLE treatment_addons ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;
        RAISE NOTICE 'Added is_active column to treatment_addons';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'treatment_addons' AND column_name = 'created_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added created_at column to treatment_addons';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'treatment_addons' AND column_name = 'updated_at') THEN
        ALTER TABLE treatment_addons ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added updated_at column to treatment_addons';
    END IF;
END $$;

-- 2. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON treatment_addons(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_is_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_name ON treatment_addons(name);

-- 3. Create RLS policies for treatment_addons
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "treatment_addons_select_policy" ON treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_insert_policy" ON treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_update_policy" ON treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_delete_policy" ON treatment_addons;

-- Create comprehensive RLS policies
CREATE POLICY "treatment_addons_select_policy" ON treatment_addons
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role IN ('admin', 'office', 'therapist')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addons_insert_policy" ON treatment_addons
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addons_update_policy" ON treatment_addons
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role IN ('admin', 'office')
            AND up.is_active = true
        )
    );

CREATE POLICY "treatment_addons_delete_policy" ON treatment_addons
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.user_id = auth.uid()
            AND up.role = 'admin'
            AND up.is_active = true
        )
    );

-- 4. Clear existing addon data to start fresh
DELETE FROM treatment_addons;

-- 5. Get treatment IDs for reference (with proper UUID casting)
DO $$
DECLARE
    hydrafacial_id UUID;
    chemical_peel_id UUID;
    microderm_id UUID;
    laser_hair_id UUID;
BEGIN
    -- Get treatment IDs
    SELECT id INTO hydrafacial_id FROM treatments WHERE name = 'Hydrafacial' AND is_active = true LIMIT 1;
    SELECT id INTO chemical_peel_id FROM treatments WHERE name = 'Chemical Peel' AND is_active = true LIMIT 1;
    SELECT id INTO microderm_id FROM treatments WHERE name = 'Microdermabrasion' AND is_active = true LIMIT 1;
    SELECT id INTO laser_hair_id FROM treatments WHERE name LIKE '%Laser Hair Removal%' AND is_active = true LIMIT 1;
    
    -- 6. Create general add-ons (not tied to specific treatments)
    INSERT INTO treatment_addons (name, description, duration, base_price, treatment_id, is_active) VALUES
    ('Hot Towel Treatment', 'Relaxing hot towel application to open pores and enhance relaxation', 10, 15.00, NULL::uuid, true),
    ('Aromatherapy Enhancement', 'Essential oil aromatherapy to enhance relaxation during treatment', 0, 15.00, NULL::uuid, true),
    ('Scalp Massage', 'Relaxing scalp massage to reduce tension and promote relaxation', 15, 25.00, NULL::uuid, true),
    ('Hand & Arm Massage', 'Moisturizing massage for hands and arms during treatment', 10, 20.00, NULL::uuid, true),
    ('Foot Soak & Massage', 'Relaxing foot soak with massage while receiving facial treatment', 20, 30.00, NULL::uuid, true),
    ('Cooling Eye Mask', 'Refreshing cooling mask for tired, puffy eyes', 15, 18.00, NULL::uuid, true),
    ('Lip Treatment', 'Exfoliating and moisturizing lip treatment', 5, 12.00, NULL::uuid, true),
    ('Neck & Décolletage Treatment', 'Extended treatment area to include neck and chest', 15, 35.00, NULL::uuid, true),
    ('Paraffin Hand Treatment', 'Moisturizing paraffin wax treatment for hands', 20, 28.00, NULL::uuid, true),
    ('Express Eyebrow Shaping', 'Quick eyebrow cleanup and shaping', 10, 22.00, NULL::uuid, true),
    ('Relaxation Music Therapy', 'Personalized music therapy session during treatment', 0, 8.00, NULL::uuid, true),
    ('Post-Treatment Moisturizer Upgrade', 'Premium moisturizer application after treatment', 5, 15.00, NULL::uuid, true),
    ('Take-Home Sample Kit', 'Curated sample kit of products used in treatment', 0, 25.00, NULL::uuid, true),
    ('Extended Relaxation Time', 'Additional 15 minutes of relaxation time post-treatment', 15, 20.00, NULL::uuid, true);
    
    -- 7. Create Hydrafacial-specific add-ons
    IF hydrafacial_id IS NOT NULL THEN
        INSERT INTO treatment_addons (name, description, duration, base_price, treatment_id, is_active) VALUES
        ('Hydrafacial Booster Serum', 'Targeted serum infusion for specific skin concerns', 5, 30.00, hydrafacial_id, true),
        ('LED Light Therapy', 'Red or blue LED light therapy to enhance treatment results', 20, 35.00, hydrafacial_id, true),
        ('Vitamin C Serum Boost', 'Antioxidant vitamin C serum infusion for brightening', 5, 28.00, hydrafacial_id, true),
        ('Hydrafacial Eye Treatment', 'Specialized eye area treatment with gentle suction', 15, 25.00, hydrafacial_id, true),
        ('Deep Cleansing Boost', 'Enhanced extraction and deep pore cleansing', 15, 30.00, hydrafacial_id, true),
        ('Collagen Infusion Mask', 'Post-treatment collagen mask for enhanced hydration', 20, 40.00, hydrafacial_id, true);
        
        RAISE NOTICE 'Created Hydrafacial-specific addons';
    END IF;
    
    -- 8. Create Chemical Peel-specific add-ons
    IF chemical_peel_id IS NOT NULL THEN
        INSERT INTO treatment_addons (name, description, duration, base_price, treatment_id, is_active) VALUES
        ('Post-Peel Soothing Mask', 'Calming mask to reduce irritation after chemical peel', 15, 25.00, chemical_peel_id, true),
        ('Healing Serum Application', 'Specialized healing serum for post-peel care', 5, 35.00, chemical_peel_id, true);
        
        RAISE NOTICE 'Created Chemical Peel-specific addons';
    END IF;
    
    -- 9. Create Microdermabrasion-specific add-ons
    IF microderm_id IS NOT NULL THEN
        INSERT INTO treatment_addons (name, description, duration, base_price, treatment_id, is_active) VALUES
        ('Hydrating Recovery Mask', 'Intensive hydrating mask after microdermabrasion', 20, 30.00, microderm_id, true),
        ('Antioxidant Serum Infusion', 'Protective antioxidant serum application', 5, 25.00, microderm_id, true);
        
        RAISE NOTICE 'Created Microdermabrasion-specific addons';
    END IF;
    
    -- 10. Create Laser Hair Removal-specific add-ons
    IF laser_hair_id IS NOT NULL THEN
        INSERT INTO treatment_addons (name, description, duration, base_price, treatment_id, is_active) VALUES
        ('Cooling Gel Application', 'Soothing cooling gel for post-laser comfort', 5, 15.00, laser_hair_id, true),
        ('Numbing Cream Pre-Treatment', 'Topical numbing cream for sensitive areas', 15, 20.00, laser_hair_id, true);
        
        RAISE NOTICE 'Created Laser Hair Removal-specific addons';
    END IF;
    
    RAISE NOTICE 'Successfully created all treatment add-ons';
END $$;

-- 11. Create updated_at trigger for treatment_addons
CREATE OR REPLACE FUNCTION update_treatment_addons_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_treatment_addons_updated_at ON treatment_addons;
CREATE TRIGGER trigger_update_treatment_addons_updated_at
    BEFORE UPDATE ON treatment_addons
    FOR EACH ROW
    EXECUTE FUNCTION update_treatment_addons_updated_at();

-- 12. Verify the data was created successfully
DO $$
DECLARE
    addon_count INTEGER;
    treatment_specific_count INTEGER;
    general_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO addon_count FROM treatment_addons WHERE is_active = true;
    SELECT COUNT(*) INTO treatment_specific_count FROM treatment_addons WHERE treatment_id IS NOT NULL AND is_active = true;
    SELECT COUNT(*) INTO general_count FROM treatment_addons WHERE treatment_id IS NULL AND is_active = true;
    
    RAISE NOTICE 'Addon creation summary:';
    RAISE NOTICE '- Total active addons: %', addon_count;
    RAISE NOTICE '- Treatment-specific addons: %', treatment_specific_count;
    RAISE NOTICE '- General addons: %', general_count;
    
    IF addon_count = 0 THEN
        RAISE EXCEPTION 'No addons were created - check treatment data';
    END IF;
END $$;

COMMIT;

-- Final verification query
SELECT 
    'Summary' as status,
    'Add-ons ready for UI' as message,
    COUNT(*) as total_active_addons,
    COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as treatment_specific_addons,
    COUNT(CASE WHEN treatment_id IS NULL THEN 1 END) as general_addons
FROM treatment_addons 
WHERE is_active = true;
