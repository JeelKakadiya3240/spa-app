-- Fix UUID issues and relationships for location treatments system (Corrected Version)

-- 1. Fix location_treatment_price_history table structure and relationships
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

-- Create RLS policies for price history (simplified for now)
CREATE POLICY "Users can view price history" ON location_treatment_price_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Users can insert price history" ON location_treatment_price_history
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'super_admin')
        )
    );

-- 2. Fix user_profiles location_ids column to be proper UUID array
DO $$
BEGIN
    -- Check if location_ids column exists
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
END $$;

-- 3. Ensure location_treatments table has proper structure
DO $$
BEGIN
    -- Check if location_treatments table exists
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

-- 4. Enable RLS on location_treatments if not already enabled
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;

-- 5. Drop existing policies and create new simplified ones
DROP POLICY IF EXISTS "Users can view treatments for their locations" ON location_treatments;
DROP POLICY IF EXISTS "Users can manage treatments for their locations" ON location_treatments;

-- Create simplified RLS policies for location_treatments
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

-- 6. Update any existing user_profiles with null location_ids
UPDATE user_profiles 
SET location_ids = '{}' 
WHERE location_ids IS NULL;

-- 7. Create sample data if tables are empty
DO $$
DECLARE
    location_count INTEGER;
    treatment_count INTEGER;
    category_count INTEGER;
    sample_location_id UUID;
    sample_treatment_ids UUID[];
    sample_category_id UUID;
BEGIN
    -- Check counts
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    SELECT COUNT(*) INTO treatment_count FROM treatments WHERE is_active = true;
    SELECT COUNT(*) INTO category_count FROM treatment_categories WHERE is_active = true;
    
    -- Create sample category if none exist
    IF category_count = 0 THEN
        INSERT INTO treatment_categories (name, color, icon, is_active)
        VALUES ('Facial Treatments', '#3B82F6', 'Sparkles', true)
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
            ('Anti-Aging Facial', 'Advanced anti-aging treatment', 75, 120.00, sample_category_id::TEXT, true);
    END IF;
    
    -- Get treatment IDs for location_treatments
    SELECT ARRAY_AGG(id) INTO sample_treatment_ids 
    FROM treatments 
    WHERE is_active = true 
    LIMIT 5;
    
    -- Create sample location_treatments if none exist
    IF sample_location_id IS NOT NULL AND sample_treatment_ids IS NOT NULL THEN
        INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes)
        SELECT 
            sample_location_id,
            treatment_id,
            (RANDOM() > 0.3) as is_active,
            (RANDOM() * 20 - 10)::DECIMAL(10,2) as price_adjustment,
            CASE 
                WHEN RANDOM() > 0.7 THEN (75 + (RANDOM() * 50 - 25))::DECIMAL(10,2)
                ELSE NULL 
            END as price,
            CASE 
                WHEN RANDOM() > 0.8 THEN (60 + (RANDOM() * 30 - 15)::INTEGER)
                ELSE NULL 
            END as duration_minutes
        FROM UNNEST(sample_treatment_ids) AS treatment_id
        ON CONFLICT (location_id, treatment_id) DO NOTHING;
    END IF;
END $$;

-- 8. Create a sample admin user if none exists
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

-- 9. Verify the setup
SELECT 
    'Setup Verification' as status,
    'Locations: ' || COUNT(*) as locations_count
FROM locations
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Treatments: ' || COUNT(*) as treatments_count
FROM treatments
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Location Treatments: ' || COUNT(*) as location_treatments_count
FROM location_treatments

UNION ALL

SELECT 
    'Setup Verification' as status,
    'User Profiles: ' || COUNT(*) as user_profiles_count
FROM user_profiles
WHERE is_active = true

UNION ALL

SELECT 
    'Setup Verification' as status,
    'Admin Users: ' || COUNT(*) as admin_users_count
FROM user_profiles
WHERE role IN ('admin', 'super_admin') AND is_active = true;
