-- Enhanced client_profiles table with additional fields from clients table
-- This combines the best of both structures

-- First, let's add the missing columns to the existing client_profiles table
ALTER TABLE public.client_profiles 
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS state text,
ADD COLUMN IF NOT EXISTS zip_code text,
ADD COLUMN IF NOT EXISTS emergency_contact_name text,
ADD COLUMN IF NOT EXISTS emergency_contact_phone text,
ADD COLUMN IF NOT EXISTS medical_conditions text,
ADD COLUMN IF NOT EXISTS allergies text,
ADD COLUMN IF NOT EXISTS medications text,
ADD COLUMN IF NOT EXISTS marketing_consent boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS notes text;

-- Add indexes for the new fields
CREATE INDEX IF NOT EXISTS idx_client_profiles_city ON public.client_profiles USING btree (city);
CREATE INDEX IF NOT EXISTS idx_client_profiles_state ON public.client_profiles USING btree (state);
CREATE INDEX IF NOT EXISTS idx_client_profiles_zip_code ON public.client_profiles USING btree (zip_code);
CREATE INDEX IF NOT EXISTS idx_client_profiles_marketing_consent ON public.client_profiles USING btree (marketing_consent);

-- Create a view for client overview with calculated metrics
CREATE OR REPLACE VIEW client_overview AS
SELECT 
    cp.*,
    l.name as preferred_location_name,
    CASE 
        WHEN cp.total_visits = 0 THEN 'New'
        WHEN cp.total_visits BETWEEN 1 AND 5 THEN 'Regular'
        WHEN cp.total_visits BETWEEN 6 AND 15 THEN 'Frequent'
        ELSE 'VIP'
    END as client_tier,
    CASE 
        WHEN cp.last_visit IS NULL THEN 'Never visited'
        WHEN cp.last_visit > NOW() - INTERVAL '30 days' THEN 'Recent'
        WHEN cp.last_visit > NOW() - INTERVAL '90 days' THEN 'Inactive'
        ELSE 'Long inactive'
    END as visit_status,
    CASE 
        WHEN cp.medical_conditions IS NOT NULL OR cp.allergies IS NOT NULL THEN true
        ELSE false
    END as has_health_considerations
FROM client_profiles cp
LEFT JOIN locations l ON cp.preferred_location_id = l.id
WHERE cp.is_active = true;

-- Create function to update visit tracking
CREATE OR REPLACE FUNCTION update_client_visit(client_id uuid)
RETURNS void AS $$
BEGIN
    UPDATE client_profiles 
    SET 
        last_visit = NOW(),
        total_visits = COALESCE(total_visits, 0) + 1,
        updated_at = NOW()
    WHERE id = client_id;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate membership number
CREATE OR REPLACE FUNCTION generate_membership_number()
RETURNS text AS $$
DECLARE
    new_number text;
    exists_check boolean;
BEGIN
    LOOP
        -- Generate format: SPA-YYYY-NNNNNN
        new_number := 'SPA-' || EXTRACT(YEAR FROM NOW()) || '-' || LPAD((RANDOM() * 999999)::int::text, 6, '0');
        
        -- Check if it exists
        SELECT EXISTS(SELECT 1 FROM client_profiles WHERE membership_number = new_number) INTO exists_check;
        
        -- If it doesn't exist, we can use it
        IF NOT exists_check THEN
            EXIT;
        END IF;
    END LOOP;
    
    RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate QR code
CREATE OR REPLACE FUNCTION generate_qr_code()
RETURNS text AS $$
DECLARE
    new_qr text;
    exists_check boolean;
BEGIN
    LOOP
        -- Generate random QR code
        new_qr := 'QR' || LPAD((RANDOM() * 99999999)::int::text, 8, '0');
        
        -- Check if it exists
        SELECT EXISTS(SELECT 1 FROM client_profiles WHERE qr_code = new_qr) INTO exists_check;
        
        -- If it doesn't exist, we can use it
        IF NOT exists_check THEN
            EXIT;
        END IF;
    END LOOP;
    
    RETURN new_qr;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate membership number and QR code
CREATE OR REPLACE FUNCTION auto_generate_client_codes()
RETURNS trigger AS $$
BEGIN
    -- Generate membership number if not provided
    IF NEW.membership_number IS NULL THEN
        NEW.membership_number := generate_membership_number();
    END IF;
    
    -- Generate QR code if not provided
    IF NEW.qr_code IS NULL THEN
        NEW.qr_code := generate_qr_code();
    END IF;
    
    -- Generate full_name from first_name and last_name
    NEW.full_name := TRIM(COALESCE(NEW.first_name, '') || ' ' || COALESCE(NEW.last_name, ''));
    
    -- Set updated_at
    NEW.updated_at := NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_auto_generate_client_codes ON client_profiles;
CREATE TRIGGER trigger_auto_generate_client_codes
    BEFORE INSERT OR UPDATE ON client_profiles
    FOR EACH ROW
    EXECUTE FUNCTION auto_generate_client_codes();

-- Insert some sample data if the table is empty
INSERT INTO client_profiles (
    email, phone, first_name, last_name, date_of_birth, 
    address, city, state, zip_code, marketing_consent
) 
SELECT * FROM (VALUES
    ('john.doe@email.com', '555-0101', 'John', 'Doe', '1985-03-15', '123 Main St', 'Anytown', 'CA', '90210', true),
    ('jane.smith@email.com', '555-0102', 'Jane', 'Smith', '1990-07-22', '456 Oak Ave', 'Somewhere', 'NY', '10001', false),
    ('mike.johnson@email.com', '555-0103', 'Mike', 'Johnson', '1988-11-08', '789 Pine Rd', 'Elsewhere', 'TX', '75001', true)
) AS sample_data(email, phone, first_name, last_name, date_of_birth, address, city, state, zip_code, marketing_consent)
WHERE NOT EXISTS (SELECT 1 FROM client_profiles LIMIT 1);
