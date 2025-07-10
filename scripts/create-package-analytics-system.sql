-- Create package analytics and reporting system
-- This enables tracking package performance, revenue, and usage patterns

-- Package analytics table for aggregated data
CREATE TABLE IF NOT EXISTS package_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    analytics_date DATE NOT NULL,
    
    -- Sales metrics
    packages_sold INTEGER DEFAULT 0,
    total_revenue DECIMAL(10,2) DEFAULT 0,
    average_sale_price DECIMAL(10,2) DEFAULT 0,
    
    -- Usage metrics
    sessions_used INTEGER DEFAULT 0,
    sessions_remaining INTEGER DEFAULT 0,
    utilization_rate DECIMAL(5,2) DEFAULT 0, -- percentage of sessions used
    
    -- Client metrics
    active_clients INTEGER DEFAULT 0,
    new_clients INTEGER DEFAULT 0,
    returning_clients INTEGER DEFAULT 0,
    
    -- Expiration metrics
    packages_expired INTEGER DEFAULT 0,
    packages_expiring_soon INTEGER DEFAULT 0, -- within 30 days
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(package_id, location_id, analytics_date)
);

-- Package revenue tracking
CREATE TABLE IF NOT EXISTS package_revenue_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_session_id UUID NOT NULL REFERENCES package_sessions(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    
    -- Revenue details
    package_price DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(50),
    discount_applied DECIMAL(10,2) DEFAULT 0,
    
    -- Timing
    sale_date DATE NOT NULL,
    sale_month VARCHAR(7) NOT NULL, -- YYYY-MM format
    sale_quarter VARCHAR(7) NOT NULL, -- YYYY-Q1 format
    sale_year INTEGER NOT NULL,
    
    -- Staff tracking
    sold_by UUID REFERENCES user_profiles(id),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Package expiration alerts
CREATE TABLE IF NOT EXISTS package_expiration_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_session_id UUID NOT NULL REFERENCES package_sessions(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    
    alert_type VARCHAR(50) NOT NULL, -- 'expiring_soon', 'expired', 'unused_sessions'
    alert_date DATE NOT NULL,
    days_until_expiration INTEGER,
    sessions_remaining INTEGER,
    
    -- Alert status
    is_sent BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP WITH TIME ZONE,
    client_notified BOOLEAN DEFAULT FALSE,
    staff_notified BOOLEAN DEFAULT FALSE,
    
    -- Actions taken
    action_taken VARCHAR(100), -- 'extended', 'renewed', 'refunded', 'ignored'
    action_date TIMESTAMP WITH TIME ZONE,
    action_by UUID REFERENCES user_profiles(id),
    notes TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Package renewal tracking
CREATE TABLE IF NOT EXISTS package_renewals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_session_id UUID NOT NULL REFERENCES package_sessions(id),
    new_session_id UUID NOT NULL REFERENCES package_sessions(id),
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    
    -- Renewal details
    renewal_type VARCHAR(50) NOT NULL, -- 'automatic', 'manual', 'early'
    renewal_reason VARCHAR(100), -- 'expiration', 'low_sessions', 'client_request'
    
    -- Pricing
    original_price DECIMAL(10,2),
    renewal_price DECIMAL(10,2),
    discount_applied DECIMAL(10,2) DEFAULT 0,
    discount_reason VARCHAR(100),
    
    -- Sessions transfer
    sessions_transferred INTEGER DEFAULT 0,
    sessions_added INTEGER DEFAULT 0,
    
    -- Staff tracking
    processed_by UUID REFERENCES user_profiles(id),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_package_analytics_date ON package_analytics(analytics_date);
CREATE INDEX IF NOT EXISTS idx_package_analytics_package ON package_analytics(package_id);
CREATE INDEX IF NOT EXISTS idx_package_analytics_location ON package_analytics(location_id);

CREATE INDEX IF NOT EXISTS idx_revenue_tracking_date ON package_revenue_tracking(sale_date);
CREATE INDEX IF NOT EXISTS idx_revenue_tracking_month ON package_revenue_tracking(sale_month);
CREATE INDEX IF NOT EXISTS idx_revenue_tracking_package ON package_revenue_tracking(package_id);
CREATE INDEX IF NOT EXISTS idx_revenue_tracking_location ON package_revenue_tracking(location_id);

CREATE INDEX IF NOT EXISTS idx_expiration_alerts_date ON package_expiration_alerts(alert_date);
CREATE INDEX IF NOT EXISTS idx_expiration_alerts_type ON package_expiration_alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_expiration_alerts_sent ON package_expiration_alerts(is_sent);

CREATE INDEX IF NOT EXISTS idx_renewals_date ON package_renewals(created_at);
CREATE INDEX IF NOT EXISTS idx_renewals_type ON package_renewals(renewal_type);

-- Function to calculate package analytics
CREATE OR REPLACE FUNCTION calculate_package_analytics(
    target_date DATE DEFAULT CURRENT_DATE,
    target_package_id UUID DEFAULT NULL,
    target_location_id UUID DEFAULT NULL
)
RETURNS TABLE(
    package_id UUID,
    location_id UUID,
    packages_sold BIGINT,
    total_revenue NUMERIC,
    sessions_used BIGINT,
    active_clients BIGINT,
    utilization_rate NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    WITH package_stats AS (
        SELECT 
            ps.package_id,
            ps.location_id,
            COUNT(*) as sold_count,
            SUM(ps.total_paid) as revenue,
            SUM(ps.total_sessions - ps.sessions_remaining) as used_sessions,
            COUNT(DISTINCT ps.client_id) as client_count,
            CASE 
                WHEN SUM(ps.total_sessions) > 0 
                THEN (SUM(ps.total_sessions - ps.sessions_remaining)::NUMERIC / SUM(ps.total_sessions)) * 100
                ELSE 0 
            END as util_rate
        FROM package_sessions ps
        WHERE DATE(ps.purchased_at) = target_date
            AND (target_package_id IS NULL OR ps.package_id = target_package_id)
            AND (target_location_id IS NULL OR ps.location_id = target_location_id)
        GROUP BY ps.package_id, ps.location_id
    )
    SELECT 
        ps.package_id,
        ps.location_id,
        ps.sold_count,
        ps.revenue,
        ps.used_sessions,
        ps.client_count,
        ps.util_rate
    FROM package_stats ps;
END;
$$ LANGUAGE plpgsql;

-- Function to generate expiration alerts
CREATE OR REPLACE FUNCTION generate_expiration_alerts()
RETURNS INTEGER AS $$
DECLARE
    alert_count INTEGER := 0;
    session_record RECORD;
BEGIN
    -- Find sessions expiring in 30 days or less
    FOR session_record IN
        SELECT 
            ps.*,
            (ps.expires_at::DATE - CURRENT_DATE) as days_until_expiration
        FROM package_sessions ps
        WHERE ps.status = 'active'
            AND ps.expires_at::DATE <= CURRENT_DATE + INTERVAL '30 days'
            AND NOT EXISTS (
                SELECT 1 FROM package_expiration_alerts pea
                WHERE pea.package_session_id = ps.id
                    AND pea.alert_date = CURRENT_DATE
                    AND pea.alert_type = 'expiring_soon'
            )
    LOOP
        INSERT INTO package_expiration_alerts (
            package_session_id,
            client_id,
            package_id,
            location_id,
            alert_type,
            alert_date,
            days_until_expiration,
            sessions_remaining
        ) VALUES (
            session_record.id,
            session_record.client_id,
            session_record.package_id,
            session_record.location_id,
            CASE 
                WHEN session_record.days_until_expiration <= 0 THEN 'expired'
                WHEN session_record.days_until_expiration <= 7 THEN 'expiring_soon'
                ELSE 'expiring_soon'
            END,
            CURRENT_DATE,
            session_record.days_until_expiration,
            session_record.sessions_remaining
        );
        
        alert_count := alert_count + 1;
    END LOOP;
    
    RETURN alert_count;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-renew packages
CREATE OR REPLACE FUNCTION auto_renew_package(
    session_id UUID,
    renewal_reason VARCHAR(100) DEFAULT 'expiration'
)
RETURNS UUID AS $$
DECLARE
    original_session package_sessions%ROWTYPE;
    new_session_id UUID;
    package_info packages%ROWTYPE;
BEGIN
    -- Get original session
    SELECT * INTO original_session
    FROM package_sessions
    WHERE id = session_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Package session not found: %', session_id;
    END IF;
    
    -- Get package info
    SELECT * INTO package_info
    FROM packages
    WHERE id = original_session.package_id;
    
    -- Create new session
    INSERT INTO package_sessions (
        client_id,
        package_id,
        location_id,
        total_paid,
        sessions_remaining,
        total_sessions,
        expires_at,
        status,
        payment_method,
        notes
    ) VALUES (
        original_session.client_id,
        original_session.package_id,
        original_session.location_id,
        package_info.total_price,
        package_info.total_sessions,
        package_info.total_sessions,
        CURRENT_DATE + INTERVAL '1 month' * package_info.expires_months,
        'active',
        'auto_renewal',
        'Auto-renewed from session: ' || session_id
    ) RETURNING id INTO new_session_id;
    
    -- Record renewal
    INSERT INTO package_renewals (
        original_session_id,
        new_session_id,
        client_id,
        package_id,
        location_id,
        renewal_type,
        renewal_reason,
        original_price,
        renewal_price,
        sessions_added
    ) VALUES (
        session_id,
        new_session_id,
        original_session.client_id,
        original_session.package_id,
        original_session.location_id,
        'automatic',
        renewal_reason,
        original_session.total_paid,
        package_info.total_price,
        package_info.total_sessions
    );
    
    -- Update original session status
    UPDATE package_sessions
    SET status = 'renewed',
        updated_at = NOW()
    WHERE id = session_id;
    
    RETURN new_session_id;
END;
$$ LANGUAGE plpgsql;

-- Create views for reporting
CREATE OR REPLACE VIEW package_performance_summary AS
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
        WHEN SUM(ps.total_sessions) > 0 
        THEN ROUND((SUM(ps.total_sessions - ps.sessions_remaining)::NUMERIC / SUM(ps.total_sessions)) * 100, 2)
        ELSE 0 
    END as utilization_percentage,
    COUNT(DISTINCT ps.client_id) as unique_clients,
    COUNT(CASE WHEN ps.status = 'active' THEN 1 END) as active_sessions,
    COUNT(CASE WHEN ps.status = 'expired' THEN 1 END) as expired_sessions,
    COUNT(CASE WHEN ps.status = 'completed' THEN 1 END) as completed_sessions
FROM packages p
LEFT JOIN package_sessions ps ON p.id = ps.package_id
LEFT JOIN locations l ON ps.location_id = l.id
WHERE p.is_active = true
GROUP BY p.id, p.name, l.id, l.name
ORDER BY total_revenue DESC NULLS LAST;

-- Monthly revenue view
CREATE OR REPLACE VIEW monthly_package_revenue AS
SELECT 
    DATE_TRUNC('month', ps.purchased_at) as month,
    p.name as package_name,
    l.name as location_name,
    COUNT(ps.id) as packages_sold,
    SUM(ps.total_paid) as revenue,
    AVG(ps.total_paid) as average_price,
    COUNT(DISTINCT ps.client_id) as unique_clients
FROM package_sessions ps
JOIN packages p ON ps.package_id = p.id
JOIN locations l ON ps.location_id = l.id
WHERE ps.purchased_at >= DATE_TRUNC('year', CURRENT_DATE)
GROUP BY DATE_TRUNC('month', ps.purchased_at), p.name, l.name
ORDER BY month DESC, revenue DESC;

-- Client package history view
CREATE OR REPLACE VIEW client_package_history AS
SELECT 
    cp.id as client_id,
    cp.full_name as client_name,
    cp.email,
    p.name as package_name,
    l.name as location_name,
    ps.purchased_at,
    ps.expires_at,
    ps.total_sessions,
    ps.sessions_remaining,
    ps.total_paid,
    ps.status,
    CASE 
        WHEN ps.sessions_remaining = 0 THEN 'Fully Used'
        WHEN ps.expires_at < NOW() THEN 'Expired'
        WHEN ps.expires_at < NOW() + INTERVAL '30 days' THEN 'Expiring Soon'
        ELSE 'Active'
    END as session_status
FROM client_profiles cp
JOIN package_sessions ps ON cp.id = ps.client_id
JOIN packages p ON ps.package_id = p.id
JOIN locations l ON ps.location_id = l.id
ORDER BY ps.purchased_at DESC;

-- Add RLS policies
ALTER TABLE package_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_revenue_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_expiration_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_renewals ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read analytics
CREATE POLICY "Allow authenticated users to read package analytics" ON package_analytics
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read revenue tracking" ON package_revenue_tracking
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read expiration alerts" ON package_expiration_alerts
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read renewals" ON package_renewals
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow service role to manage all data
CREATE POLICY "Allow service role full access to analytics" ON package_analytics
    FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Allow service role full access to revenue tracking" ON package_revenue_tracking
    FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Allow service role full access to expiration alerts" ON package_expiration_alerts
    FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Allow service role full access to renewals" ON package_renewals
    FOR ALL USING (auth.role() = 'service_role');

-- Create sample analytics data
INSERT INTO package_analytics (package_id, location_id, analytics_date, packages_sold, total_revenue, sessions_used, active_clients)
SELECT 
    p.id,
    l.id,
    CURRENT_DATE - INTERVAL '1 day',
    FLOOR(RANDOM() * 10 + 1)::INTEGER,
    FLOOR(RANDOM() * 5000 + 1000)::DECIMAL(10,2),
    FLOOR(RANDOM() * 50 + 10)::INTEGER,
    FLOOR(RANDOM() * 20 + 5)::INTEGER
FROM packages p
CROSS JOIN locations l
WHERE p.is_active = true AND l.is_active = true
LIMIT 10;

-- Generate some expiration alerts
SELECT generate_expiration_alerts();

COMMIT;
