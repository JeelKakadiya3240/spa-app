-- Create treatment_addons table if it doesn't exist and populate with sample data
-- This script will ensure the addon system works properly

-- First, check if treatment_addons table exists
DO $$
BEGIN
    -- Create treatment_addons table if it doesn't exist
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
    ELSE
        RAISE NOTICE 'treatment_addons table already exists';
    END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON treatment_addons(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_name ON treatment_addons(name);

-- Enable RLS (Row Level Security)
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for treatment_addons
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

-- Get some treatment IDs for sample data
DO $$
DECLARE
    treatment_1_id UUID;
    treatment_2_id UUID;
    treatment_3_id UUID;
    addon_count INTEGER;
BEGIN
    -- Check if we already have addons
    SELECT COUNT(*) INTO addon_count FROM treatment_addons WHERE is_active = true;
    
    IF addon_count = 0 THEN
        -- Get some treatment IDs
        SELECT id INTO treatment_1_id FROM treatments WHERE is_active = true ORDER BY name LIMIT 1;
        SELECT id INTO treatment_2_id FROM treatments WHERE is_active = true ORDER BY name LIMIT 1 OFFSET 1;
        SELECT id INTO treatment_3_id FROM treatments WHERE is_active = true ORDER BY name LIMIT 1 OFFSET 2;
        
        -- Insert sample add-ons
        INSERT INTO treatment_addons (name, description, duration, base_price, treatment_id, is_active) VALUES
        -- General add-ons (not tied to specific treatments)
        ('Hot Towel Treatment', 'Relaxing hot towel application to enhance your treatment experience', 10, 15.00, NULL, true),
        ('Aromatherapy Enhancement', 'Essential oil aromatherapy to promote relaxation and wellness', 5, 20.00, NULL, true),
        ('Extended Relaxation Time', 'Additional 15 minutes of quiet relaxation time', 15, 25.00, NULL, true),
        ('Scalp Massage', 'Soothing scalp massage to complement your treatment', 10, 18.00, NULL, true),
        ('Cooling Gel Mask', 'Refreshing cooling gel mask for post-treatment care', 15, 22.00, NULL, true),
        
        -- Treatment-specific add-ons (if we have treatments)
        ('Deep Cleansing Boost', 'Enhanced deep cleansing for better treatment results', 10, 30.00, treatment_1_id, true),
        ('Hydration Serum', 'Premium hydrating serum application', 5, 35.00, treatment_1_id, true),
        ('LED Light Therapy', 'Therapeutic LED light treatment', 20, 45.00, treatment_2_id, true),
        ('Vitamin C Infusion', 'Antioxidant vitamin C treatment boost', 10, 40.00, treatment_2_id, true),
        ('Collagen Mask', 'Premium collagen mask for anti-aging benefits', 15, 50.00, treatment_3_id, true);
        
        RAISE NOTICE 'Inserted sample treatment add-ons';
    ELSE
        RAISE NOTICE 'Treatment add-ons already exist (% records)', addon_count;
    END IF;
END $$;

-- Show final results
SELECT 
    'Treatment Add-ons Summary' as info,
    COUNT(*) as total_addons,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_addons,
    COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as treatment_specific_addons,
    COUNT(CASE WHEN treatment_id IS NULL THEN 1 END) as general_addons
FROM treatment_addons;

-- Show sample data
SELECT 
    name,
    description,
    duration,
    base_price,
    CASE 
        WHEN treatment_id IS NOT NULL THEN 'Treatment-Specific'
        ELSE 'General'
    END as addon_type,
    is_active
FROM treatment_addons
ORDER BY treatment_id NULLS LAST, name;
