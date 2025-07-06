-- Comprehensive Locations Table Repair Script
-- This script will create the locations table and fix any issues

-- 1. Create locations table if it doesn't exist
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_locations_slug ON locations(slug);
CREATE INDEX IF NOT EXISTS idx_locations_is_active ON locations(is_active);
CREATE INDEX IF NOT EXISTS idx_locations_city_state ON locations(city, state);
CREATE INDEX IF NOT EXISTS idx_locations_created_at ON locations(created_at);

-- 3. Add missing columns if they don't exist
DO $$
BEGIN
    -- Check and add is_active column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'is_active') THEN
        ALTER TABLE locations ADD COLUMN is_active BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added is_active column';
    END IF;
    
    -- Check and add updated_at column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'updated_at') THEN
        ALTER TABLE locations ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Added updated_at column';
    END IF;
    
    -- Check and add description column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'description') THEN
        ALTER TABLE locations ADD COLUMN description TEXT;
        RAISE NOTICE 'Added description column';
    END IF;
END $$;

-- 4. Fix any NULL is_active values
UPDATE locations SET is_active = true WHERE is_active IS NULL;

-- 5. Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 6. Create trigger for updated_at
DROP TRIGGER IF EXISTS update_locations_updated_at ON locations;
CREATE TRIGGER update_locations_updated_at
    BEFORE UPDATE ON locations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 7. Enable RLS (Row Level Security)
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

-- 8. Create RLS policies
DROP POLICY IF EXISTS "Enable read access for all users" ON locations;
CREATE POLICY "Enable read access for all users" ON locations
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON locations;
CREATE POLICY "Enable insert for authenticated users only" ON locations
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for authenticated users only" ON locations;
CREATE POLICY "Enable update for authenticated users only" ON locations
    FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable delete for authenticated users only" ON locations;
CREATE POLICY "Enable delete for authenticated users only" ON locations
    FOR DELETE USING (auth.role() = 'authenticated');

-- 9. Grant necessary permissions
GRANT ALL ON locations TO authenticated;
GRANT SELECT ON locations TO anon;

-- 10. Create related tables if they don't exist
CREATE TABLE IF NOT EXISTS location_treatments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL,
    price DECIMAL(10,2),
    duration_minutes INTEGER,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(location_id, treatment_id)
);

CREATE TABLE IF NOT EXISTS location_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL,
    price DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(location_id, addon_id)
);

CREATE TABLE IF NOT EXISTS user_location_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'staff',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, location_id)
);

-- 11. Enable RLS on related tables
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_location_assignments ENABLE ROW LEVEL SECURITY;

-- 12. Create RLS policies for related tables
-- Location Treatments policies
DROP POLICY IF EXISTS "Enable read access for location_treatments" ON location_treatments;
CREATE POLICY "Enable read access for location_treatments" ON location_treatments
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for location_treatments" ON location_treatments;
CREATE POLICY "Enable insert for location_treatments" ON location_treatments
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for location_treatments" ON location_treatments;
CREATE POLICY "Enable update for location_treatments" ON location_treatments
    FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable delete for location_treatments" ON location_treatments;
CREATE POLICY "Enable delete for location_treatments" ON location_treatments
    FOR DELETE USING (auth.role() = 'authenticated');

-- Location Addons policies
DROP POLICY IF EXISTS "Enable read access for location_addons" ON location_addons;
CREATE POLICY "Enable read access for location_addons" ON location_addons
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for location_addons" ON location_addons;
CREATE POLICY "Enable insert for location_addons" ON location_addons
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for location_addons" ON location_addons;
CREATE POLICY "Enable update for location_addons" ON location_addons
    FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable delete for location_addons" ON location_addons;
CREATE POLICY "Enable delete for location_addons" ON location_addons
    FOR DELETE USING (auth.role() = 'authenticated');

-- User Location Assignments policies
DROP POLICY IF EXISTS "Enable read access for user_location_assignments" ON user_location_assignments;
CREATE POLICY "Enable read access for user_location_assignments" ON user_location_assignments
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable insert for user_location_assignments" ON user_location_assignments;
CREATE POLICY "Enable insert for user_location_assignments" ON user_location_assignments
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable update for user_location_assignments" ON user_location_assignments;
CREATE POLICY "Enable update for user_location_assignments" ON user_location_assignments
    FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Enable delete for user_location_assignments" ON user_location_assignments;
CREATE POLICY "Enable delete for user_location_assignments" ON user_location_assignments
    FOR DELETE USING (auth.role() = 'authenticated');

-- 13. Grant permissions on related tables
GRANT ALL ON location_treatments TO authenticated;
GRANT SELECT ON location_treatments TO anon;

GRANT ALL ON location_addons TO authenticated;
GRANT SELECT ON location_addons TO anon;

GRANT ALL ON user_location_assignments TO authenticated;
GRANT SELECT ON user_location_assignments TO anon;

-- 14. Final status check
DO $$
DECLARE
    location_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations;
    
    RAISE NOTICE '🔧 REPAIR COMPLETED:';
    RAISE NOTICE '   ✅ locations table created/verified';
    RAISE NOTICE '   ✅ Indexes created';
    RAISE NOTICE '   ✅ RLS policies configured';
    RAISE NOTICE '   ✅ Related tables created';
    RAISE NOTICE '   📊 Current location count: %', location_count;
    
    IF location_count = 0 THEN
        RAISE NOTICE '   ⚠️  Table is empty - run create-sample-locations.sql to add sample data';
    ELSE
        RAISE NOTICE '   ✅ Table has data';
    END IF;
END $$;
