-- Fix UUID issues and relationships for location treatments system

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

-- Create RLS policies for price history
CREATE POLICY "Users can view price history for their locations" ON location_treatment_price_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND (
                role IN ('admin', 'super_admin')
                OR location_id = ANY(location_ids)
            )
        )
    );

CREATE POLICY "Users can insert price history for their locations" ON location_treatment_price_history
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND (
                role IN ('admin', 'super_admin')
                OR location_id = ANY(location_ids)
            )
        )
    );

-- 2. Fix user_profiles location_ids column to be proper UUID array
DO $$
BEGIN
    -- Check if location_ids column exists and what type it is
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'location_ids'
    ) THEN
        -- Get the current data type
        DECLARE
            current_type TEXT;
        BEGIN
            SELECT data_type INTO current_type
            FROM information_schema.columns 
            WHERE table_name = 'user_profiles' 
            AND column_name = 'location_ids';
            
            -- If it's not already UUID[], fix it
            IF current_type != 'ARRAY' THEN
                -- First, try to preserve existing data by converting it
                ALTER TABLE user_profiles ADD COLUMN location_ids_new UUID[] DEFAULT '{}';
                
                -- Update the new column with converted data
                UPDATE user_profiles 
                SET location_ids_new = CASE 
                    WHEN location_ids IS NULL THEN '{}'::UUID[]
                    WHEN location_ids::TEXT = '{}' THEN '{}'::UUID[]
                    WHEN location_ids::TEXT = '' THEN '{}'::UUID[]
                    ELSE 
                        CASE 
                            WHEN location_ids::TEXT ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' 
                            THEN ARRAY[location_ids::TEXT::UUID]
                            ELSE '{}'::UUID[]
                        END
                END;
                
                -- Drop old column and rename new one
                ALTER TABLE user_profiles DROP COLUMN location_ids;
                ALTER TABLE user_profiles RENAME COLUMN location_ids_new TO location_ids;
            END IF;
        END;
    ELSE
        -- Column doesn't exist, create it
        ALTER TABLE user_profiles ADD COLUMN location_ids UUID[] DEFAULT '{}';
    END IF;
END $$;

-- 3. Ensure location_treatments table has proper structure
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

        -- Enable RLS
        ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;

        -- Create RLS policies
        CREATE POLICY "Users can view treatments for their locations" ON location_treatments
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM user_profiles 
                    WHERE id = auth.uid() 
                    AND (
                        role IN ('admin', 'super_admin')
                        OR location_id = ANY(location_ids)
                    )
                )
            );

        CREATE POLICY "Users can manage treatments for their locations" ON location_treatments
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM user_profiles 
                    WHERE id = auth.uid() 
                    AND (
                        role IN ('admin', 'super_admin')
                        OR location_id = ANY(location_ids)
                    )
                )
            );
    END IF;
END $$;

-- 4. Create a function to safely convert various formats to UUID array
CREATE OR REPLACE FUNCTION safe_uuid_array_conversion(input_val ANYELEMENT)
RETURNS UUID[]
LANGUAGE plpgsql
AS $$
DECLARE
    result UUID[] := '{}';
    uuid_val UUID;
    input_text TEXT;
BEGIN
    -- Convert input to text
    input_text := input_val::TEXT;
    
    -- Handle null or empty input
    IF input_text IS NULL OR input_text = '' OR input_text = '{}' THEN
        RETURN '{}';
    END IF;
    
    -- Try to parse as single UUID
    BEGIN
        uuid_val := input_text::UUID;
        RETURN ARRAY[uuid_val];
    EXCEPTION WHEN OTHERS THEN
        -- Not a valid single UUID, continue
    END;
    
    -- Return empty array if nothing worked
    RETURN '{}';
END;
$$;

-- 5. Update any existing user_profiles with malformed location_ids
UPDATE user_profiles 
SET location_ids = '{}' 
WHERE location_ids IS NULL;

-- 6. Create sample data if tables are empty
DO $$
DECLARE
    location_count INTEGER;
    treatment_count INTEGER;
    sample_location_id UUID;
    sample_treatment_id UUID;
BEGIN
    -- Check if we have locations
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    
    -- Check if we have treatments  
    SELECT COUNT(*) INTO treatment_count FROM treatments WHERE is_active = true;
    
    -- If we don't have locations, create a sample one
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
        
        location_count := 1;
    ELSE
        -- Get first active location
        SELECT id INTO sample_location_id FROM locations WHERE is_active = true LIMIT 1;
    END IF;
    
    -- If we don't have treatments, create sample ones
    IF treatment_count = 0 THEN
        -- Create a sample category first
        INSERT INTO treatment_categories (name, color, icon, is_active)
        VALUES ('Facial Treatments', '#3B82F6', 'Sparkles', true)
        ON CONFLICT (name) DO NOTHING;
        
        -- Create sample treatments
        INSERT INTO treatments (name, description, duration, base_price, is_active)
        VALUES 
            ('Basic Facial', 'A relaxing basic facial treatment', 60, 75.00, true),
            ('Deep Cleansing Facial', 'Deep pore cleansing facial', 90, 95.00, true),
            ('Anti-Aging Facial', 'Advanced anti-aging treatment', 75, 120.00, true)
        ON CONFLICT DO NOTHING;
        
        treatment_count := 3;
    END IF;
    
    -- If we have both locations and treatments but no location_treatments, create some sample data
    IF location_count > 0 AND treatment_count > 0 THEN
        INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes)
        SELECT 
            l.id as location_id,
            t.id as treatment_id,
            (RANDOM() > 0.3) as is_active, -- 70% chance of being active
            (RANDOM() * 20 - 10)::DECIMAL(10,2) as price_adjustment, -- Random adjustment between -10 and +10
            CASE 
                WHEN RANDOM() > 0.7 THEN (t.base_price + (RANDOM() * 50 - 25))::DECIMAL(10,2) -- 30% chance of custom price
                ELSE NULL 
            END as price,
            CASE 
                WHEN RANDOM() > 0.8 THEN (t.duration + (RANDOM() * 30 - 15)::INTEGER) -- 20% chance of custom duration
                ELSE NULL 
            END as duration_minutes
        FROM locations l
        CROSS JOIN treatments t
        WHERE l.is_active = true 
        AND t.is_active = true
        AND NOT EXISTS (
            SELECT 1 FROM location_treatments lt 
            WHERE lt.location_id = l.id AND lt.treatment_id = t.id
        )
        LIMIT 20; -- Limit to prevent too much data
    END IF;
END $$;

-- 7. Create a sample admin user if none exists
DO $$
DECLARE
    admin_count INTEGER;
    sample_location_id UUID;
BEGIN
    -- Check if we have any admin users
    SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role IN ('admin', 'super_admin');
    
    -- If no admin users exist, create a sample one
    IF admin_count = 0 THEN
        -- Get a location ID
        SELECT id INTO sample_location_id FROM locations WHERE is_active = true LIMIT 1;
        
        -- Insert sample admin (this would normally be created through auth)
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

-- 8. Verify the setup
SELECT 
    'Locations' as table_name,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM locations

UNION ALL

SELECT 
    'Treatments' as table_name,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM treatments

UNION ALL

SELECT 
    'Location Treatments' as table_name,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM location_treatments

UNION ALL

SELECT 
    'User Profiles' as table_name,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM user_profiles

UNION ALL

SELECT 
    'Treatment Categories' as table_name,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM treatment_categories;
