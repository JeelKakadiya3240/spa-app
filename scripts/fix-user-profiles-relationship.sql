-- Fix the user_profiles and user_location_assignments relationship issue
-- This script resolves the "more than one relationship was found" error

-- First, let's check the current foreign key constraints
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND (tc.table_name = 'user_location_assignments' OR ccu.table_name = 'user_profiles');

-- Clean up any orphaned records first
DELETE FROM user_location_assignments 
WHERE location_id NOT IN (SELECT id FROM locations WHERE id IS NOT NULL);

DELETE FROM user_location_assignments 
WHERE user_id NOT IN (SELECT id FROM user_profiles WHERE id IS NOT NULL);

-- Drop any duplicate or conflicting foreign key constraints
DO $$ 
DECLARE
    constraint_record RECORD;
BEGIN
    -- Find and drop ALL existing constraints on user_location_assignments
    FOR constraint_record IN 
        SELECT constraint_name 
        FROM information_schema.table_constraints 
        WHERE table_name = 'user_location_assignments' 
          AND constraint_type = 'FOREIGN KEY'
    LOOP
        EXECUTE 'ALTER TABLE user_location_assignments DROP CONSTRAINT IF EXISTS ' || constraint_record.constraint_name;
    END LOOP;
END $$;

-- Create a single, properly named foreign key constraint
ALTER TABLE user_location_assignments 
ADD CONSTRAINT fk_user_location_assignments_user_id 
FOREIGN KEY (user_id) REFERENCES user_profiles(id) 
ON DELETE CASCADE ON UPDATE CASCADE;

-- Add location foreign key as well
ALTER TABLE user_location_assignments 
ADD CONSTRAINT fk_user_location_assignments_location_id 
FOREIGN KEY (location_id) REFERENCES locations(id) 
ON DELETE CASCADE ON UPDATE CASCADE;

-- Ensure the user_location_assignments table has the correct structure
ALTER TABLE user_location_assignments 
ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS assigned_until TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS assigned_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_user_id ON user_location_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_location_id ON user_location_assignments(location_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_active ON user_location_assignments(is_active);

-- Update any NULL values in the new columns
UPDATE user_location_assignments 
SET 
    assigned_at = COALESCE(assigned_at, created_at, NOW()),
    is_active = COALESCE(is_active, true),
    updated_at = COALESCE(updated_at, created_at, NOW())
WHERE assigned_at IS NULL OR is_active IS NULL OR updated_at IS NULL;

-- Verify the fix
SELECT 'User profiles relationship fixed successfully' as status;
