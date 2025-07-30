-- Fix the client_profiles table to allow null membership numbers
-- since not all clients are members

-- First, let's see the current structure and fix any constraints
ALTER TABLE client_profiles 
ALTER COLUMN membership_number DROP NOT NULL;

-- Also make qr_code nullable if it isn't already
ALTER TABLE client_profiles 
ALTER COLUMN qr_code DROP NOT NULL;

-- Add a default value for total_visits if it doesn't exist
ALTER TABLE client_profiles 
ALTER COLUMN total_visits SET DEFAULT 0;

-- Make sure we have all the columns we need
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

-- Create an index on membership_number for faster lookups (only for non-null values)
CREATE INDEX IF NOT EXISTS idx_client_profiles_membership_number 
ON client_profiles(membership_number) WHERE membership_number IS NOT NULL;

-- Create an index on email for faster client lookups
CREATE INDEX IF NOT EXISTS idx_client_profiles_email 
ON client_profiles(email);

-- Update any existing clients that might have empty strings to null
UPDATE client_profiles 
SET membership_number = NULL 
WHERE membership_number = '' OR membership_number = 'null';

UPDATE client_profiles 
SET qr_code = NULL 
WHERE qr_code = '' OR qr_code = 'null';

-- Add a check constraint to ensure membership numbers follow the correct format when they exist
ALTER TABLE client_profiles 
DROP CONSTRAINT IF EXISTS chk_membership_number_format;

ALTER TABLE client_profiles 
ADD CONSTRAINT chk_membership_number_format 
CHECK (membership_number IS NULL OR membership_number ~ '^JSO[0-9]{9}$');

-- Add a check constraint for QR codes when they exist
ALTER TABLE client_profiles 
DROP CONSTRAINT IF EXISTS chk_qr_code_format;

ALTER TABLE client_profiles 
ADD CONSTRAINT chk_qr_code_format 
CHECK (qr_code IS NULL OR qr_code ~ '^QR[0-9]+$');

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

-- Show the final structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'client_profiles' 
ORDER BY ordinal_position;
