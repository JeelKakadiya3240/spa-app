-- Create treatment_addons table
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

-- Add foreign key constraint if treatments table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
        ALTER TABLE treatment_addons 
        ADD CONSTRAINT fk_treatment_addons_treatment_id 
        FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Insert sample treatment addons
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
('Hydrating Mask Add-on', 'Intensive hydrating facial mask for dry or mature skin', 10, 30.00, true, false, null)
ON CONFLICT (name) DO NOTHING;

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
GRANT USAGE ON SEQUENCE treatment_addons_id_seq TO authenticated;
