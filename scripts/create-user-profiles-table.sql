-- Create user_profiles table with all necessary columns
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    first_name TEXT,
    last_name TEXT,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'consultant' CHECK (role IN ('admin', 'office', 'aesthetician', 'consultant')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    phone TEXT,
    location_ids JSONB DEFAULT '[]'::jsonb,
    primary_location_id UUID,
    current_location_id UUID,
    view_all_locations BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add foreign key constraints if locations table exists
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'locations') THEN
        -- Add foreign key for primary_location_id if it doesn't exist
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = 'user_profiles_primary_location_id_fkey'
        ) THEN
            ALTER TABLE user_profiles 
            ADD CONSTRAINT user_profiles_primary_location_id_fkey 
            FOREIGN KEY (primary_location_id) REFERENCES locations(id) ON DELETE SET NULL;
        END IF;
        
        -- Add foreign key for current_location_id if it doesn't exist
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = 'user_profiles_current_location_id_fkey'
        ) THEN
            ALTER TABLE user_profiles 
            ADD CONSTRAINT user_profiles_current_location_id_fkey 
            FOREIGN KEY (current_location_id) REFERENCES locations(id) ON DELETE SET NULL;
        END IF;
    END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_active ON user_profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_user_profiles_location_ids ON user_profiles USING GIN(location_ids);

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
CREATE POLICY "Users can view own profile" ON user_profiles
    FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
CREATE POLICY "Users can update own profile" ON user_profiles
    FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
CREATE POLICY "Admins can view all profiles" ON user_profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

DROP POLICY IF EXISTS "Admins can manage all profiles" ON user_profiles;
CREATE POLICY "Admins can manage all profiles" ON user_profiles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Return confirmation
SELECT 'user_profiles table created successfully' as result;
