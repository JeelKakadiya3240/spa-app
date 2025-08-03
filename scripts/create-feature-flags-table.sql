-- Create feature flags table and system
-- This enables dynamic feature toggling and gradual rollouts

-- Create feature_flags table
CREATE TABLE IF NOT EXISTS feature_flags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    is_enabled BOOLEAN DEFAULT false,
    rollout_percentage INTEGER DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
    target_roles TEXT[] DEFAULT '{}',
    target_users UUID[] DEFAULT '{}',
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES user_profiles(id),
    updated_by UUID REFERENCES user_profiles(id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_feature_flags_enabled ON feature_flags(is_enabled);
CREATE INDEX IF NOT EXISTS idx_feature_flags_active ON feature_flags(is_active);
CREATE INDEX IF NOT EXISTS idx_feature_flags_rollout ON feature_flags(rollout_percentage);
CREATE INDEX IF NOT EXISTS idx_feature_flags_roles ON feature_flags USING GIN(target_roles);

-- Create function to check if feature is enabled for a user
CREATE OR REPLACE FUNCTION is_feature_enabled(
    flag_id TEXT,
    user_id UUID DEFAULT NULL,
    user_role TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    flag_record feature_flags%ROWTYPE;
    user_hash INTEGER;
    user_percentile INTEGER;
BEGIN
    -- Get the feature flag
    SELECT * INTO flag_record 
    FROM feature_flags 
    WHERE id = flag_id AND is_active = true;
    
    -- If flag doesn't exist or is disabled, return false
    IF NOT FOUND OR NOT flag_record.is_enabled THEN
        RETURN false;
    END IF;
    
    -- Check if flag has expired
    IF flag_record.end_date IS NOT NULL AND flag_record.end_date < NOW() THEN
        RETURN false;
    END IF;
    
    -- Check if flag hasn't started yet
    IF flag_record.start_date IS NOT NULL AND flag_record.start_date > NOW() THEN
        RETURN false;
    END IF;
    
    -- Check role targeting
    IF array_length(flag_record.target_roles, 1) > 0 AND user_role IS NOT NULL THEN
        IF NOT (user_role = ANY(flag_record.target_roles)) THEN
            RETURN false;
        END IF;
    END IF;
    
    -- Check user targeting
    IF array_length(flag_record.target_users, 1) > 0 AND user_id IS NOT NULL THEN
        IF NOT (user_id = ANY(flag_record.target_users)) THEN
            RETURN false;
        END IF;
    END IF;
    
    -- Check rollout percentage
    IF flag_record.rollout_percentage < 100 AND user_id IS NOT NULL THEN
        -- Create a deterministic hash from user_id
        user_hash := abs(hashtext(user_id::text));
        user_percentile := user_hash % 100;
        
        IF user_percentile >= flag_record.rollout_percentage THEN
            RETURN false;
        END IF;
    END IF;
    
    RETURN true;
END;
$$ LANGUAGE plpgsql STABLE;

-- Insert default feature flags
INSERT INTO feature_flags (id, name, description, is_enabled, rollout_percentage, target_roles) VALUES
('advanced-booking', 'Advanced Booking System', 'Enable advanced booking features with room and equipment selection', true, 100, ARRAY['admin', 'manager', 'staff']),
('package-management', 'Package Management', 'Enable treatment package creation and management', true, 100, ARRAY['admin', 'manager']),
('inventory-tracking', 'Inventory Tracking', 'Enable product inventory tracking and low stock alerts', true, 80, ARRAY['admin', 'manager', 'staff']),
('client-portal', 'Client Portal', 'Enable client self-service portal for bookings and account management', false, 0, ARRAY['client']),
('analytics-dashboard', 'Analytics Dashboard', 'Enable advanced analytics and reporting dashboard', true, 50, ARRAY['admin', 'manager'])
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    is_enabled = EXCLUDED.is_enabled,
    rollout_percentage = EXCLUDED.rollout_percentage,
    target_roles = EXCLUDED.target_roles,
    updated_at = NOW();

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_feature_flags_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_feature_flags_updated_at
    BEFORE UPDATE ON feature_flags
    FOR EACH ROW
    EXECUTE FUNCTION update_feature_flags_updated_at();

-- Grant permissions
GRANT SELECT ON feature_flags TO authenticated;
GRANT ALL ON feature_flags TO service_role;

-- Test the function
SELECT 
    id,
    name,
    is_enabled,
    rollout_percentage,
    is_feature_enabled(id, gen_random_uuid(), 'admin') as enabled_for_admin,
    is_feature_enabled(id, gen_random_uuid(), 'staff') as enabled_for_staff
FROM feature_flags 
WHERE is_active = true
ORDER BY name;

SELECT 'Feature flags system created successfully' as status;
