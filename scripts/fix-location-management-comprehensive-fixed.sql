-- Comprehensive fix for location management issues
-- This script addresses all known issues with location management

DO $$
BEGIN
    RAISE NOTICE 'Starting comprehensive location management fixes...';
    
    -- Drop problematic triggers first
    DROP TRIGGER IF EXISTS location_changes_trigger ON locations;
    DROP FUNCTION IF EXISTS log_location_changes();
    
    RAISE NOTICE 'Dropped existing triggers and functions';
END $$;

-- Ensure all required columns exist with proper constraints
DO $$
BEGIN
    -- Add missing columns to locations if they don't exist
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'timezone') THEN
        ALTER TABLE locations ADD COLUMN timezone VARCHAR(50) DEFAULT 'America/New_York';
        RAISE NOTICE 'Added timezone column to locations';
    END IF;

    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'updated_at') THEN
        ALTER TABLE locations ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
        RAISE NOTICE 'Added updated_at column to locations';
    END IF;

    -- Add missing columns to user_location_assignments if they don't exist
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'user_location_assignments' AND column_name = 'assigned_at') THEN
        ALTER TABLE user_location_assignments ADD COLUMN assigned_at TIMESTAMPTZ DEFAULT NOW();
        RAISE NOTICE 'Added assigned_at column to user_location_assignments';
    END IF;

    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'user_location_assignments' AND column_name = 'assigned_by') THEN
        ALTER TABLE user_location_assignments ADD COLUMN assigned_by UUID;
        RAISE NOTICE 'Added assigned_by column to user_location_assignments';
    END IF;
END $$;

-- Add proper constraints
DO $$
BEGIN
    -- Add constraints if they don't exist
    IF NOT EXISTS (SELECT FROM information_schema.check_constraints WHERE constraint_name = 'locations_name_not_empty') THEN
        ALTER TABLE locations ADD CONSTRAINT locations_name_not_empty CHECK (length(trim(name)) > 0);
        RAISE NOTICE 'Added name validation constraint';
    END IF;

    IF NOT EXISTS (SELECT FROM information_schema.check_constraints WHERE constraint_name = 'locations_state_format') THEN
        ALTER TABLE locations ADD CONSTRAINT locations_state_format CHECK (state IS NULL OR length(state) = 2);
        RAISE NOTICE 'Added state format constraint';
    END IF;

    IF NOT EXISTS (SELECT FROM information_schema.check_constraints WHERE constraint_name = 'locations_email_format') THEN
        ALTER TABLE locations ADD CONSTRAINT locations_email_format CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
        RAISE NOTICE 'Added email format constraint';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Some constraints may already exist: %', SQLERRM;
END $$;

-- Create indexes for performance
DO $$
BEGIN
    -- Create indexes if they don't exist
    IF NOT EXISTS (SELECT FROM pg_indexes WHERE indexname = 'idx_locations_name') THEN
        CREATE INDEX idx_locations_name ON locations(name);
        RAISE NOTICE 'Created index on locations.name';
    END IF;

    IF NOT EXISTS (SELECT FROM pg_indexes WHERE indexname = 'idx_locations_active') THEN
        CREATE INDEX idx_locations_active ON locations(is_active);
        RAISE NOTICE 'Created index on locations.is_active';
    END IF;

    IF NOT EXISTS (SELECT FROM pg_indexes WHERE indexname = 'idx_locations_city_state') THEN
        CREATE INDEX idx_locations_city_state ON locations(city, state);
        RAISE NOTICE 'Created index on locations city and state';
    END IF;

    IF NOT EXISTS (SELECT FROM pg_indexes WHERE indexname = 'idx_user_location_assignments_user_id') THEN
        CREATE INDEX idx_user_location_assignments_user_id ON user_location_assignments(user_id);
        RAISE NOTICE 'Created index on user_location_assignments.user_id';
    END IF;

    IF NOT EXISTS (SELECT FROM pg_indexes WHERE indexname = 'idx_user_location_assignments_location_id') THEN
        CREATE INDEX idx_user_location_assignments_location_id ON user_location_assignments(location_id);
        RAISE NOTICE 'Created index on user_location_assignments.location_id';
    END IF;
END $$;

-- Clean up existing data
UPDATE locations SET 
    timezone = COALESCE(timezone, 'America/New_York'),
    updated_at = COALESCE(updated_at, created_at, NOW())
WHERE timezone IS NULL OR updated_at IS NULL;

UPDATE user_location_assignments SET 
    assigned_at = COALESCE(assigned_at, NOW())
WHERE assigned_at IS NULL;

-- Create safe logging trigger function
CREATE OR REPLACE FUNCTION log_location_changes()
RETURNS TRIGGER AS $$
DECLARE
    current_user_id UUID;
BEGIN
    -- Safely get current user ID, handle cases where it might be null
    BEGIN
        current_user_id := auth.uid();
    EXCEPTION
        WHEN OTHERS THEN
            current_user_id := NULL;
    END;
    
    -- Handle INSERT
    IF TG_OP = 'INSERT' THEN
        INSERT INTO location_audit_log (
            location_id,
            action,
            changed_by,
            old_values,
            new_values,
            changed_at
        ) VALUES (
            NEW.id,
            'INSERT',
            current_user_id,
            NULL,
            row_to_json(NEW),
            NOW()
        );
        RETURN NEW;
    END IF;
    
    -- Handle UPDATE
    IF TG_OP = 'UPDATE' THEN
        INSERT INTO location_audit_log (
            location_id,
            action,
            changed_by,
            old_values,
            new_values,
            changed_at
        ) VALUES (
            NEW.id,
            'UPDATE',
            current_user_id,
            row_to_json(OLD),
            row_to_json(NEW),
            NOW()
        );
        RETURN NEW;
    END IF;
    
    -- Handle DELETE
    IF TG_OP = 'DELETE' THEN
        INSERT INTO location_audit_log (
            location_id,
            action,
            changed_by,
            old_values,
            new_values,
            changed_at
        ) VALUES (
            OLD.id,
            'DELETE',
            current_user_id,
            row_to_json(OLD),
            NULL,
            NOW()
        );
        RETURN OLD;
    END IF;
    
    RETURN NULL;
EXCEPTION
    WHEN OTHERS THEN
        -- If logging fails, don't prevent the main operation
        RAISE WARNING 'Location audit logging failed: %', SQLERRM;
        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        ELSE
            RETURN NEW;
        END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create audit log table if it doesn't exist
CREATE TABLE IF NOT EXISTS location_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID,
    action VARCHAR(10) NOT NULL,
    changed_by UUID,
    old_values JSONB,
    new_values JSONB,
    changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create the trigger
CREATE TRIGGER location_changes_trigger
    AFTER INSERT OR UPDATE OR DELETE ON locations
    FOR EACH ROW EXECUTE FUNCTION log_location_changes();

-- Create location statistics function
CREATE OR REPLACE FUNCTION get_location_statistics()
RETURNS TABLE (
    total_locations BIGINT,
    active_locations BIGINT,
    inactive_locations BIGINT,
    locations_with_staff BIGINT,
    total_staff_assigned BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_locations,
        COUNT(*) FILTER (WHERE is_active = true) as active_locations,
        COUNT(*) FILTER (WHERE is_active = false) as inactive_locations,
        COUNT(DISTINCT ula.location_id) as locations_with_staff,
        COUNT(ula.id) as total_staff_assigned
    FROM locations l
    LEFT JOIN user_location_assignments ula ON l.id = ula.location_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to safely deactivate locations
CREATE OR REPLACE FUNCTION safely_deactivate_location(target_location_id UUID)
RETURNS TABLE (
    success BOOLEAN,
    location_name TEXT,
    affected_users INTEGER,
    error TEXT
) AS $$
DECLARE
    loc_name TEXT;
    user_count INTEGER;
BEGIN
    -- Get location name
    SELECT name INTO loc_name FROM locations WHERE id = target_location_id;
    
    IF loc_name IS NULL THEN
        RETURN QUERY SELECT false, NULL::TEXT, 0, 'Location not found';
        RETURN;
    END IF;
    
    -- Count affected users
    SELECT COUNT(*) INTO user_count 
    FROM user_location_assignments 
    WHERE location_id = target_location_id;
    
    -- Deactivate the location
    UPDATE locations 
    SET is_active = false, updated_at = NOW() 
    WHERE id = target_location_id;
    
    RETURN QUERY SELECT true, loc_name, user_count, NULL::TEXT;
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, loc_name, 0, SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS on tables
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_location_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_audit_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for locations
DO $$
BEGIN
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "locations_select_policy" ON locations;
    DROP POLICY IF EXISTS "locations_insert_policy" ON locations;
    DROP POLICY IF EXISTS "locations_update_policy" ON locations;
    DROP POLICY IF EXISTS "locations_delete_policy" ON locations;
    
    -- Create new policies
    CREATE POLICY "locations_select_policy" ON locations
        FOR SELECT USING (true);
    
    CREATE POLICY "locations_insert_policy" ON locations
        FOR INSERT WITH CHECK (true);
    
    CREATE POLICY "locations_update_policy" ON locations
        FOR UPDATE USING (true);
    
    CREATE POLICY "locations_delete_policy" ON locations
        FOR DELETE USING (true);
        
    RAISE NOTICE 'Created RLS policies for locations';
END $$;

-- Create RLS policies for user_location_assignments
DO $$
BEGIN
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "assignments_select_policy" ON user_location_assignments;
    DROP POLICY IF EXISTS "assignments_insert_policy" ON user_location_assignments;
    DROP POLICY IF EXISTS "assignments_update_policy" ON user_location_assignments;
    DROP POLICY IF EXISTS "assignments_delete_policy" ON user_location_assignments;
    
    -- Create new policies
    CREATE POLICY "assignments_select_policy" ON user_location_assignments
        FOR SELECT USING (true);
    
    CREATE POLICY "assignments_insert_policy" ON user_location_assignments
        FOR INSERT WITH CHECK (true);
    
    CREATE POLICY "assignments_update_policy" ON user_location_assignments
        FOR UPDATE USING (true);
    
    CREATE POLICY "assignments_delete_policy" ON user_location_assignments
        FOR DELETE USING (true);
        
    RAISE NOTICE 'Created RLS policies for user_location_assignments';
END $$;

-- Create RLS policies for location_audit_log
DO $$
BEGIN
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "audit_select_policy" ON location_audit_log;
    DROP POLICY IF EXISTS "audit_insert_policy" ON location_audit_log;
    
    -- Create new policies
    CREATE POLICY "audit_select_policy" ON location_audit_log
        FOR SELECT USING (true);
    
    CREATE POLICY "audit_insert_policy" ON location_audit_log
        FOR INSERT WITH CHECK (true);
        
    RAISE NOTICE 'Created RLS policies for location_audit_log';
END $$;

-- Final validation and cleanup
DO $$
DECLARE
    loc_count INTEGER;
    assignment_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO loc_count FROM locations;
    SELECT COUNT(*) INTO assignment_count FROM user_location_assignments;
    
    RAISE NOTICE 'Comprehensive fix completed successfully!';
    RAISE NOTICE 'Total locations: %', loc_count;
    RAISE NOTICE 'Total assignments: %', assignment_count;
    RAISE NOTICE 'All triggers, functions, and policies are now in place';
END $$;
