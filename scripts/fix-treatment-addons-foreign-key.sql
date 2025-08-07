-- First, let's clean up any orphaned records and fix the foreign key issue
-- Step 1: Remove any existing foreign key constraints
DO $$
BEGIN
    -- Drop existing foreign key constraint if it exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_treatment_addons_treatment_id' 
        AND table_name = 'treatment_addons'
    ) THEN
        ALTER TABLE treatment_addons DROP CONSTRAINT fk_treatment_addons_treatment_id;
    END IF;
END $$;

-- Step 2: Clean up orphaned records (set treatment_id to NULL for non-existent treatments)
UPDATE treatment_addons 
SET treatment_id = NULL 
WHERE treatment_id IS NOT NULL 
AND treatment_id NOT IN (SELECT id FROM treatments WHERE id IS NOT NULL);

-- Step 3: Drop and recreate the table with the correct structure
DROP TABLE IF EXISTS treatment_addons CASCADE;

-- Create the simplified treatment_addons table
CREATE TABLE IF NOT EXISTS public.treatment_addons (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NULL,
  price numeric(10, 2) NOT NULL DEFAULT 0.00,
  duration integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  consent_required boolean NULL DEFAULT false,
  consent_text text NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT treatment_addons_pkey PRIMARY KEY (id),
  CONSTRAINT treatment_addons_name_unique UNIQUE (name),
  CONSTRAINT treatment_addons_price_positive CHECK (price >= 0),
  CONSTRAINT treatment_addons_duration_positive CHECK (duration >= 0)
) TABLESPACE pg_default;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_active 
ON public.treatment_addons USING btree (is_active) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_treatment_addons_name 
ON public.treatment_addons USING btree (name) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_treatment_addons_price 
ON public.treatment_addons USING btree (price) TABLESPACE pg_default;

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

-- Insert sample treatment addons (without treatment_id foreign key)
INSERT INTO public.treatment_addons (name, description, duration, price, is_active, consent_required, consent_text) VALUES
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
('Extended Session (15 min)', 'Add 15 minutes to your treatment', 15, 20.00, true, false, null),
('Extended Session (30 min)', 'Add 30 minutes to your treatment', 30, 35.00, true, false, null),
('Cupping Therapy Add-on', 'Traditional cupping therapy for muscle tension relief', 10, 40.00, true, true, 'Cupping may leave temporary marks on the skin. Please inform us of any skin sensitivities.'),
('Reflexology Enhancement', 'Add reflexology techniques to any treatment', 0, 25.00, true, false, null),
('Organic Product Upgrade', 'Upgrade to premium organic products', 0, 15.00, true, false, null)
ON CONFLICT (name) DO NOTHING;

-- Create view for active addons
CREATE OR REPLACE VIEW active_treatment_addons AS
SELECT 
    id,
    name,
    description,
    duration,
    price,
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

-- Create RLS policies if needed
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to manage addons
CREATE POLICY "Allow authenticated users to manage treatment addons" ON treatment_addons
    FOR ALL USING (auth.role() = 'authenticated');

-- Policy for public read access to active addons
CREATE POLICY "Allow public read access to active treatment addons" ON treatment_addons
    FOR SELECT USING (is_active = true);

-- Verify the table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' 
ORDER BY ordinal_position;

-- Show sample data
SELECT 
    id,
    name,
    description,
    price,
    duration,
    is_active,
    created_at
FROM treatment_addons 
ORDER BY name 
LIMIT 10;
