-- Fix the aesthetician user that was accidentally deactivated
-- This script reactivates the user and ensures their location assignments are correct

-- First, let's see the current state
SELECT 
    'BEFORE FIX - User Status' as section,
    email,
    role,
    is_active,
    deactivated_at,
    deactivated_by
FROM user_profiles 
WHERE email = 'aesthetician@jsospa.com';

-- Reactivate the aesthetician user
UPDATE user_profiles 
SET 
    is_active = true,
    reactivated_at = NOW(),
    reactivated_by = (SELECT id FROM user_profiles WHERE email = 'admin@jsospa.com'),
    deactivated_at = NULL,
    deactivated_by = NULL,
    updated_at = NOW()
WHERE email = 'aesthetician@jsospa.com';

-- Verify the user is now active
SELECT 
    'AFTER FIX - User Status' as section,
    email,
    role,
    is_active,
    reactivated_at,
    reactivated_by
FROM user_profiles 
WHERE email = 'aesthetician@jsospa.com';

-- Check their location assignments
SELECT 
    'LOCATION ASSIGNMENTS' as section,
    up.email,
    l.name as location_name,
    ula.is_active,
    ula.assigned_at,
    ula.assigned_until
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
JOIN locations l ON ula.location_id = l.id
WHERE up.email = 'aesthetician@jsospa.com'
ORDER BY ula.assigned_at DESC;

-- Summary
SELECT 
    'SUMMARY' as section,
    'Aesthetician user has been reactivated and location assignments verified' as status;
