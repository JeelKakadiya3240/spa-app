-- Comprehensive database schema fix
-- This script will clean up and properly set up all tables and relationships

-- 1. Drop problematic triggers and functions first
DROP TRIGGER IF EXISTS auto_associate_treatment_addons_trigger ON location_treatments;
DROP FUNCTION IF EXISTS auto_associate_treatment_addons() CASCADE;

-- 2. Drop and recreate treatment_addon_associations table with proper structure
DROP TABLE IF EXISTS treatment_addon_associations CASCADE;

CREATE TABLE treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, addon_id)
);

-- Add indexes
CREATE INDEX idx_treatment_addon_associations_treatment ON treatment_addon_associations(treatment_id);
CREATE INDEX idx_treatment_addon_associations_addon ON treatment_addon_associations(addon_id);

-- Enable RLS
ALTER TABLE treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Admin users can view treatment addon associations" ON treatment_addon_associations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Admin users can manage treatment addon associations" ON treatment_addon_associations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

-- 3. Fix location_treatment_price_history table
DROP TABLE IF EXISTS location_treatment_price_history CASCADE;

CREATE TABLE location_treatment_price_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    old_price DECIMAL(10,2),
    new_price DECIMAL(10,2),
    old_price_adjustment DECIMAL(10,2) DEFAULT 0,
    new_price_adjustment DECIMAL(10,2) DEFAULT 0,
    old_duration_minutes INTEGER,
    new_duration_minutes INTEGER,
    change_type VARCHAR(50) NOT NULL CHECK (change_type IN (
        'price_update',
        'adjustment_update', 
        'duration_update',
        'activation',
        'deactivation',
        'initial_setup'
    )),
    changed_by UUID NOT NULL REFERENCES auth.users(id),
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reason TEXT
);

-- Add indexes for performance
CREATE INDEX idx_location_treatment_price_history_location ON location_treatment_price_history(location_id);
CREATE INDEX idx_location_treatment_price_history_treatment ON location_treatment_price_history(treatment_id);
CREATE INDEX idx_location_treatment_price_history_changed_by ON location_treatment_price_history(changed_by);
CREATE INDEX idx_location_treatment_price_history_changed_at ON location_treatment_price_history(changed_at DESC);

-- Enable RLS
ALTER TABLE location_treatment_price_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Admin users can view price history" ON location_treatment_price_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Admin users can insert price history" ON location_treatment_price_history
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

-- 4. Ensure user_profiles has proper location_ids column
DO $$
BEGIN
    -- Check if location_ids column exists and fix it
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'location_ids'
    ) THEN
        -- Check if it's already UUID array type
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' 
            AND column_name = 'location_ids'
            AND data_type = 'ARRAY'
            AND udt_name = '_uuid'
        ) THEN
            -- Drop and recreate with proper type
            ALTER TABLE user_profiles DROP COLUMN location_ids;
            ALTER TABLE user_profiles ADD COLUMN location_ids UUID[] DEFAULT '{}';
        END IF;
    ELSE
        -- Column doesn't exist, create it
        ALTER TABLE user_profiles ADD COLUMN location_ids UUID[] DEFAULT '{}';
    END IF;
    
    -- Update any null values
    UPDATE user_profiles SET location_ids = '{}' WHERE location_ids IS NULL;
END $$;

-- 5. Ensure location_treatments table has proper structure
DO $$
BEGIN
    -- Check if location_treatments table exists with proper structure
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'location_treatments') THEN
        CREATE TABLE location_treatments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
            treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
            is_active BOOLEAN DEFAULT false,
            price_adjustment DECIMAL(10,2) DEFAULT 0,
            price DECIMAL(10,2),
            duration_minutes INTEGER,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(location_id, treatment_id)
        );

        -- Add indexes
        CREATE INDEX idx_location_treatments_location ON location_treatments(location_id);
        CREATE INDEX idx_location_treatments_treatment ON location_treatments(treatment_id);
        CREATE INDEX idx_location_treatments_active ON location_treatments(is_active);
    END IF;
END $$;

-- 6. Enable RLS on location_treatments and create policies
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view treatments for their locations" ON location_treatments;
DROP POLICY IF EXISTS "Users can manage treatments for their locations" ON location_treatments;
DROP POLICY IF EXISTS "Admin users can view all location treatments" ON location_treatments;
DROP POLICY IF EXISTS "Admin users can manage all location treatments" ON location_treatments;

-- Create simplified RLS policies
CREATE POLICY "Admin users can view all location treatments" ON location_treatments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Admin users can manage all location treatments" ON location_treatments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

-- 7. Ensure treatment_categories table exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatment_categories') THEN
        CREATE TABLE treatment_categories (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            color VARCHAR(7) DEFAULT '#3B82F6',
            icon VARCHAR(50),
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        -- Enable RLS
        ALTER TABLE treatment_categories ENABLE ROW LEVEL SECURITY;
        
        -- Create RLS policies
        CREATE POLICY "Users can view active categories" ON treatment_categories
            FOR SELECT USING (is_active = true);
            
        CREATE POLICY "Admin users can manage categories" ON treatment_categories
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM user_profiles 
                    WHERE id = auth.uid() 
                    AND role IN ('admin', 'super_admin')
                )
            );
    END IF;
END $$;

-- 8. Ensure treatments table has proper structure
DO $$
BEGIN
    -- Check if treatments table exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
        CREATE TABLE treatments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            description TEXT,
            duration INTEGER NOT NULL DEFAULT 60,
            base_price DECIMAL(10,2) NOT NULL DEFAULT 0,
            treatment_categories TEXT, -- Store category ID as text for now
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        -- Add indexes
        CREATE INDEX idx_treatments_active ON treatments(is_active);
        CREATE INDEX idx_treatments_name ON treatments(name);
        
        -- Enable RLS
        ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;
        
        -- Create RLS policies
        CREATE POLICY "Users can view active treatments" ON treatments
            FOR SELECT USING (is_active = true);
            
        CREATE POLICY "Admin users can manage treatments" ON treatments
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM user_profiles 
                    WHERE id = auth.uid() 
                    AND role IN ('admin', 'super_admin')
                )
            );
    END IF;
END $$;

-- 9. Ensure treatment_addons table has proper structure
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatment_addons') THEN
        CREATE TABLE treatment_addons (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            description TEXT,
            base_price DECIMAL(10,2) NOT NULL DEFAULT 0,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        -- Add indexes
        CREATE INDEX idx_treatment_addons_active ON treatment_addons(is_active);
        CREATE INDEX idx_treatment_addons_name ON treatment_addons(name);
        
        -- Enable RLS
        ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;
        
        -- Create RLS policies
        CREATE POLICY "Users can view active addons" ON treatment_addons
            FOR SELECT USING (is_active = true);
            
        CREATE POLICY "Admin users can manage addons" ON treatment_addons
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM user_profiles 
                    WHERE id = auth.uid() 
                    AND role IN ('admin', 'super_admin')
                )
            );
    END IF;
END $$;

-- 10. Ensure locations table has proper structure
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations') THEN
        CREATE TABLE locations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            address TEXT NOT NULL,
            city VARCHAR(100) NOT NULL,
            state VARCHAR(50) NOT NULL,
            zip_code VARCHAR(20) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            email VARCHAR(255),
            slug VARCHAR(255) UNIQUE NOT NULL,
            timezone VARCHAR(50) DEFAULT 'America/New_York',
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        -- Add indexes
        CREATE INDEX idx_locations_active ON locations(is_active);
        CREATE INDEX idx_locations_slug ON locations(slug);
        
        -- Enable RLS
        ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
        
        -- Create RLS policies
        CREATE POLICY "Users can view active locations" ON locations
            FOR SELECT USING (is_active = true);
            
        CREATE POLICY "Admin users can manage locations" ON locations
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM user_profiles 
                    WHERE id = auth.uid() 
                    AND role IN ('admin', 'super_admin')
                )
            );
    END IF;
END $$;

-- 11. Create sample data if tables are empty
DO $$
DECLARE
    location_count INTEGER;
    treatment_count INTEGER;
    category_count INTEGER;
    addon_count INTEGER;
    sample_location_id UUID;
    sample_treatment_ids UUID[];
    sample_category_id UUID;
    sample_addon_ids UUID[];
BEGIN
    -- Check counts
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    SELECT COUNT(*) INTO treatment_count FROM treatments WHERE is_active = true;
    SELECT COUNT(*) INTO category_count FROM treatment_categories WHERE is_active = true;
    SELECT COUNT(*) INTO addon_count FROM treatment_addons WHERE is_active = true;
    
    -- Create sample category if none exist
    IF category_count = 0 THEN
        INSERT INTO treatment_categories (name, color, icon, is_active)
        VALUES 
            ('Facial Treatments', '#3B82F6', 'Sparkles', true),
            ('Body Treatments', '#10B981', 'Heart', true),
            ('Massage Therapy', '#8B5CF6', 'Zap', true)
        RETURNING id INTO sample_category_id;
    ELSE
        SELECT id INTO sample_category_id FROM treatment_categories WHERE is_active = true LIMIT 1;
    END IF;
    
    -- Create sample location if none exist
    IF location_count = 0 THEN
        INSERT INTO locations (name, address, city, state, zip_code, phone, email, slug, is_active)
        VALUES (
            'Sample Spa Location',
            '123 Main Street',
            'Sample City',
            'CA',
            '90210',
            '(555) 123-4567',
            'info@samplespa.com',
            'sample-spa',
            true
        )
        RETURNING id INTO sample_location_id;
    ELSE
        SELECT id INTO sample_location_id FROM locations WHERE is_active = true LIMIT 1;
    END IF;
    
    -- Create sample treatments if none exist
    IF treatment_count = 0 THEN
        INSERT INTO treatments (name, description, duration, base_price, treatment_categories, is_active)
        VALUES 
            ('Basic Facial', 'A relaxing basic facial treatment', 60, 75.00, sample_category_id::TEXT, true),
            ('Deep Cleansing Facial', 'Deep pore cleansing facial', 90, 95.00, sample_category_id::TEXT, true),
            ('Anti-Aging Facial', 'Advanced anti-aging treatment', 75, 120.00, sample_category_id::TEXT, true),
            ('Hydrating Facial', 'Moisturizing facial treatment', 60, 85.00, sample_category_id::TEXT, true),
            ('Acne Treatment', 'Specialized acne treatment', 90, 110.00, sample_category_id::TEXT, true);
    END IF;
    
    -- Create sample addons if none exist
    IF addon_count = 0 THEN
        INSERT INTO treatment_addons (name, description, base_price, is_active)
        VALUES 
            ('Eye Treatment', 'Additional eye area treatment', 25.00, true),
            ('Lip Treatment', 'Moisturizing lip treatment', 15.00, true),
            ('Neck & Décolletage', 'Extended treatment area', 35.00, true),
            ('LED Light Therapy', 'Advanced light therapy add-on', 45.00, true),
            ('Aromatherapy', 'Essential oils enhancement', 20.00, true);
    END IF;
    
    -- Get treatment IDs for location_treatments
    SELECT ARRAY_AGG(id) INTO sample_treatment_ids 
    FROM treatments 
    WHERE is_active = true 
    LIMIT 5;
    
    -- Get addon IDs for associations
    SELECT ARRAY_AGG(id) INTO sample_addon_ids 
    FROM treatment_addons 
    WHERE is_active = true 
    LIMIT 3;
    
    -- Create sample location_treatments if none exist and we have data
    IF sample_location_id IS NOT NULL AND sample_treatment_ids IS NOT NULL THEN
        -- Insert location treatments one by one to avoid trigger issues
        FOR i IN 1..array_length(sample_treatment_ids, 1) LOOP
            INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes)
            VALUES (
                sample_location_id,
                sample_treatment_ids[i],
                (RANDOM() > 0.3),
                (RANDOM() * 20 - 10)::DECIMAL(10,2),
                CASE 
                    WHEN RANDOM() > 0.7 THEN (75 + (RANDOM() * 50 - 25))::DECIMAL(10,2)
                    ELSE NULL 
                END,
                CASE 
                    WHEN RANDOM() > 0.8 THEN (60 + (RANDOM() * 30 - 15)::INTEGER)
                    ELSE NULL 
                END
            )
            ON CONFLICT (location_id, treatment_id) DO NOTHING;
        END LOOP;
    END IF;
    
    -- Create sample treatment-addon associations
    IF sample_treatment_ids IS NOT NULL AND sample_addon_ids IS NOT NULL THEN
        FOR i IN 1..LEAST(array_length(sample_treatment_ids, 1), 3) LOOP
            FOR j IN 1..LEAST(array_length(sample_addon_ids, 1), 2) LOOP
                INSERT INTO treatment_addon_associations (treatment_id, addon_id)
                VALUES (sample_treatment_ids[i], sample_addon_ids[j])
                ON CONFLICT (treatment_id, addon_id) DO NOTHING;
            END LOOP;
        END LOOP;
    END IF;
END $$;

-- 12. Create a sample admin user if none exists
DO $$
DECLARE
    admin_count INTEGER;
    sample_location_id UUID;
BEGIN
    SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role IN ('admin', 'super_admin');
    
    IF admin_count = 0 THEN
        SELECT id INTO sample_location_id FROM locations WHERE is_active = true LIMIT 1;
        
        INSERT INTO user_profiles (
            id, 
            email, 
            full_name, 
            first_name, 
            last_name, 
            role, 
            is_active, 
            location_ids
        )
        VALUES (
            gen_random_uuid(),
            'admin@example.com',
            'System Administrator',
            'System',
            'Administrator',
            'admin',
            true,
            CASE WHEN sample_location_id IS NOT NULL THEN ARRAY[sample_location_id] ELSE '{}' END
        )
        ON CONFLICT (email) DO NOTHING;
    END IF;
END $$;

-- 13. Verify the setup
SELECT 
    'Setup Verification' as status,
    'Locations: ' || COUNT(*) as count
FROM locations
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Treatments: ' || COUNT(*) as count
FROM treatments
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Treatment Categories: ' || COUNT(*) as count
FROM treatment_categories
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Treatment Addons: ' || COUNT(*) as count
FROM treatment_addons
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Location Treatments: ' || COUNT(*) as count
FROM location_treatments

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Treatment Addon Associations: ' || COUNT(*) as count
FROM treatment_addon_associations

UNION ALL

SELECT 
    'Setup Verification' as status,
    'User Profiles: ' || COUNT(*) as count
FROM user_profiles
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Admin Users: ' || COUNT(*) as count
FROM user_profiles
WHERE role IN ('admin', 'super_admin') AND is_active = true;
