-- Create treatment_addons table without foreign key constraint first
CREATE TABLE IF NOT EXISTS public.treatment_addons (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  treatment_id uuid NULL,
  name text NOT NULL,
  description text NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  duration integer NOT NULL DEFAULT 0,
  base_price numeric(10, 2) NOT NULL DEFAULT 0.00,
  consent_required boolean NULL DEFAULT false,
  consent_text text NULL,
  CONSTRAINT treatment_addons_pkey PRIMARY KEY (id)
) TABLESPACE pg_default;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id 
ON public.treatment_addons USING btree (treatment_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_treatment_addons_active 
ON public.treatment_addons USING btree (is_active) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_treatment_addons_name 
ON public.treatment_addons USING btree (name) TABLESPACE pg_default;

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_treatment_addons_updated_at ON treatment_addons;
CREATE TRIGGER update_treatment_addons_updated_at
    BEFORE UPDATE ON treatment_addons
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Clean up any existing data with invalid treatment_id references
UPDATE treatment_addons 
SET treatment_id = NULL 
WHERE treatment_id IS NOT NULL 
AND treatment_id NOT IN (SELECT id FROM treatments WHERE treatments.id IS NOT NULL);

-- Insert sample treatment addons (without treatment_id to avoid foreign key issues)
INSERT INTO public.treatment_addons (name, description, duration, base_price, is_active, consent_required, consent_text) VALUES
('Aromatherapy Enhancement', 'Add essential oils to enhance relaxation and therapeutic benefits', 0, 25.00, true, false, null),
('Hot Towel Service', 'Warm towel treatment for ultimate relaxation and muscle relief', 5, 15.00, true, false, null),
('Scalp Massage Add-on', 'Relaxing scalp massage to reduce tension and promote circulation', 15, 30.00, true, false, null),
('Paraffin Hand Treatment', 'Moisturizing paraffin treatment for soft, smooth hands', 10, 20.00, true, false, null),
('Eye Treatment Enhancement', 'Specialized eye area treatment with cooling gel masks', 10, 35.00, true, false, null),
('Foot Reflexology Add-on', 'Therapeutic foot massage focusing on pressure points', 20, 40.00, true, false, null),
('Hot Stone Enhancement', 'Add heated stones to any massage for deeper muscle relaxation', 0, 45.00, true, true, 'Hot stone therapy may cause burns if stones are too hot. Please inform your therapist of any sensitivity to heat.'),
('CBD Oil Enhancement', 'Premium CBD-infused oils for enhanced relaxation and pain relief', 0, 50.00, true, true, 'CBD products may interact with certain medications. Please consult with your healthcare provider if you have concerns.'),
('Exfoliation Upgrade', 'Full body exfoliation treatment to remove dead skin cells', 15, 25.00, true, false, null),
('Hydrating Mask Add-on', 'Intensive hydrating facial mask for dry or mature skin', 10, 30.00, true, false, null),
('Deep Tissue Enhancement', 'Upgrade to deep tissue techniques for muscle tension relief', 0, 20.00, true, false, null),
('Cupping Therapy Add-on', 'Traditional cupping therapy for improved circulation', 15, 35.00, true, true, 'Cupping may leave temporary marks on the skin. Please inform us of any blood disorders.'),
('Reflexology Foot Soak', 'Therapeutic foot soak with essential oils before treatment', 10, 18.00, true, false, null),
('Himalayan Salt Scrub', 'Exfoliating salt scrub with mineral-rich Himalayan salt', 20, 40.00, true, false, null),
('Cooling Gel Mask', 'Refreshing cooling mask for sensitive or inflamed skin', 15, 25.00, true, false, null)
ON CONFLICT (name) DO NOTHING;

-- Add foreign key constraint safely after data is clean
DO $$
BEGIN
    -- Check if treatments table exists and has data
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
        -- Only add constraint if there are no orphaned records
        IF NOT EXISTS (
            SELECT 1 FROM treatment_addons 
            WHERE treatment_id IS NOT NULL 
            AND treatment_id NOT IN (SELECT id FROM treatments)
        ) THEN
            -- Drop existing constraint if it exists
            ALTER TABLE treatment_addons DROP CONSTRAINT IF EXISTS fk_treatment_addons_treatment_id;
            
            -- Add the foreign key constraint
            ALTER TABLE treatment_addons 
            ADD CONSTRAINT fk_treatment_addons_treatment_id 
            FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE SET NULL;
            
            RAISE NOTICE 'Foreign key constraint added successfully';
        ELSE
            RAISE NOTICE 'Skipping foreign key constraint due to orphaned records';
        END IF;
    ELSE
        RAISE NOTICE 'Treatments table does not exist, skipping foreign key constraint';
    END IF;
END $$;

-- Create view for active addons
CREATE OR REPLACE VIEW active_treatment_addons AS
SELECT 
    id,
    treatment_id,
    name,
    description,
    duration,
    base_price,
    consent_required,
    consent_text,
    created_at,
    updated_at
FROM treatment_addons 
WHERE is_active = true
ORDER BY name;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON treatment_addons TO authenticated;
GRANT SELECT ON active_treatment_addons TO authenticated;

-- Create RLS policies if RLS is enabled
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE c.relname = 'treatment_addons' 
        AND n.nspname = 'public'
        AND c.relrowsecurity = true
    ) THEN
        -- Enable RLS
        ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;
        
        -- Create policies
        DROP POLICY IF EXISTS "Enable read access for authenticated users" ON treatment_addons;
        CREATE POLICY "Enable read access for authenticated users" ON treatment_addons
            FOR SELECT USING (auth.role() = 'authenticated');
            
        DROP POLICY IF EXISTS "Enable insert for authenticated users" ON treatment_addons;
        CREATE POLICY "Enable insert for authenticated users" ON treatment_addons
            FOR INSERT WITH CHECK (auth.role() = 'authenticated');
            
        DROP POLICY IF EXISTS "Enable update for authenticated users" ON treatment_addons;
        CREATE POLICY "Enable update for authenticated users" ON treatment_addons
            FOR UPDATE USING (auth.role() = 'authenticated');
            
        DROP POLICY IF EXISTS "Enable delete for authenticated users" ON treatment_addons;
        CREATE POLICY "Enable delete for authenticated users" ON treatment_addons
            FOR DELETE USING (auth.role() = 'authenticated');
    END IF;
END $$;

-- Show final table structure
\d treatment_addons;

-- Show sample data
SELECT 
    name, 
    base_price, 
    duration, 
    is_active, 
    consent_required 
FROM treatment_addons 
ORDER BY name 
LIMIT 10;
