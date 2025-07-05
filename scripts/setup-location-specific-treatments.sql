-- Add slug column to locations table
DO $$ 
BEGIN
    -- Add slug column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'locations' AND column_name = 'slug') THEN
        ALTER TABLE public.locations ADD COLUMN slug VARCHAR(50) UNIQUE;
    END IF;
END $$;

-- Create location-specific treatments table
CREATE TABLE IF NOT EXISTS public.location_treatments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES public.treatments(id) ON DELETE CASCADE,
    price_adjustment DECIMAL(10,2) DEFAULT 0.00,
    is_available BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(location_id, treatment_id)
);

-- Create location-specific addons table
CREATE TABLE IF NOT EXISTS public.location_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES public.treatment_addons(id) ON DELETE CASCADE,
    price_adjustment DECIMAL(10,2) DEFAULT 0.00,
    is_available BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(location_id, addon_id)
);

-- Add location slug and timing columns to first_visit_forms
DO $$ 
BEGIN
    -- Add location_slug column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'first_visit_forms' AND column_name = 'location_slug') THEN
        ALTER TABLE public.first_visit_forms ADD COLUMN location_slug VARCHAR(50);
    END IF;
    
    -- Add base_amount column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'first_visit_forms' AND column_name = 'base_amount') THEN
        ALTER TABLE public.first_visit_forms ADD COLUMN base_amount DECIMAL(10,2) DEFAULT 0.00;
    END IF;
    
    -- Add location_adjustments column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'first_visit_forms' AND column_name = 'location_adjustments') THEN
        ALTER TABLE public.first_visit_forms ADD COLUMN location_adjustments DECIMAL(10,2) DEFAULT 0.00;
    END IF;
    
    -- Add started_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'first_visit_forms' AND column_name = 'started_at') THEN
        ALTER TABLE public.first_visit_forms ADD COLUMN started_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Add time_to_complete column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'first_visit_forms' AND column_name = 'time_to_complete') THEN
        ALTER TABLE public.first_visit_forms ADD COLUMN time_to_complete INTEGER;
    END IF;
END $$;

-- Create form analytics table for individual treatment tracking
CREATE TABLE IF NOT EXISTS public.form_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    form_id UUID REFERENCES public.first_visit_forms(id) ON DELETE CASCADE,
    location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE,
    location_slug VARCHAR(50),
    treatment_id UUID REFERENCES public.treatments(id) ON DELETE SET NULL,
    addon_id UUID REFERENCES public.treatment_addons(id) ON DELETE SET NULL,
    action_type VARCHAR(20) NOT NULL, -- 'selected', 'deselected', 'viewed'
    base_price DECIMAL(10,2),
    adjusted_price DECIMAL(10,2),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE public.location_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_analytics ENABLE ROW LEVEL SECURITY;

-- Create policies for location_treatments
CREATE POLICY "Authenticated users can view location treatments" ON public.location_treatments
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage location treatments" ON public.location_treatments
    FOR ALL TO authenticated 
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create policies for location_addons
CREATE POLICY "Authenticated users can view location addons" ON public.location_addons
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage location addons" ON public.location_addons
    FOR ALL TO authenticated 
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create policies for form_analytics
CREATE POLICY "Authenticated users can view form analytics" ON public.form_analytics
    FOR SELECT TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'office')
        )
    );

CREATE POLICY "System can insert form analytics" ON public.form_analytics
    FOR INSERT TO authenticated 
    WITH CHECK (true);

-- Fix the location logging trigger to handle null user_id
CREATE OR REPLACE FUNCTION log_location_changes()
RETURNS TRIGGER AS $$
DECLARE
    change_description TEXT;
    changes_json JSONB;
    current_user_id UUID;
BEGIN
    -- Get current user ID, use a system UUID if null
    current_user_id := auth.uid();
    IF current_user_id IS NULL THEN
        current_user_id := '00000000-0000-0000-0000-000000000000'::UUID;
    END IF;

    -- Build change description and JSON
    IF TG_OP = 'INSERT' THEN
        change_description := 'Location "' || NEW.name || '" was created';
        changes_json := jsonb_build_object('new', row_to_json(NEW));
    ELSIF TG_OP = 'UPDATE' THEN
        change_description := 'Location "' || COALESCE(NEW.name, OLD.name) || '" was updated';
        changes_json := jsonb_build_object('old', row_to_json(OLD), 'new', row_to_json(NEW));
    ELSIF TG_OP = 'DELETE' THEN
        change_description := 'Location "' || OLD.name || '" was deleted';
        changes_json := jsonb_build_object('old', row_to_json(OLD));
    END IF;

    -- Only log if we have a valid user (not system user)
    IF current_user_id != '00000000-0000-0000-0000-000000000000'::UUID THEN
        INSERT INTO public.user_activity (
            user_id, 
            location_id, 
            activity_type, 
            activity_description, 
            metadata
        ) VALUES (
            current_user_id,
            COALESCE(NEW.id, OLD.id),
            'location_' || lower(TG_OP),
            change_description,
            changes_json
        );
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_location_treatments_location ON public.location_treatments(location_id);
CREATE INDEX IF NOT EXISTS idx_location_treatments_available ON public.location_treatments(location_id, is_available);
CREATE INDEX IF NOT EXISTS idx_location_addons_location ON public.location_addons(location_id);
CREATE INDEX IF NOT EXISTS idx_location_addons_available ON public.location_addons(location_id, is_available);
CREATE INDEX IF NOT EXISTS idx_form_analytics_location ON public.form_analytics(location_id);
CREATE INDEX IF NOT EXISTS idx_form_analytics_form ON public.form_analytics(form_id);
CREATE INDEX IF NOT EXISTS idx_first_visit_forms_slug ON public.first_visit_forms(location_slug);

-- Generate slugs for existing locations
UPDATE public.locations 
SET slug = LOWER(REGEXP_REPLACE(REGEXP_REPLACE(name, '[^a-zA-Z0-9\s-]', '', 'g'), '\s+', '-', 'g'))
WHERE slug IS NULL;

-- Update existing first_visit_forms with location slugs
UPDATE public.first_visit_forms 
SET location_slug = l.slug
FROM public.locations l 
WHERE first_visit_forms.location_id = l.id AND first_visit_forms.location_slug IS NULL;
