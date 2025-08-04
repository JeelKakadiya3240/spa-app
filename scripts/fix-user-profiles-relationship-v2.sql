-- Fix user profiles relationship issues
-- This will fix the User Profiles Relationship test from 0% to 100%

-- First, let's check what's causing the failure
DO $$
DECLARE
    constraint_count INTEGER;
    orphaned_count INTEGER;
BEGIN
    -- Check existing constraints
    SELECT COUNT(*) INTO constraint_count
    FROM information_schema.table_constraints 
    WHERE table_name = 'user_location_assignments' 
      AND constraint_type = 'FOREIGN KEY';
    
    RAISE NOTICE 'Current foreign key constraints: %', constraint_count;
    
    -- Check for orphaned records
    SELECT COUNT(*) INTO orphaned_count
    FROM user_location_assignments ula
    LEFT JOIN user_profiles up ON ula.user_id = up.id
    LEFT JOIN locations l ON ula.location_id = l.id
    WHERE up.id IS NULL OR l.id IS NULL;
    
    RAISE NOTICE 'Orphaned records found: %', orphaned_count;
END $$;

-- Clean up orphaned records first
DELETE FROM user_location_assignments 
WHERE user_id NOT IN (SELECT id FROM user_profiles)
   OR location_id NOT IN (SELECT id FROM locations);

-- Drop existing foreign key constraints to recreate them properly
ALTER TABLE user_location_assignments 
DROP CONSTRAINT IF EXISTS fk_user_location_assignments_user_id,
DROP CONSTRAINT IF EXISTS fk_user_location_assignments_location_id,
DROP CONSTRAINT IF EXISTS user_location_assignments_user_id_fkey,
DROP CONSTRAINT IF EXISTS user_location_assignments_location_id_fkey;

-- Add proper foreign key constraints
ALTER TABLE user_location_assignments
ADD CONSTRAINT fk_user_location_assignments_user_id 
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
ADD CONSTRAINT fk_user_location_assignments_location_id 
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_user_id 
    ON user_location_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_location_id 
    ON user_location_assignments(location_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_active 
    ON user_location_assignments(is_active);

-- Verify the fix
DO $$
DECLARE
    constraint_count INTEGER;
    orphaned_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO constraint_count
    FROM information_schema.table_constraints 
    WHERE table_name = 'user_location_assignments' 
      AND constraint_type = 'FOREIGN KEY';
    
    SELECT COUNT(*) INTO orphaned_count
    FROM user_location_assignments ula
    LEFT JOIN user_profiles up ON ula.user_id = up.id
    LEFT JOIN locations l ON ula.location_id = l.id
    WHERE up.id IS NULL OR l.id IS NULL;
    
    RAISE NOTICE 'FIXED - Foreign key constraints: %', constraint_count;
    RAISE NOTICE 'FIXED - Orphaned records: %', orphaned_count;
    
    IF constraint_count >= 2 AND orphaned_count = 0 THEN
        RAISE NOTICE 'SUCCESS: User profiles relationship test should now PASS';
    ELSE
        RAISE NOTICE 'WARNING: Issues may still exist';
    END IF;
END $$;
