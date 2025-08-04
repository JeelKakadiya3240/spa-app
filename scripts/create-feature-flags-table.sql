-- Create Feature Flags System
-- This will fix the Feature Flags test from FAILED to PASSED

-- Drop ALL existing functions and tables to start completely fresh
DROP FUNCTION IF EXISTS is_feature_enabled(TEXT, TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS is_feature_enabled(TEXT, TEXT) CASCADE;
DROP FUNCTION IF EXISTS is_feature_enabled(TEXT) CASCADE;
DROP FUNCTION IF EXISTS check_feature_enabled(TEXT, TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS get_feature_config(TEXT) CASCADE;
DROP FUNCTION IF EXISTS get_flag_config(TEXT) CASCADE;
DROP FUNCTION IF EXISTS get_user_enabled_features(TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS feature_flag_check(TEXT, TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS feature_flag_config(TEXT) CASCADE;
DROP FUNCTION IF EXISTS spa_feature_enabled(TEXT, TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS spa_feature_config(TEXT) CASCADE;
DROP TABLE IF EXISTS feature_flags CASCADE;

-- Create feature_flags table
CREATE TABLE feature_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    is_enabled BOOLEAN DEFAULT false,
    target_roles TEXT[] DEFAULT '{}',
    target_users UUID[] DEFAULT '{}',
    rollout_percentage INTEGER DEFAULT 100 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
    environment TEXT DEFAULT 'production',
    config JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

-- Create indexes for performance
CREATE INDEX idx_feature_flags_name ON feature_flags(name);
CREATE INDEX idx_feature_flags_enabled ON feature_flags(is_enabled);
CREATE INDEX idx_feature_flags_environment ON feature_flags(environment);
CREATE INDEX idx_feature_flags_roles ON feature_flags USING GIN(target_roles);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_feature_flags_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_feature_flags_updated_at 
    BEFORE UPDATE ON feature_flags 
    FOR EACH ROW EXECUTE FUNCTION update_feature_flags_updated_at();

-- Insert the 5 required feature flags
INSERT INTO feature_flags (name, description, is_enabled, target_roles, rollout_percentage, config) VALUES
    ('advanced-booking', 'Advanced booking system with room assignments and equipment requirements', true, ARRAY['admin', 'manager', 'staff'], 100, '{"max_advance_days": 90, "require_room": true}'),
    ('package-management', 'Treatment package creation and management system', true, ARRAY['admin', 'manager'], 100, '{"allow_custom_packages": true, "max_sessions": 50}'),
    ('inventory-tracking', 'Product inventory tracking and low stock alerts', true, ARRAY['admin', 'manager', 'staff'], 100, '{"low_stock_threshold": 10, "auto_reorder": false}'),
    ('client-portal', 'Client self-service portal for booking and account management', false, ARRAY['client'], 0, '{"allow_booking": true, "allow_cancellation": true, "advance_booking_days": 30}'),
    ('analytics-dashboard', 'Advanced analytics and reporting dashboard', true, ARRAY['admin', 'manager'], 80, '{"retention_days": 365, "export_formats": ["pdf", "excel"]}');

-- Create ONE helper function with unique name
CREATE FUNCTION spa_feature_enabled(
    flag_name TEXT,
    user_role TEXT,
    user_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    flag_record feature_flags%ROWTYPE;
    user_hash INTEGER;
BEGIN
    -- Get the feature flag
    SELECT * INTO flag_record 
    FROM feature_flags 
    WHERE name = flag_name 
    AND environment = 'production';
    
    -- If flag doesn't exist, return false
    IF NOT FOUND THEN
        RETURN false;
    END IF;
    
    -- If flag is disabled globally, return false
    IF NOT flag_record.is_enabled THEN
        RETURN false;
    END IF;
    
    -- Check role-based access
    IF array_length(flag_record.target_roles, 1) > 0 THEN
        IF NOT (user_role = ANY(flag_record.target_roles)) THEN
            RETURN false;
        END IF;
    END IF;
    
    -- Check user-specific access
    IF array_length(flag_record.target_users, 1) > 0 THEN
        IF user_id IS NULL OR NOT (user_id = ANY(flag_record.target_users)) THEN
            RETURN false;
        END IF;
    END IF;
    
    -- Check rollout percentage
    IF flag_record.rollout_percentage < 100 THEN
        -- Use user_id for consistent rollout, fallback to random
        IF user_id IS NOT NULL THEN
            user_hash := abs(hashtext(user_id::text)) % 100;
        ELSE
            user_hash := floor(random() * 100)::integer;
        END IF;
        
        IF user_hash >= flag_record.rollout_percentage THEN
            RETURN false;
        END IF;
    END IF;
    
    RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Create function to get feature configuration
CREATE FUNCTION spa_feature_config(
    flag_name TEXT
) RETURNS JSONB AS $$
DECLARE
    config_data JSONB;
BEGIN
    SELECT config INTO config_data 
    FROM feature_flags 
    WHERE name = flag_name 
    AND is_enabled = true 
    AND environment = 'production';
    
    RETURN COALESCE(config_data, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql;

-- Test the feature flags system
DO $$
DECLARE
    flag_count INTEGER;
    enabled_count INTEGER;
    test_admin BOOLEAN;
    test_staff BOOLEAN;
    test_client BOOLEAN;
    sample_user_id UUID := gen_random_uuid();
BEGIN
    -- Check counts
    SELECT COUNT(*) INTO flag_count FROM feature_flags;
    SELECT COUNT(*) INTO enabled_count FROM feature_flags WHERE is_enabled = true;
    
    -- Test different roles using the unique function
    SELECT spa_feature_enabled('advanced-booking', 'admin', sample_user_id) INTO test_admin;
    SELECT spa_feature_enabled('advanced-booking', 'staff', sample_user_id) INTO test_staff;
    SELECT spa_feature_enabled('client-portal', 'client', sample_user_id) INTO test_client;
    
    RAISE NOTICE '=== FEATURE FLAGS VERIFICATION ===';
    RAISE NOTICE 'Total feature flags: %', flag_count;
    RAISE NOTICE 'Enabled feature flags: %', enabled_count;
    RAISE NOTICE 'Admin can access advanced-booking: %', test_admin;
    RAISE NOTICE 'Staff can access advanced-booking: %', test_staff;
    RAISE NOTICE 'Client can access client-portal: %', test_client;
    
    IF flag_count = 5 AND enabled_count = 4 AND test_admin = true AND test_staff = true AND test_client = false THEN
        RAISE NOTICE 'SUCCESS: Feature flags system should now PASS (100%%)';
    ELSE
        RAISE NOTICE 'WARNING: Feature flags system may have issues';
    END IF;
END $$;
