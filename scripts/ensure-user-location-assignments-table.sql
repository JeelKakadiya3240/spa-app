-- Ensure user_location_assignments table exists with proper structure
CREATE TABLE IF NOT EXISTS user_location_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    assigned_until TIMESTAMPTZ,
    assigned_by UUID REFERENCES auth.users(id),
    is_active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Ensure unique active assignments per user-location pair
    UNIQUE(user_id, location_id, is_active) DEFERRABLE INITIALLY DEFERRED
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_user_id ON user_location_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_location_id ON user_location_assignments(location_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_active ON user_location_assignments(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_user_active ON user_location_assignments(user_id, is_active) WHERE is_active = true;

-- Enable RLS
ALTER TABLE user_location_assignments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view their own location assignments" ON user_location_assignments;
CREATE POLICY "Users can view their own location assignments" ON user_location_assignments
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage all location assignments" ON user_location_assignments;
CREATE POLICY "Admins can manage all location assignments" ON user_location_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role = 'admin' 
            AND is_active = true
        )
    );

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_location_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_user_location_assignments_updated_at ON user_location_assignments;
CREATE TRIGGER trigger_update_user_location_assignments_updated_at
    BEFORE UPDATE ON user_location_assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_user_location_assignments_updated_at();

-- Verify the table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments' 
ORDER BY ordinal_position;

-- Check existing data
SELECT 
    COUNT(*) as total_assignments,
    COUNT(*) FILTER (WHERE is_active = true) as active_assignments,
    COUNT(DISTINCT user_id) as users_with_assignments,
    COUNT(DISTINCT location_id) as locations_with_assignments
FROM user_location_assignments;

-- Show sample data
SELECT 
    ula.id,
    up.email,
    l.name as location_name,
    ula.is_active,
    ula.assigned_at,
    ula.assigned_until
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
ORDER BY ula.assigned_at DESC
LIMIT 10;
