-- Test client login process with sample data
-- This script simulates the two login methods and validates they work correctly

DO $$
BEGIN
  RAISE NOTICE '=== CLIENT LOGIN PROCESS TESTING ===';
END $$;

-- Test 1: Email + Membership Number validation (Sarah Johnson)
DO $$
DECLARE
  email_client RECORD;
  membership_client RECORD;
BEGIN
  RAISE NOTICE 'TEST 1: Email + Membership Number Validation (Sarah Johnson)';
  
  -- Find client by email
  SELECT * INTO email_client FROM client_profiles WHERE email = 'sarah.johnson@email.com' AND is_active = TRUE;
  
  IF email_client.id IS NOT NULL THEN
    RAISE NOTICE '✅ Found client by email: % (ID: %)', email_client.full_name, email_client.id;
  ELSE
    RAISE NOTICE '❌ No client found with email: sarah.johnson@email.com';
  END IF;
  
  -- Find client by membership number
  SELECT * INTO membership_client FROM client_profiles WHERE membership_number = 'JSO1234567890' AND is_active = TRUE;
  
  IF membership_client.id IS NOT NULL THEN
    RAISE NOTICE '✅ Found client by membership: % (ID: %)', membership_client.full_name, membership_client.id;
  ELSE
    RAISE NOTICE '❌ No client found with membership: JSO1234567890';
  END IF;
  
  -- Check if they match
  IF email_client.id IS NOT NULL AND membership_client.id IS NOT NULL THEN
    IF email_client.id = membership_client.id THEN
      RAISE NOTICE '✅ PASS: Email and membership belong to same client: %', email_client.full_name;
    ELSE
      RAISE NOTICE '❌ FAIL: Email and membership belong to different clients';
    END IF;
  END IF;
END $$;

-- Test 2: Phone + Membership Number validation (Mike Davis)
DO $$
DECLARE
  phone_client RECORD;
  membership_client RECORD;
BEGIN
  RAISE NOTICE 'TEST 2: Phone + Membership Number Validation (Mike Davis)';
  
  -- Find client by phone
  SELECT * INTO phone_client FROM client_profiles WHERE phone = '5552345678' AND is_active = TRUE;
  
  IF phone_client.id IS NOT NULL THEN
    RAISE NOTICE '✅ Found client by phone: % (ID: %)', phone_client.full_name, phone_client.id;
  ELSE
    RAISE NOTICE '❌ No client found with phone: 5552345678';
  END IF;
  
  -- Find client by membership number
  SELECT * INTO membership_client FROM client_profiles WHERE membership_number = 'JSO2345678901' AND is_active = TRUE;
  
  IF membership_client.id IS NOT NULL THEN
    RAISE NOTICE '✅ Found client by membership: % (ID: %)', membership_client.full_name, membership_client.id;
  ELSE
    RAISE NOTICE '❌ No client found with membership: JSO2345678901';
  END IF;
  
  -- Check if they match
  IF phone_client.id IS NOT NULL AND membership_client.id IS NOT NULL THEN
    IF phone_client.id = membership_client.id THEN
      RAISE NOTICE '✅ PASS: Phone and membership belong to same client: %', phone_client.full_name;
    ELSE
      RAISE NOTICE '❌ FAIL: Phone and membership belong to different clients';
    END IF;
  END IF;
END $$;

-- Test 3: QR Code lookup (Sarah Johnson)
DO $$
DECLARE
  qr_client RECORD;
BEGIN
  RAISE NOTICE 'TEST 3: QR Code Lookup (Sarah Johnson)';
  
  SELECT * INTO qr_client FROM client_profiles WHERE qr_code = 'QR1234567890123' AND is_active = TRUE;
  
  IF qr_client.id IS NOT NULL THEN
    RAISE NOTICE '✅ PASS: Found client by QR code: % (ID: %)', qr_client.full_name, qr_client.id;
  ELSE
    RAISE NOTICE '❌ FAIL: No client found with QR code: QR1234567890123';
  END IF;
END $$;

-- Test 4: Invalid credentials (should fail)
DO $$
DECLARE
  invalid_client RECORD;
BEGIN
  RAISE NOTICE 'TEST 4: Invalid Credentials Test';
  
  SELECT * INTO invalid_client FROM client_profiles WHERE email = 'nonexistent@email.com';
  
  IF invalid_client.id IS NULL THEN
    RAISE NOTICE '✅ PASS: Correctly rejected invalid email';
  ELSE
    RAISE NOTICE '❌ FAIL: Unexpectedly found client with invalid email';
  END IF;
END $$;

-- Test 5: Mismatched credentials (email from one client, membership from another)
DO $$
DECLARE
  email_client RECORD;
  membership_client RECORD;
BEGIN
  RAISE NOTICE 'TEST 5: Mismatched Credentials Test';
  
  -- Sarah's email with Mike's membership
  SELECT * INTO email_client FROM client_profiles WHERE email = 'sarah.johnson@email.com' AND is_active = TRUE;
  SELECT * INTO membership_client FROM client_profiles WHERE membership_number = 'JSO2345678901' AND is_active = TRUE;
  
  IF email_client.id IS NOT NULL AND membership_client.id IS NOT NULL THEN
    IF email_client.id != membership_client.id THEN
      RAISE NOTICE '✅ PASS: Correctly identified mismatched credentials (% email with % membership)', 
        email_client.full_name, membership_client.full_name;
    ELSE
      RAISE NOTICE '❌ FAIL: Should have detected mismatched credentials';
    END IF;
  END IF;
END $$;

-- Display all available test credentials
SELECT 
  '📋 AVAILABLE TEST CREDENTIALS' as section,
  full_name as client_name,
  email,
  phone,
  membership_number,
  qr_code,
  'Login Method 1: Email/Phone + Membership' as method_1,
  'Login Method 2: QR Code only' as method_2
FROM client_profiles
WHERE email IN (
  'sarah.johnson@email.com',
  'mike.davis@email.com', 
  'lisa.chen@email.com',
  'james.wilson@email.com',
  'emma.brown@email.com'
)
ORDER BY created_at;

-- Display specific login examples
SELECT 
  '🔐 READY-TO-USE LOGIN EXAMPLES' as info,
  'sarah.johnson@email.com + JSO1234567890' as example_1,
  '5552345678 + JSO2345678901' as example_2,
  'QR1234567890123' as qr_example_1,
  'QR2345678901234' as qr_example_2;

DO $$
BEGIN
  RAISE NOTICE '=== LOGIN TESTING COMPLETE ===';
  RAISE NOTICE 'Use the credentials above to test the login system.';
  RAISE NOTICE 'If tests pass here but login still fails, check RLS policies and Supabase connection.';
END $$;
