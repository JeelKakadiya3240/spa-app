-- Create sample client data for testing
-- This script ensures we have proper test data for the client authentication system

DO $$
BEGIN
  RAISE NOTICE '=== CREATING SAMPLE CLIENT DATA ===';
END $$;

-- First, let's make sure the client_profiles table exists and check its structure
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'client_profiles') THEN
    RAISE EXCEPTION 'client_profiles table does not exist. Please run the main setup script first.';
  END IF;
END $$;

-- Clear existing sample data (if any)
DELETE FROM client_profiles WHERE email IN (
  'sarah.johnson@email.com',
  'mike.davis@email.com', 
  'lisa.chen@email.com',
  'james.wilson@email.com',
  'emma.brown@email.com'
);

-- Insert sample client data
INSERT INTO client_profiles (
  id,
  email,
  phone,
  first_name,
  last_name,
  full_name,
  membership_number,
  qr_code,
  date_of_birth,
  preferred_location_id,
  total_visits,
  is_active,
  created_at,
  updated_at
) VALUES 
(
  gen_random_uuid(),
  'sarah.johnson@email.com',
  '5551234567',
  'Sarah',
  'Johnson',
  'Sarah Johnson',
  'JSO1234567890',
  'QR1234567890123',
  '1990-05-15',
  NULL,
  5,
  TRUE,
  NOW() - INTERVAL '30 days',
  NOW() - INTERVAL '5 days'
),
(
  gen_random_uuid(),
  'mike.davis@email.com',
  '5552345678',
  'Mike',
  'Davis',
  'Mike Davis',
  'JSO2345678901',
  'QR2345678901234',
  '1985-08-22',
  NULL,
  12,
  TRUE,
  NOW() - INTERVAL '60 days',
  NOW() - INTERVAL '10 days'
),
(
  gen_random_uuid(),
  'lisa.chen@email.com',
  '5553456789',
  'Lisa',
  'Chen',
  'Lisa Chen',
  'JSO3456789012',
  'QR3456789012345',
  '1992-12-03',
  NULL,
  8,
  TRUE,
  NOW() - INTERVAL '45 days',
  NOW() - INTERVAL '2 days'
),
(
  gen_random_uuid(),
  'james.wilson@email.com',
  '5554567890',
  'James',
  'Wilson',
  'James Wilson',
  'JSO4567890123',
  'QR4567890123456',
  '1988-03-18',
  NULL,
  15,
  TRUE,
  NOW() - INTERVAL '90 days',
  NOW() - INTERVAL '1 day'
),
(
  gen_random_uuid(),
  'emma.brown@email.com',
  '5555678901',
  'Emma',
  'Brown',
  'Emma Brown',
  'JSO5678901234',
  'QR5678901234567',
  '1995-07-09',
  NULL,
  3,
  TRUE,
  NOW() - INTERVAL '15 days',
  NOW()
);

-- Verify the data was inserted
SELECT 
  'SAMPLE DATA INSERTED' as status,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN is_active = TRUE THEN 1 END) as active_clients
FROM client_profiles
WHERE email IN (
  'sarah.johnson@email.com',
  'mike.davis@email.com', 
  'lisa.chen@email.com',
  'james.wilson@email.com',
  'emma.brown@email.com'
);

-- Display the sample data
SELECT 
  'SAMPLE CLIENT DATA' as section,
  full_name,
  email,
  phone,
  membership_number,
  qr_code,
  total_visits,
  is_active
FROM client_profiles
WHERE email IN (
  'sarah.johnson@email.com',
  'mike.davis@email.com', 
  'lisa.chen@email.com',
  'james.wilson@email.com',
  'emma.brown@email.com'
)
ORDER BY created_at;

-- Test the specific login that was failing
SELECT 
  'LOGIN TEST - Sarah Johnson' as test_name,
  email,
  membership_number,
  qr_code,
  is_active,
  'Should work with: sarah.johnson@email.com + JSO1234567890' as login_info
FROM client_profiles 
WHERE email = 'sarah.johnson@email.com';

-- Test QR code login
SELECT 
  'QR CODE TEST' as test_name,
  full_name,
  qr_code,
  is_active,
  'Should work with: QR1234567890123' as login_info
FROM client_profiles 
WHERE qr_code = 'QR1234567890123';

DO $$
BEGIN
  RAISE NOTICE '=== SAMPLE DATA CREATION COMPLETE ===';
  RAISE NOTICE 'You can now test the login system with the credentials shown above.';
END $$;
