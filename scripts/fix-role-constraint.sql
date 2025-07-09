-- Fix the role constraint to allow the correct role values
-- Based on the error, it seems "staff" is not allowed but should be

-- First, let's see what the current constraint allows
SELECT 
    'Current Role Constraint' as info,
    pg_get_constraintdef(c.oid) as current_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' 
  AND t.relname = 'user_profiles' 
  AND c.conname LIKE '%role%';

-- Drop the existing role constraint
ALTER TABLE user_profiles 
DROP CONSTRAINT IF EXISTS user_profiles_role_check;

-- Create a new role constraint with the correct allowed values
-- Based on your application, these should be the valid roles:
ALTER TABLE user_profiles 
ADD CONSTRAINT user_profiles_role_check 
CHECK (role IN ('admin', 'office', 'aesthetician', 'consultant', 'staff', 'user'));

-- Verify the new constraint
SELECT 
    'Updated Role Constraint' as info,
    pg_get_constraintdef(c.oid) as new_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public' 
  AND t.relname = 'user_profiles' 
  AND c.conname = 'user_profiles_role_check';

-- Test that we can now insert with different roles
SELECT 
    'Role Constraint Test' as test_type,
    'Ready to test user creation with various roles' as status,
    'admin, office, aesthetician, consultant, staff, user' as allowed_roles;
