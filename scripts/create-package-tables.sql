-- Create package_products table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(package_id, product_id)
);

-- Create package_locations table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_locations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    custom_price DECIMAL(10,2) NULL, -- Custom price for this package at this location
    assigned_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(package_id, location_id)
);

-- Create package_treatments table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_treatments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(package_id, treatment_id)
);

-- Create package_sessions table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    total_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
    sessions_remaining INTEGER NOT NULL DEFAULT 0,
    total_sessions INTEGER NOT NULL DEFAULT 0,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'completed')),
    payment_method VARCHAR(50),
    payment_reference VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create package_session_usage table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_session_usage (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    package_session_id UUID NOT NULL REFERENCES package_sessions(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_package_products_package_id ON package_products(package_id);
CREATE INDEX IF NOT EXISTS idx_package_products_product_id ON package_products(product_id);
CREATE INDEX IF NOT EXISTS idx_package_locations_package_id ON package_locations(package_id);
CREATE INDEX IF NOT EXISTS idx_package_locations_location_id ON package_locations(location_id);
CREATE INDEX IF NOT EXISTS idx_package_treatments_package_id ON package_treatments(package_id);
CREATE INDEX IF NOT EXISTS idx_package_treatments_treatment_id ON package_treatments(treatment_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_client_id ON package_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_package_id ON package_sessions(package_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_location_id ON package_sessions(location_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_status ON package_sessions(status);
CREATE INDEX IF NOT EXISTS idx_package_session_usage_session_id ON package_session_usage(package_session_id);
CREATE INDEX IF NOT EXISTS idx_package_session_usage_treatment_id ON package_session_usage(treatment_id);

-- Add index for custom_price queries
CREATE INDEX IF NOT EXISTS idx_package_locations_custom_price ON package_locations(custom_price) WHERE custom_price IS NOT NULL;

-- Add RLS policies if RLS is enabled
ALTER TABLE package_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_session_usage ENABLE ROW LEVEL SECURITY;

-- Create policies for package_products
CREATE POLICY IF NOT EXISTS "Enable read access for all users" ON package_products FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Enable insert for authenticated users" ON package_products FOR INSERT WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Enable update for authenticated users" ON package_products FOR UPDATE USING (true);
CREATE POLICY IF NOT EXISTS "Enable delete for authenticated users" ON package_products FOR DELETE USING (true);

-- Create policies for package_locations
CREATE POLICY IF NOT EXISTS "Enable read access for all users" ON package_locations FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Enable insert for authenticated users" ON package_locations FOR INSERT WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Enable update for authenticated users" ON package_locations FOR UPDATE USING (true);
CREATE POLICY IF NOT EXISTS "Enable delete for authenticated users" ON package_locations FOR DELETE USING (true);

-- Create policies for package_treatments
CREATE POLICY IF NOT EXISTS "Enable read access for all users" ON package_treatments FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Enable insert for authenticated users" ON package_treatments FOR INSERT WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Enable update for authenticated users" ON package_treatments FOR UPDATE USING (true);
CREATE POLICY IF NOT EXISTS "Enable delete for authenticated users" ON package_treatments FOR DELETE USING (true);

-- Create policies for package_sessions
CREATE POLICY IF NOT EXISTS "Enable read access for all users" ON package_sessions FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Enable insert for authenticated users" ON package_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Enable update for authenticated users" ON package_sessions FOR UPDATE USING (true);
CREATE POLICY IF NOT EXISTS "Enable delete for authenticated users" ON package_sessions FOR DELETE USING (true);

-- Create policies for package_session_usage
CREATE POLICY IF NOT EXISTS "Enable read access for all users" ON package_session_usage FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Enable insert for authenticated users" ON package_session_usage FOR INSERT WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Enable update for authenticated users" ON package_session_usage FOR UPDATE USING (true);
CREATE POLICY IF NOT EXISTS "Enable delete for authenticated users" ON package_session_usage FOR DELETE USING (true);

-- Add updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER IF NOT EXISTS update_package_products_updated_at BEFORE UPDATE ON package_products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER IF NOT EXISTS update_package_locations_updated_at BEFORE UPDATE ON package_locations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER IF NOT EXISTS update_package_treatments_updated_at BEFORE UPDATE ON package_treatments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER IF NOT EXISTS update_package_sessions_updated_at BEFORE UPDATE ON package_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
