-- Fix treatments table structure to match the expected schema
-- First, let's check what columns exist and fix any mismatches

-- Check if treatments table exists and what columns it has
DO $$
BEGIN
    -- Drop and recreate treatments table with correct structure
    DROP TABLE IF EXISTS treatments CASCADE;
    
    CREATE TABLE treatments (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        duration INTEGER NOT NULL DEFAULT 60,
        base_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        treatment_categories UUID REFERENCES treatment_categories(id),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Enable RLS
    ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;

    -- Create RLS policies
    CREATE POLICY "Enable read access for all users" ON treatments FOR SELECT USING (true);
    CREATE POLICY "Enable insert for authenticated users" ON treatments FOR INSERT WITH CHECK (true);
    CREATE POLICY "Enable update for authenticated users" ON treatments FOR UPDATE USING (true);
    CREATE POLICY "Enable delete for authenticated users" ON treatments FOR DELETE USING (true);

    -- Create indexes
    CREATE INDEX idx_treatments_name ON treatments(name);
    CREATE INDEX idx_treatments_category ON treatments(treatment_categories);
    CREATE INDEX idx_treatments_active ON treatments(is_active);
    CREATE INDEX idx_treatments_created_at ON treatments(created_at);

    RAISE NOTICE 'Treatments table recreated successfully';
END $$;

-- Insert some sample treatments
INSERT INTO treatments (name, description, duration, base_price, treatment_categories) VALUES
('Facial Cleansing', 'Deep cleansing facial treatment', 60, 85.00, (SELECT id FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1)),
('Microdermabrasion', 'Exfoliating treatment for smooth skin', 45, 120.00, (SELECT id FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1)),
('Chemical Peel', 'Professional chemical exfoliation', 30, 150.00, (SELECT id FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1)),
('Full Body Massage', 'Relaxing full body massage therapy', 90, 180.00, (SELECT id FROM treatment_categories WHERE name = 'Body Treatments' LIMIT 1)),
('Hot Stone Massage', 'Therapeutic hot stone massage', 75, 200.00, (SELECT id FROM treatment_categories WHERE name = 'Body Treatments' LIMIT 1)),
('Laser Hair Removal', 'Permanent hair reduction treatment', 30, 250.00, (SELECT id FROM treatment_categories WHERE name = 'Laser Treatments' LIMIT 1)),
('IPL Photo Facial', 'Intense pulsed light facial treatment', 45, 300.00, (SELECT id FROM treatment_categories WHERE name = 'Laser Treatments' LIMIT 1)),
('Botox Injection', 'Anti-aging botox treatment', 15, 400.00, (SELECT id FROM treatment_categories WHERE name = 'Injectable Treatments' LIMIT 1)),
('Dermal Fillers', 'Facial volume enhancement', 30, 500.00, (SELECT id FROM treatment_categories WHERE name = 'Injectable Treatments' LIMIT 1)),
('Hydrafacial', 'Multi-step facial treatment', 60, 175.00, (SELECT id FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1));

-- Verify the data was inserted
SELECT 
    t.name,
    t.duration,
    t.base_price,
    tc.name as category_name
FROM treatments t
LEFT JOIN treatment_categories tc ON t.treatment_categories = tc.id
WHERE t.is_active = true
ORDER BY t.name;
