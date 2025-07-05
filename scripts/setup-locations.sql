-- Add only the essential columns we need to the existing locations table
DO $$ 
BEGIN
    -- Add address column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'address') THEN
        ALTER TABLE public.locations ADD COLUMN address TEXT;
    END IF;
    
    -- Add city column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'city') THEN
        ALTER TABLE public.locations ADD COLUMN city VARCHAR(100);
    END IF;
    
    -- Add state column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'state') THEN
        ALTER TABLE public.locations ADD COLUMN state VARCHAR(50);
    END IF;
    
    -- Add zip_code column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'zip_code') THEN
        ALTER TABLE public.locations ADD COLUMN zip_code VARCHAR(20);
    END IF;
    
    -- Add phone column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'phone') THEN
        ALTER TABLE public.locations ADD COLUMN phone VARCHAR(20);
    END IF;
    
    -- Add email column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'email') THEN
        ALTER TABLE public.locations ADD COLUMN email VARCHAR(255);
    END IF;
    
    -- Add is_active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'is_active') THEN
        ALTER TABLE public.locations ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;
    
    -- Add location_id to user_profiles table if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'location_id') THEN
        ALTER TABLE public.user_profiles ADD COLUMN location_id UUID REFERENCES public.locations(id);
    END IF;
END $$;

-- Enable RLS
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Authenticated users can view locations" ON public.locations;
DROP POLICY IF EXISTS "Admins can manage locations" ON public.locations;

-- Create policies for locations
CREATE POLICY "Authenticated users can view locations" ON public.locations
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage locations" ON public.locations
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_locations_active ON public.locations(is_active);
CREATE INDEX IF NOT EXISTS idx_user_profiles_location ON public.user_profiles(location_id);

-- Insert sample locations (only if table is empty)
INSERT INTO public.locations (name, address, city, state, zip_code, phone, email, is_active) 
SELECT * FROM (VALUES
    ('JSO Spa Downtown', '123 Main Street', 'Downtown', 'CA', '90210', '(555) 123-4567', 'downtown@jsospa.com', true),
    ('JSO Spa Westside', '456 Oak Avenue', 'Westside', 'CA', '90211', '(555) 234-5678', 'westside@jsospa.com', true),
    ('JSO Spa Uptown', '789 Pine Boulevard', 'Uptown', 'CA', '90212', '(555) 345-6789', 'uptown@jsospa.com', true)
) AS new_locations(name, address, city, state, zip_code, phone, email, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.locations LIMIT 1);
