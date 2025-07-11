-- Create treatment_addons table with complete structure
-- This script sets up the treatment add-ons system for the spa management application

-- First, create the trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create the treatment_addons table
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

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id 
ON public.treatment_addons USING btree (treatment_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_treatment_addons_active 
ON public.treatment_addons USING btree (is_active) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_treatment_addons_name 
ON public.treatment_addons USING btree (name) TABLESPACE pg_default;

-- Add foreign key constraint to treatments table if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
        ALTER TABLE public.treatment_addons 
        ADD CONSTRAINT fk_treatment_addons_treatment_id 
        FOREIGN KEY (treatment_id) REFERENCES public.treatments(id) 
        ON DELETE SET NULL;
    END IF;
EXCEPTION
    WHEN duplicate_object THEN
        -- Constraint already exists, do nothing
        NULL;
END $$;

-- Drop existing triggers if they exist to avoid conflicts
DROP TRIGGER IF EXISTS trigger_update_treatment_addons_updated_at ON public.treatment_addons;
DROP TRIGGER IF EXISTS update_treatment_addons_updated_at ON public.treatment_addons;

-- Create the updated_at trigger
CREATE TRIGGER update_treatment_addons_updated_at 
BEFORE UPDATE ON public.treatment_addons 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE public.treatment_addons ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "treatment_addons_read_policy" ON public.treatment_addons;
DROP POLICY IF EXISTS "treatment_addons_write_policy" ON public.treatment_addons;

CREATE POLICY "treatment_addons_read_policy" 
ON public.treatment_addons FOR SELECT 
USING (true);

CREATE POLICY "treatment_addons_write_policy" 
ON public.treatment_addons FOR ALL 
USING (auth.role() = 'authenticated');

-- Insert sample treatment add-ons data
INSERT INTO public.treatment_addons (
    name, 
    description, 
    duration, 
    base_price, 
    consent_required, 
    consent_text,
    is_active
) VALUES 
(
    'Hot Stone Enhancement',
    'Add heated basalt stones to your massage for deeper muscle relaxation and improved circulation.',
    15,
    25.00,
    false,
    NULL,
    true
),
(
    'Aromatherapy Upgrade',
    'Enhance your treatment with custom essential oil blends tailored to your wellness goals.',
    5,
    15.00,
    false,
    NULL,
    true
),
(
    'CBD Oil Treatment',
    'Premium CBD-infused oils for enhanced relaxation and anti-inflammatory benefits.',
    10,
    35.00,
    true,
    'I understand that CBD products may interact with certain medications and confirm I have discussed this with my healthcare provider if applicable.',
    true
),
(
    'Cupping Therapy',
    'Traditional cupping technique to improve blood flow and release muscle tension.',
    20,
    30.00,
    true,
    'I understand that cupping may leave temporary circular marks on the skin and consent to this treatment.',
    true
),
(
    'Paraffin Hand Treatment',
    'Moisturizing paraffin wax treatment for hands during your facial or massage.',
    15,
    20.00,
    false,
    NULL,
    true
),
(
    'Scalp Massage Add-on',
    'Relaxing scalp massage with nourishing oils to promote circulation and stress relief.',
    10,
    18.00,
    false,
    NULL,
    true
),
(
    'Eye Treatment Enhancement',
    'Specialized under-eye treatment with peptide serums and cooling masks.',
    15,
    28.00,
    false,
    NULL,
    true
),
(
    'Microcurrent Facial Boost',
    'Non-invasive electrical stimulation to tone facial muscles and improve skin texture.',
    20,
    45.00,
    true,
    'I confirm I am not pregnant, do not have a pacemaker, and have no metal implants in the treatment area.',
    true
),
(
    'Lymphatic Drainage Enhancement',
    'Gentle manual lymphatic drainage techniques to reduce puffiness and promote detoxification.',
    25,
    40.00,
    false,
    NULL,
    true
),
(
    'Collagen Mask Upgrade',
    'Premium collagen-infused mask for enhanced hydration and anti-aging benefits.',
    10,
    22.00,
    false,
    NULL,
    true
)
ON CONFLICT (id) DO NOTHING;

-- Verification queries
DO $$
BEGIN
    RAISE NOTICE 'Treatment addons table created successfully!';
    RAISE NOTICE 'Total addons inserted: %', (SELECT COUNT(*) FROM public.treatment_addons);
END $$;

-- Display sample data
SELECT 
    name,
    duration || ' min' as duration,
    '$' || base_price as price,
    CASE WHEN consent_required THEN 'Yes' ELSE 'No' END as consent_required,
    CASE WHEN is_active THEN 'Active' ELSE 'Inactive' END as status
FROM public.treatment_addons 
ORDER BY base_price;

-- Show table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatment_addons' 
ORDER BY ordinal_position;

-- Show indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'treatment_addons';

-- Show triggers
SELECT 
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'treatment_addons';
