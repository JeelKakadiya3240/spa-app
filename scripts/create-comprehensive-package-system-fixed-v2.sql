-- Create comprehensive package system with treatments and products
-- Fixed version to handle existing triggers and correct table references

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_packages_updated_at ON packages;
DROP TRIGGER IF EXISTS update_package_sessions_updated_at ON package_sessions;
DROP TRIGGER IF EXISTS update_package_locations_updated_at ON package_locations;

-- Main packages table
CREATE TABLE IF NOT EXISTS public.packages (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    name CHARACTER VARYING(255) NOT NULL,
    description TEXT NULL,
    total_price NUMERIC(10, 2) NOT NULL,
    expires_months INTEGER NOT NULL DEFAULT 6,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    created_by UUID NULL,
    CONSTRAINT packages_pkey PRIMARY KEY (id),
    CONSTRAINT packages_name_unique UNIQUE (name),
    CONSTRAINT packages_created_by_fkey FOREIGN KEY (created_by) REFERENCES user_profiles (id),
    CONSTRAINT packages_expires_months_check CHECK ((expires_months > 0)),
    CONSTRAINT packages_total_price_check CHECK ((total_price >= (0)::numeric))
) TABLESPACE pg_default;

-- Package treatments junction table
CREATE TABLE IF NOT EXISTS public.package_treatments (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL,
    treatment_id UUID NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_treatments_pkey PRIMARY KEY (id),
    CONSTRAINT package_treatments_unique UNIQUE (package_id, treatment_id),
    CONSTRAINT package_treatments_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE,
    CONSTRAINT package_treatments_treatment_id_fkey FOREIGN KEY (treatment_id) REFERENCES treatments (id) ON DELETE CASCADE,
    CONSTRAINT package_treatments_quantity_check CHECK ((quantity > 0))
) TABLESPACE pg_default;

-- Package products junction table
CREATE TABLE IF NOT EXISTS public.package_products (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL,
    product_id UUID NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITHOUT TIME ZONE NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_products_pkey PRIMARY KEY (id),
    CONSTRAINT package_products_unique UNIQUE (package_id, product_id),
    CONSTRAINT package_products_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE,
    CONSTRAINT package_products_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT package_products_quantity_check CHECK ((quantity > 0))
) TABLESPACE pg_default;

-- Package locations junction table
CREATE TABLE IF NOT EXISTS public.package_locations (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL,
    location_id UUID NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    assigned_by UUID NULL,
    CONSTRAINT package_locations_pkey PRIMARY KEY (id),
    CONSTRAINT package_locations_unique UNIQUE (package_id, location_id),
    CONSTRAINT package_locations_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES user_profiles (id),
    CONSTRAINT package_locations_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE CASCADE,
    CONSTRAINT package_locations_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Package sessions (client purchases) - FIXED to use client_profiles
CREATE TABLE IF NOT EXISTS public.package_sessions (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL,
    package_id UUID NOT NULL,
    location_id UUID NOT NULL,
    total_paid NUMERIC(10, 2) NOT NULL,
    sessions_remaining INTEGER NOT NULL DEFAULT 0,
    total_sessions INTEGER NOT NULL,
    purchased_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status CHARACTER VARYING(20) NOT NULL DEFAULT 'active'::character varying,
    payment_method CHARACTER VARYING(50) NULL,
    payment_reference CHARACTER VARYING(255) NULL,
    notes TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_sessions_pkey PRIMARY KEY (id),
    CONSTRAINT package_sessions_client_id_fkey FOREIGN KEY (client_id) REFERENCES client_profiles (id) ON DELETE CASCADE,
    CONSTRAINT package_sessions_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE RESTRICT,
    CONSTRAINT package_sessions_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE RESTRICT,
    CONSTRAINT package_sessions_total_sessions_check CHECK ((total_sessions > 0)),
    CONSTRAINT package_sessions_sessions_remaining_check CHECK ((sessions_remaining >= 0)),
    CONSTRAINT package_sessions_status_check CHECK (
        (status)::text = ANY (
            ARRAY[
                'active'::character varying,
                'expired'::character varying,
                'cancelled'::character varying,
                'completed'::character varying
            ]::text[]
        )
    ),
    CONSTRAINT package_sessions_total_paid_check CHECK ((total_paid >= (0)::numeric))
) TABLESPACE pg_default;

-- Package session usage tracking
CREATE TABLE IF NOT EXISTS public.package_session_usage (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    package_session_id UUID NOT NULL,
    treatment_id UUID NOT NULL,
    appointment_id UUID NULL,
    used_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    location_id UUID NOT NULL,
    notes TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_session_usage_pkey PRIMARY KEY (id),
    CONSTRAINT package_session_usage_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE RESTRICT,
    CONSTRAINT package_session_usage_package_session_id_fkey FOREIGN KEY (package_session_id) REFERENCES package_sessions (id) ON DELETE CASCADE,
    CONSTRAINT package_session_usage_treatment_id_fkey FOREIGN KEY (treatment_id) REFERENCES treatments (id) ON DELETE RESTRICT
) TABLESPACE pg_default;

-- Package revenue tracking - FIXED to use client_profiles
CREATE TABLE IF NOT EXISTS public.package_revenue_tracking (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    package_session_id UUID NOT NULL,
    package_id UUID NOT NULL,
    location_id UUID NOT NULL,
    client_id UUID NOT NULL,
    package_price NUMERIC(10, 2) NOT NULL,
    amount_paid NUMERIC(10, 2) NOT NULL,
    payment_method CHARACTER VARYING(50) NULL,
    discount_applied NUMERIC(10, 2) NULL DEFAULT 0,
    sale_date DATE NOT NULL,
    sale_month CHARACTER VARYING(7) NOT NULL,
    sale_quarter CHARACTER VARYING(7) NOT NULL,
    sale_year INTEGER NOT NULL,
    sold_by UUID NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_revenue_tracking_pkey PRIMARY KEY (id),
    CONSTRAINT package_revenue_tracking_client_id_fkey FOREIGN KEY (client_id) REFERENCES client_profiles (id) ON DELETE CASCADE,
    CONSTRAINT package_revenue_tracking_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE CASCADE,
    CONSTRAINT package_revenue_tracking_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE,
    CONSTRAINT package_revenue_tracking_package_session_id_fkey FOREIGN KEY (package_session_id) REFERENCES package_sessions (id) ON DELETE CASCADE,
    CONSTRAINT package_revenue_tracking_sold_by_fkey FOREIGN KEY (sold_by) REFERENCES user_profiles (id)
) TABLESPACE pg_default;

-- Package renewals tracking - FIXED to use client_profiles
CREATE TABLE IF NOT EXISTS public.package_renewals (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    original_session_id UUID NOT NULL,
    new_session_id UUID NOT NULL,
    client_id UUID NOT NULL,
    package_id UUID NOT NULL,
    location_id UUID NOT NULL,
    renewal_type CHARACTER VARYING(50) NOT NULL,
    renewal_reason CHARACTER VARYING(100) NULL,
    original_price NUMERIC(10, 2) NULL,
    renewal_price NUMERIC(10, 2) NULL,
    discount_applied NUMERIC(10, 2) NULL DEFAULT 0,
    discount_reason CHARACTER VARYING(100) NULL,
    sessions_transferred INTEGER NULL DEFAULT 0,
    sessions_added INTEGER NULL DEFAULT 0,
    processed_by UUID NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_renewals_pkey PRIMARY KEY (id),
    CONSTRAINT package_renewals_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE CASCADE,
    CONSTRAINT package_renewals_new_session_id_fkey FOREIGN KEY (new_session_id) REFERENCES package_sessions (id),
    CONSTRAINT package_renewals_client_id_fkey FOREIGN KEY (client_id) REFERENCES client_profiles (id) ON DELETE CASCADE,
    CONSTRAINT package_renewals_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE,
    CONSTRAINT package_renewals_processed_by_fkey FOREIGN KEY (processed_by) REFERENCES user_profiles (id),
    CONSTRAINT package_renewals_original_session_id_fkey FOREIGN KEY (original_session_id) REFERENCES package_sessions (id)
) TABLESPACE pg_default;

-- Package expiration alerts - FIXED to use client_profiles
CREATE TABLE IF NOT EXISTS public.package_expiration_alerts (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    package_session_id UUID NOT NULL,
    client_id UUID NOT NULL,
    package_id UUID NOT NULL,
    location_id UUID NOT NULL,
    alert_type CHARACTER VARYING(50) NOT NULL,
    alert_date DATE NOT NULL,
    days_until_expiration INTEGER NULL,
    sessions_remaining INTEGER NULL,
    is_sent BOOLEAN NULL DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE NULL,
    client_notified BOOLEAN NULL DEFAULT false,
    staff_notified BOOLEAN NULL DEFAULT false,
    action_taken CHARACTER VARYING(100) NULL,
    action_date TIMESTAMP WITH TIME ZONE NULL,
    action_by UUID NULL,
    notes TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_expiration_alerts_pkey PRIMARY KEY (id),
    CONSTRAINT package_expiration_alerts_action_by_fkey FOREIGN KEY (action_by) REFERENCES user_profiles (id),
    CONSTRAINT package_expiration_alerts_client_id_fkey FOREIGN KEY (client_id) REFERENCES client_profiles (id) ON DELETE CASCADE,
    CONSTRAINT package_expiration_alerts_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE CASCADE,
    CONSTRAINT package_expiration_alerts_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE,
    CONSTRAINT package_expiration_alerts_package_session_id_fkey FOREIGN KEY (package_session_id) REFERENCES package_sessions (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Package analytics
CREATE TABLE IF NOT EXISTS public.package_analytics (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL,
    location_id UUID NOT NULL,
    analytics_date DATE NOT NULL,
    packages_sold INTEGER NULL DEFAULT 0,
    total_revenue NUMERIC(10, 2) NULL DEFAULT 0,
    average_sale_price NUMERIC(10, 2) NULL DEFAULT 0,
    sessions_used INTEGER NULL DEFAULT 0,
    sessions_remaining INTEGER NULL DEFAULT 0,
    utilization_rate NUMERIC(5, 2) NULL DEFAULT 0,
    active_clients INTEGER NULL DEFAULT 0,
    new_clients INTEGER NULL DEFAULT 0,
    returning_clients INTEGER NULL DEFAULT 0,
    packages_expired INTEGER NULL DEFAULT 0,
    packages_expiring_soon INTEGER NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CONSTRAINT package_analytics_pkey PRIMARY KEY (id),
    CONSTRAINT package_analytics_package_id_location_id_analytics_date_key UNIQUE (package_id, location_id, analytics_date),
    CONSTRAINT package_analytics_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE CASCADE,
    CONSTRAINT package_analytics_package_id_fkey FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_packages_active ON public.packages USING btree (is_active) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_packages_created_at ON public.packages USING btree (created_at DESC) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_package_treatments_package ON public.package_treatments USING btree (package_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_treatments_treatment ON public.package_treatments USING btree (treatment_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_package_products_package ON public.package_products USING btree (package_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_products_product ON public.package_products USING btree (product_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_package_locations_package ON public.package_locations USING btree (package_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_locations_location ON public.package_locations USING btree (location_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_locations_active ON public.package_locations USING btree (is_active) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_package_sessions_client ON public.package_sessions USING btree (client_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_sessions_package ON public.package_sessions USING btree (package_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_sessions_location ON public.package_sessions USING btree (location_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_sessions_status ON public.package_sessions USING btree (status) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_sessions_expires ON public.package_sessions USING btree (expires_at) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_package_session_usage_session ON public.package_session_usage USING btree (package_session_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_session_usage_treatment ON public.package_session_usage USING btree (treatment_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_session_usage_used_at ON public.package_session_usage USING btree (used_at DESC) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_revenue_tracking_date ON public.package_revenue_tracking USING btree (sale_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_revenue_tracking_month ON public.package_revenue_tracking USING btree (sale_month) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_revenue_tracking_package ON public.package_revenue_tracking USING btree (package_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_revenue_tracking_location ON public.package_revenue_tracking USING btree (location_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_renewals_date ON public.package_renewals USING btree (created_at) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_renewals_type ON public.package_renewals USING btree (renewal_type) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_expiration_alerts_date ON public.package_expiration_alerts USING btree (alert_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_expiration_alerts_type ON public.package_expiration_alerts USING btree (alert_type) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_expiration_alerts_sent ON public.package_expiration_alerts USING btree (is_sent) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_package_analytics_date ON public.package_analytics USING btree (analytics_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_analytics_package ON public.package_analytics USING btree (package_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_package_analytics_location ON public.package_analytics USING btree (location_id) TABLESPACE pg_default;

-- Create triggers for updated_at columns (only if the function exists)
DO $$
BEGIN
    -- Check if the update_updated_at_column function exists
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
        -- Create triggers
        CREATE TRIGGER update_packages_updated_at 
            BEFORE UPDATE ON packages 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

        CREATE TRIGGER update_package_sessions_updated_at 
            BEFORE UPDATE ON package_sessions 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

        CREATE TRIGGER update_package_locations_updated_at 
            BEFORE UPDATE ON package_locations 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    ELSE
        -- Create the function if it doesn't exist
        CREATE OR REPLACE FUNCTION update_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.updated_at = NOW();
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;

        -- Now create the triggers
        CREATE TRIGGER update_packages_updated_at 
            BEFORE UPDATE ON packages 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

        CREATE TRIGGER update_package_sessions_updated_at 
            BEFORE UPDATE ON package_sessions 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

        CREATE TRIGGER update_package_locations_updated_at 
            BEFORE UPDATE ON package_locations 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- Create package performance summary view - FIXED to use client_profiles
CREATE OR REPLACE VIEW public.package_performance_summary AS
SELECT 
    p.id as package_id,
    p.name as package_name,
    l.name as location_name,
    COUNT(ps.id) as total_sold,
    SUM(ps.total_paid) as total_revenue,
    AVG(ps.total_paid) as average_sale_price,
    SUM(ps.total_sessions - ps.sessions_remaining) as sessions_used,
    SUM(ps.total_sessions) as total_sessions_available,
    CASE 
        WHEN SUM(ps.total_sessions) > 0 THEN 
            ROUND(
                SUM(ps.total_sessions - ps.sessions_remaining)::numeric / 
                SUM(ps.total_sessions)::numeric * 100::numeric, 
                2
            )
        ELSE 0::numeric
    END as utilization_percentage,
    COUNT(DISTINCT ps.client_id) as unique_clients,
    COUNT(CASE WHEN ps.status::text = 'active'::text THEN 1 ELSE NULL END) as active_sessions,
    COUNT(CASE WHEN ps.status::text = 'expired'::text THEN 1 ELSE NULL END) as expired_sessions,
    COUNT(CASE WHEN ps.status::text = 'completed'::text THEN 1 ELSE NULL END) as completed_sessions
FROM packages p
LEFT JOIN package_sessions ps ON p.id = ps.package_id
LEFT JOIN locations l ON ps.location_id = l.id
WHERE p.is_active = true
GROUP BY p.id, p.name, l.id, l.name
ORDER BY SUM(ps.total_paid) DESC NULLS LAST;

-- Enable RLS on all tables
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_session_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_revenue_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_renewals ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_expiration_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_analytics ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admin can manage packages" ON packages;
DROP POLICY IF EXISTS "Users can view active packages" ON packages;
DROP POLICY IF EXISTS "Admin can manage package treatments" ON package_treatments;
DROP POLICY IF EXISTS "Users can view package treatments" ON package_treatments;
DROP POLICY IF EXISTS "Admin can manage package products" ON package_products;
DROP POLICY IF EXISTS "Users can view package products" ON package_products;
DROP POLICY IF EXISTS "Admin can manage package locations" ON package_locations;
DROP POLICY IF EXISTS "Users can view active package locations" ON package_locations;
DROP POLICY IF EXISTS "Users can view own package sessions" ON package_sessions;
DROP POLICY IF EXISTS "Admin can manage all package sessions" ON package_sessions;
DROP POLICY IF EXISTS "Users can view own package usage" ON package_session_usage;
DROP POLICY IF EXISTS "Admin can manage all package usage" ON package_session_usage;
DROP POLICY IF EXISTS "Admin can manage revenue tracking" ON package_revenue_tracking;
DROP POLICY IF EXISTS "Admin can manage renewals" ON package_renewals;
DROP POLICY IF EXISTS "Admin can manage expiration alerts" ON package_expiration_alerts;
DROP POLICY IF EXISTS "Admin can manage analytics" ON package_analytics;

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

-- RLS Policies for package_products (admin can manage, users can view)
CREATE POLICY "Admin can manage package products" ON package_products
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view package products" ON package_products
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
            SELECT id FROM client_profiles WHERE email = (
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
                SELECT id FROM client_profiles WHERE email = (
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

-- RLS Policies for revenue tracking (admin only)
CREATE POLICY "Admin can manage revenue tracking" ON package_revenue_tracking
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for renewals (admin only)
CREATE POLICY "Admin can manage renewals" ON package_renewals
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for expiration alerts (admin only)
CREATE POLICY "Admin can manage expiration alerts" ON package_expiration_alerts
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for analytics (admin only)
CREATE POLICY "Admin can manage analytics" ON package_analytics
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Insert sample packages
INSERT INTO packages (name, description, total_price, expires_months, created_by) VALUES
('Glow Starter Package', 'Perfect for new clients - includes 2 signature facials and 1 dermaplaning treatment', 299.00, 6, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1)),
('Ultimate Renewal Package', 'Complete skin transformation - 3 HydraFacials, 2 chemical peels, and 1 microneedling session', 899.00, 12, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1)),
('Monthly Maintenance Package', 'Keep your skin glowing - 1 facial and 1 add-on treatment per month', 149.00, 3, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1)),
('Luxury Spa Experience', 'Premium package with 2 luxury facials, 1 massage, and premium skincare products', 599.00, 9, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1)),
('Anti-Aging Intensive', 'Advanced anti-aging treatments including microneedling, chemical peels, and LED therapy', 1299.00, 12, (SELECT id FROM user_profiles WHERE role = 'admin' LIMIT 1))
ON CONFLICT (name) DO NOTHING;

-- Create sample package sessions for testing (using existing client_profiles)
DO $$
DECLARE
    sample_client_id UUID;
    sample_package_id UUID;
    sample_location_id UUID;
BEGIN
    -- Get a sample client
    SELECT id INTO sample_client_id FROM client_profiles LIMIT 1;
    
    -- Get a sample package
    SELECT id INTO sample_package_id FROM packages LIMIT 1;
    
    -- Get a sample location
    SELECT id INTO sample_location_id FROM locations LIMIT 1;
    
    -- Only create sample data if we have the required records
    IF sample_client_id IS NOT NULL AND sample_package_id IS NOT NULL AND sample_location_id IS NOT NULL THEN
        INSERT INTO package_sessions (
            client_id, 
            package_id, 
            location_id, 
            total_paid, 
            sessions_remaining, 
            total_sessions, 
            expires_at
        ) VALUES (
            sample_client_id,
            sample_package_id,
            sample_location_id,
            299.00,
            5,
            6,
            NOW() + INTERVAL '6 months'
        );
    END IF;
END $$;

COMMIT;
