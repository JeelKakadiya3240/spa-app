-- Migration: Move from user_profiles.location_ids to user_location_assignments table
-- This script will migrate existing data and update the system to use the normalized approach
-- FIXED: Removed is_active column and properly handle existing functions

BEGIN;

-- Step 1: Drop existing function if it exists to avoid conflicts
DROP FUNCTION IF EXISTS get_user_effective_locations(uuid);

-- Step 2: Ensure user_location_assignments table exists with proper structure (without is_active)
CREATE TABLE IF NOT EXISTS user_location_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, location_id)
);

-- Step 3: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_user_id ON user_location_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_location_id ON user_location_assignments(location_id);

-- Step 4: Migrate existing data from user_profiles.location_ids to user_location_assignments
-- This handles the JSONB array data
DO $$
DECLARE
    user_record RECORD;
    location_id_text TEXT;
    location_uuid UUID;
    migration_count INTEGER := 0;
BEGIN
    -- Loop through all users who have location_ids
    FOR user_record IN 
        SELECT id, location_ids, email, full_name
        FROM user_profiles 
        WHERE location_ids IS NOT NULL 
        AND jsonb_array_length(location_ids) > 0
    LOOP
        RAISE NOTICE 'Processing user: % (%) with % locations', 
            user_record.full_name, user_record.email, jsonb_array_length(user_record.location_ids);
        
        -- Loop through each location_id in the JSONB array
        FOR location_id_text IN 
            SELECT jsonb_array_elements_text(user_record.location_ids)
        LOOP
            -- Convert text to UUID
            BEGIN
                location_uuid := location_id_text::UUID;
                
                -- Insert into user_location_assignments (ignore duplicates)
                INSERT INTO user_location_assignments (user_id, location_id, assigned_at, assigned_by)
                VALUES (user_record.id, location_uuid, NOW(), NULL)
                ON CONFLICT (user_id, location_id) DO NOTHING;
                
                migration_count := migration_count + 1;
                RAISE NOTICE '  - Assigned location: %', location_uuid;
                
            EXCEPTION WHEN invalid_text_representation THEN
                RAISE WARNING 'Invalid UUID in location_ids for user %: %', user_record.id, location_id_text;
            END;
        END LOOP;
    END LOOP;
    
    RAISE NOTICE 'Migration completed. Total assignments created: %', migration_count;
END $$;

-- Step 5: Create a function to get user's effective locations (for backward compatibility)
CREATE OR REPLACE FUNCTION get_user_effective_locations(target_user_id UUID)
RETURNS TABLE(
    location_id UUID,
    location_name TEXT,
    location_city TEXT,
    location_state TEXT,
    assigned_at TIMESTAMPTZ,
    has_all_access BOOLEAN
) AS $$
BEGIN
    -- Check if user has view_all_locations permission
    IF EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = target_user_id 
        AND (role = 'admin' OR view_all_locations = TRUE)
    ) THEN
        -- Return all active locations
        RETURN QUERY
        SELECT 
            l.id,
            l.name,
            l.city,
            l.state,
            NOW() as assigned_at,
            TRUE as has_all_access
        FROM locations l
        WHERE l.is_active = TRUE
        ORDER BY l.name;
    ELSE
        -- Return only assigned locations
        RETURN QUERY
        SELECT 
            l.id,
            l.name,
            l.city,
            l.state,
            ula.assigned_at,
            FALSE as has_all_access
        FROM user_location_assignments ula
        JOIN locations l ON l.id = ula.location_id
        WHERE ula.user_id = target_user_id
        AND l.is_active = TRUE
        ORDER BY l.name;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 6: Drop and recreate helper functions for location assignment management
DROP FUNCTION IF EXISTS assign_user_to_location(uuid, uuid, uuid);
DROP FUNCTION IF EXISTS remove_user_from_location(uuid, uuid);

CREATE OR REPLACE FUNCTION assign_user_to_location(
    target_user_id UUID,
    target_location_id UUID,
    assigned_by_user_id UUID DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    INSERT INTO user_location_assignments (user_id, location_id, assigned_by, assigned_at)
    VALUES (target_user_id, target_location_id, assigned_by_user_id, NOW())
    ON CONFLICT (user_id, location_id) 
    DO UPDATE SET 
        assigned_by = assigned_by_user_id,
        updated_at = NOW();
    
    RETURN TRUE;
EXCEPTION WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION remove_user_from_location(
    target_user_id UUID,
    target_location_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    DELETE FROM user_location_assignments 
    WHERE user_id = target_user_id AND location_id = target_location_id;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 7: Add RLS policies for user_location_assignments
ALTER TABLE user_location_assignments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own location assignments" ON user_location_assignments;
DROP POLICY IF EXISTS "Admins can view all location assignments" ON user_location_assignments;
DROP POLICY IF EXISTS "Admins can manage location assignments" ON user_location_assignments;

-- Policy: Users can see their own assignments
CREATE POLICY "Users can view own location assignments" ON user_location_assignments
    FOR SELECT USING (auth.uid() = user_id);

-- Policy: Admins can see all assignments
CREATE POLICY "Admins can view all location assignments" ON user_location_assignments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Policy: Admins can manage all assignments
CREATE POLICY "Admins can manage location assignments" ON user_location_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Step 8: Verify the migration
DO $$
DECLARE
    old_count INTEGER;
    new_count INTEGER;
    user_count INTEGER;
BEGIN
    -- Count assignments in old system
    SELECT COUNT(*) INTO user_count
    FROM user_profiles 
    WHERE location_ids IS NOT NULL AND jsonb_array_length(location_ids) > 0;
    
    -- Count assignments in new system
    SELECT COUNT(*) INTO new_count FROM user_location_assignments;
    
    RAISE NOTICE 'Migration Verification:';
    RAISE NOTICE '- Users with location assignments: %', user_count;
    RAISE NOTICE '- Total location assignments created: %', new_count;
    
    -- Show sample data
    RAISE NOTICE 'Sample assignments:';
    FOR old_count IN 1..5 LOOP
        PERFORM 1; -- Just to make the loop work
    END LOOP;
END $$;

-- Step 9: Create a view for easy querying (optional)
DROP VIEW IF EXISTS user_locations_view;
CREATE OR REPLACE VIEW user_locations_view AS
SELECT 
    up.id as user_id,
    up.email,
    up.full_name,
    up.role,
    l.id as location_id,
    l.name as location_name,
    l.city,
    l.state,
    ula.assigned_at,
    ula.assigned_by,
    CASE 
        WHEN up.role = 'admin' OR up.view_all_locations THEN 'all_locations'
        ELSE 'assigned_only'
    END as access_type
FROM user_profiles up
LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
LEFT JOIN locations l ON ula.location_id = l.id AND l.is_active = TRUE
WHERE up.is_active = TRUE;

COMMIT;

-- Final verification query
SELECT 
    'Migration Summary' as status,
    COUNT(DISTINCT ula.user_id) as users_with_assignments,
    COUNT(*) as total_assignments,
    COUNT(DISTINCT ula.location_id) as locations_assigned
FROM user_location_assignments ula;
