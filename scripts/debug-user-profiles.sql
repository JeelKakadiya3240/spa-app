-- Debug user profiles table
SELECT 'Current user profiles:' as info;
SELECT id, email, full_name, role, is_active, created_at 
FROM user_profiles 
ORDER BY created_at DESC;

-- Check for the specific admin user
SELECT 'Looking for admin@jsospa.com:' as info;
SELECT * FROM user_profiles WHERE email = 'admin@jsospa.com';

-- Check for any similar emails
SELECT 'Similar emails:' as info;
SELECT email FROM user_profiles WHERE email ILIKE '%admin%' OR email ILIKE '%jso%';

-- If the admin user doesn't exist, create it
INSERT INTO user_profiles (email, full_name, role, is_active, created_at, updated_at)
SELECT 'admin@jsospa.com', 'System Administrator', 'admin', true, NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM user_profiles WHERE email = 'admin@jsospa.com'
);

-- Verify the insert
SELECT 'After potential insert:' as info;
SELECT * FROM user_profiles WHERE email = 'admin@jsospa.com';
