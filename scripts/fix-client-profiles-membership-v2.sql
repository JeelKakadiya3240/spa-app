-- Fix the client_profiles table to allow null membership numbers
-- and clean up any existing invalid data

-- First, let's see what data we're working with
SELECT membership_number, COUNT(*) 
FROM client_profiles 
WHERE membership_number IS NOT NULL 
GROUP BY membership_number;

-- Clean up any invalid membership numbers first
UPDATE client_profiles 
SET membership_number = NULL 
WHERE membership_number IS NOT NULL 
  AND membership_number !~ '^JSO[0-9]{9}$'
  AND membership_number !~ '^MB[0-9]{9}$';

-- Clean up empty strings and 'null' strings
UPDATE client_profiles 
SET membership_number = NULL 
WHERE membership_number = '' 
   OR membership_number = 'null' 
   OR membership_number = 'undefined';

UPDATE client_profiles 
SET qr_code = NULL 
WHERE qr_code = '' 
   OR qr_code = 'null' 
   OR qr_code = 'undefined';

-- Now make the columns nullable
ALTER TABLE client_profiles 
ALTER COLUMN membership_number DROP NOT NULL;

ALTER TABLE client_profiles 
ALTER COLUMN qr_code DROP NOT NULL;

-- Add missing columns if they don't exist
DO $$ 
BEGIN
    -- Add total_visits column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'client_profiles' AND column_name = 'total_visits') THEN
        ALTER TABLE client_profiles ADD COLUMN total_visits INTEGER DEFAULT 0;
    END IF;
    
    -- Add qr_code column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'client_profiles' AND column_name = 'qr_code') THEN
        ALTER TABLE client_profiles ADD COLUMN qr_code TEXT;
    END IF;
    
    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'client_profiles' AND column_name = 'updated_at') THEN
        ALTER TABLE client_profiles ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Set default for total_visits
ALTER TABLE client_profiles 
ALTER COLUMN total_visits SET DEFAULT 0;

-- Update any null total_visits to 0
UPDATE client_profiles 
SET total_visits = 0 
WHERE total_visits IS NULL;

-- Drop existing constraints if they exist
ALTER TABLE client_profiles 
DROP CONSTRAINT IF EXISTS chk_membership_number_format;

ALTER TABLE client_profiles 
DROP CONSTRAINT IF EXISTS chk_qr_code_format;

-- Now add the constraints (more flexible to allow existing formats)
ALTER TABLE client_profiles 
ADD CONSTRAINT chk_membership_number_format 
CHECK (membership_number IS NULL OR 
       membership_number ~ '^JSO[0-9]{9}$' OR 
       membership_number ~ '^MB[0-9]{9}$');

ALTER TABLE client_profiles 
ADD CONSTRAINT chk_qr_code_format 
CHECK (qr_code IS NULL OR qr_code ~ '^QR[0-9]+$');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_client_profiles_membership_number 
ON client_profiles(membership_number) WHERE membership_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_client_profiles_email 
ON client_profiles(email);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_client_profiles_updated_at ON client_profiles;
CREATE TRIGGER update_client_profiles_updated_at
    BEFORE UPDATE ON client_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Show the final structure and any remaining data issues
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'client_profiles' 
ORDER BY ordinal_position;

-- Show any remaining membership numbers to verify they're valid
SELECT 
    id,
    full_name,
    email,
    membership_number,
    qr_code,
    CASE 
        WHEN membership_number IS NULL THEN 'Regular Client'
        ELSE 'Member'
    END as client_type
FROM client_profiles 
ORDER BY created_at DESC
LIMIT 10;
