-- Create packages table
CREATE TABLE IF NOT EXISTS packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    total_price DECIMAL(10,2) NOT NULL CHECK (total_price >= 0),
    expires_months INTEGER NOT NULL DEFAULT 6 CHECK (expires_months > 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES user_profiles(id),
    
    CONSTRAINT packages_name_unique UNIQUE(name)
);

-- Create package_treatments table (defines what treatments are in each package)
CREATE TABLE IF NOT EXISTS package_treatments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT package_treatments_unique UNIQUE(package_id, treatment_id)
);

-- Create package_locations table (which locations offer which packages)
CREATE TABLE IF NOT EXISTS package_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assigned_by UUID REFERENCES user_profiles(id),
    
    CONSTRAINT package_locations_unique UNIQUE(package_id, location_id)
);

-- Create package_sessions table (client purchases/memberships)
CREATE TABLE IF NOT EXISTS package_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE RESTRICT,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
    total_paid DECIMAL(10,2) NOT NULL CHECK (total_paid >= 0),
    sessions_remaining INTEGER NOT NULL DEFAULT 0 CHECK (sessions_remaining >= 0),
    total_sessions INTEGER NOT NULL CHECK (total_sessions > 0),
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'completed')),
    payment_method VARCHAR(50),
    payment_reference VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create package_session_usage table (track individual session usage)
CREATE TABLE IF NOT EXISTS package_session_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_session_id UUID NOT NULL REFERENCES package_sessions(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE RESTRICT,
    appointment_id UUID, -- Will reference appointments table when it exists
    used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_packages_active ON packages(is_active);
CREATE INDEX IF NOT EXISTS idx_packages_created_at ON packages(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_package_treatments_package ON package_treatments(package_id);
CREATE INDEX IF NOT EXISTS idx_package_treatments_treatment ON package_treatments(treatment_id);

CREATE INDEX IF NOT EXISTS idx_package_locations_package ON package_locations(package_id);
CREATE INDEX IF NOT EXISTS idx_package_locations_location ON package_locations(location_id);
CREATE INDEX IF NOT EXISTS idx_package_locations_active ON package_locations(is_active);

CREATE INDEX IF NOT EXISTS idx_package_sessions_client ON package_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_package ON package_sessions(package_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_location ON package_sessions(location_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_status ON package_sessions(status);
CREATE INDEX IF NOT EXISTS idx_package_sessions_expires ON package_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_package_session_usage_session ON package_session_usage(package_session_id);
CREATE INDEX IF NOT EXISTS idx_package_session_usage_treatment ON package_session_usage(treatment_id);
CREATE INDEX IF NOT EXISTS idx_package_session_usage_used_at ON package_session_usage(used_at DESC);

-- Add RLS policies
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_session_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies for packages (admin can manage, users can view active)
CREATE POLICY "Admin can manage packages" ON packages
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view active packages" ON packages
    FOR SELECT USING (is_active = true);

-- RLS Policies for package_treatments (admin can manage, users can view)
CREATE POLICY "Admin can manage package treatments" ON package_treatments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view package treatments" ON package_treatments
    FOR SELECT USING (true);

-- RLS Policies for package_locations (admin can manage, users can view active)
CREATE POLICY "Admin can manage package locations" ON package_locations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view active package locations" ON package_locations
    FOR SELECT USING (is_active = true);

-- RLS Policies for package_sessions (users can view their own, admin can view all)
CREATE POLICY "Users can view own package sessions" ON package_sessions
    FOR SELECT USING (
        client_id IN (
            SELECT id FROM clients WHERE email = (
                SELECT email FROM auth.users WHERE id = auth.uid()
            )
        )
    );

CREATE POLICY "Admin can manage all package sessions" ON package_sessions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for package_session_usage (users can view their own, admin can view all)
CREATE POLICY "Users can view own package usage" ON package_session_usage
    FOR SELECT USING (
        package_session_id IN (
            SELECT id FROM package_sessions 
            WHERE client_id IN (
                SELECT id FROM clients WHERE email = (
                    SELECT email FROM auth.users WHERE id = auth.uid()
                )
            )
        )
    );

CREATE POLICY "Admin can manage all package usage" ON package_session_usage
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_packages_updated_at 
    BEFORE UPDATE ON packages 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_package_locations_updated_at 
    BEFORE UPDATE ON package_locations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_package_sessions_updated_at 
    BEFORE UPDATE ON package_sessions 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert some sample data for testing
INSERT INTO packages (name, description, total_price, expires_months, created_by) VALUES
('Glow Starter Package', 'Perfect for new clients - includes 2 signature facials and 1 dermaplaning treatment', 299.00, 6, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1)),
('Ultimate Renewal Package', 'Complete skin transformation - 3 HydraFacials, 2 chemical peels, and 1 microneedling session', 899.00, 12, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1)),
('Monthly Maintenance Package', 'Keep your skin glowing - 1 facial and 1 add-on treatment per month', 149.00, 3, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1))
ON CONFLICT (name) DO NOTHING;

-- Link packages to treatments (using existing treatment data)
DO $$
DECLARE
    glow_package_id UUID;
    ultimate_package_id UUID;
    monthly_package_id UUID;
    facial_treatment_id UUID;
    dermaplaning_treatment_id UUID;
    hydrafacial_treatment_id UUID;
    chemical_peel_treatment_id UUID;
    microneedling_treatment_id UUID;
BEGIN
    -- Get package IDs
    SELECT id INTO glow_package_id FROM packages WHERE name = 'Glow Starter Package';
    SELECT id INTO ultimate_package_id FROM packages WHERE name = 'Ultimate Renewal Package';
    SELECT id INTO monthly_package_id FROM packages WHERE name = 'Monthly Maintenance Package';
    
    -- Get treatment IDs (using ILIKE to match partial names)
    SELECT id INTO facial_treatment_id FROM treatments WHERE name ILIKE '%facial%' AND is_active = true LIMIT 1;
    SELECT id INTO dermaplaning_treatment_id FROM treatments WHERE name ILIKE '%dermaplaning%' AND is_active = true LIMIT 1;
    SELECT id INTO hydrafacial_treatment_id FROM treatments WHERE name ILIKE '%hydra%' AND is_active = true LIMIT 1;
    SELECT id INTO chemical_peel_treatment_id FROM treatments WHERE name ILIKE '%peel%' AND is_active = true LIMIT 1;
    SELECT id INTO microneedling_treatment_id FROM treatments WHERE name ILIKE '%microneedling%' OR name ILIKE '%micro%' AND is_active = true LIMIT 1;
    
    -- If we don't find specific treatments, use any available treatments
    IF facial_treatment_id IS NULL THEN
        SELECT id INTO facial_treatment_id FROM treatments WHERE is_active = true ORDER BY name LIMIT 1;
    END IF;
    
    -- Insert package treatments
    IF glow_package_id IS NOT NULL AND facial_treatment_id IS NOT NULL THEN
        INSERT INTO package_treatments (package_id, treatment_id, quantity) VALUES
        (glow_package_id, facial_treatment_id, 2)
        ON CONFLICT (package_id, treatment_id) DO NOTHING;
        
        IF dermaplaning_treatment_id IS NOT NULL THEN
            INSERT INTO package_treatments (package_id, treatment_id, quantity) VALUES
            (glow_package_id, dermaplaning_treatment_id, 1)
            ON CONFLICT (package_id, treatment_id) DO NOTHING;
        END IF;
    END IF;
    
    IF ultimate_package_id IS NOT NULL THEN
        IF hydrafacial_treatment_id IS NOT NULL THEN
            INSERT INTO package_treatments (package_id, treatment_id, quantity) VALUES
            (ultimate_package_id, hydrafacial_treatment_id, 3)
            ON CONFLICT (package_id, treatment_id) DO NOTHING;
        END IF;
        
        IF chemical_peel_treatment_id IS NOT NULL THEN
            INSERT INTO package_treatments (package_id, treatment_id, quantity) VALUES
            (ultimate_package_id, chemical_peel_treatment_id, 2)
            ON CONFLICT (package_id, treatment_id) DO NOTHING;
        END IF;
        
        IF microneedling_treatment_id IS NOT NULL THEN
            INSERT INTO package_treatments (package_id, treatment_id, quantity) VALUES
            (ultimate_package_id, microneedling_treatment_id, 1)
            ON CONFLICT (package_id, treatment_id) DO NOTHING;
        END IF;
    END IF;
    
    IF monthly_package_id IS NOT NULL AND facial_treatment_id IS NOT NULL THEN
        INSERT INTO package_treatments (package_id, treatment_id, quantity) VALUES
        (monthly_package_id, facial_treatment_id, 1)
        ON CONFLICT (package_id, treatment_id) DO NOTHING;
    END IF;
END $$;

-- Assign packages to all active locations
INSERT INTO package_locations (package_id, location_id, assigned_by)
SELECT p.id, l.id, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1)
FROM packages p
CROSS JOIN locations l
WHERE p.is_active = true AND l.is_active = true
ON CONFLICT (package_id, location_id) DO NOTHING;

COMMIT;
