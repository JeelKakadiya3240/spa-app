-- Create treatment_addon_associations table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.treatment_addon_associations (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    addon_id UUID NOT NULL,
    treatment_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT now(),
    CONSTRAINT treatment_addon_associations_pkey PRIMARY KEY (id),
    CONSTRAINT treatment_addon_associations_unique UNIQUE (addon_id, treatment_id),
    CONSTRAINT treatment_addon_associations_addon_id_fkey FOREIGN KEY (addon_id) REFERENCES treatment_addons (id) ON DELETE CASCADE,
    CONSTRAINT treatment_addon_associations_treatment_id_fkey FOREIGN KEY (treatment_id) REFERENCES treatments (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon 
ON public.treatment_addon_associations USING btree (addon_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment 
ON public.treatment_addon_associations USING btree (treatment_id) TABLESPACE pg_default;

-- Add RLS policies
ALTER TABLE public.treatment_addon_associations ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to manage associations
CREATE POLICY "Users can manage treatment addon associations" ON public.treatment_addon_associations
    FOR ALL USING (auth.role() = 'authenticated');

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_treatment_addon_associations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_treatment_addon_associations_updated_at 
ON public.treatment_addon_associations;

CREATE TRIGGER trigger_update_treatment_addon_associations_updated_at
    BEFORE UPDATE ON public.treatment_addon_associations
    FOR EACH ROW
    EXECUTE FUNCTION update_treatment_addon_associations_updated_at();

-- Add some sample data if tables are empty
DO $$
BEGIN
    -- Only add sample data if the associations table is empty
    IF NOT EXISTS (SELECT 1 FROM public.treatment_addon_associations LIMIT 1) THEN
        -- Insert some sample associations if we have addons and treatments
        INSERT INTO public.treatment_addon_associations (addon_id, treatment_id)
        SELECT 
            ta.id as addon_id,
            t.id as treatment_id
        FROM public.treatment_addons ta
        CROSS JOIN public.treatments t
        WHERE ta.name ILIKE '%aromatherapy%' 
        AND t.name ILIKE '%massage%'
        LIMIT 3;
        
        RAISE NOTICE 'Sample treatment addon associations created';
    END IF;
END $$;

RAISE NOTICE 'Treatment addon associations table setup complete';
