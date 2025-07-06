-- Create location_treatments junction table if it doesn't exist
CREATE TABLE IF NOT EXISTS location_treatments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    price DECIMAL(10,2),
    duration_minutes INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(location_id, treatment_id)
);

-- Enable RLS
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view location treatments they have access to" ON location_treatments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_location_assignments ula
            WHERE ula.location_id = location_treatments.location_id
            AND ula.user_id = auth.uid()
        )
        OR
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Admins can manage location treatments" ON location_treatments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.id = auth.uid()
            AND up.role IN ('admin', 'super_admin')
        )
    );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_location_treatments_location_id ON location_treatments(location_id);
CREATE INDEX IF NOT EXISTS idx_location_treatments_treatment_id ON location_treatments(treatment_id);
CREATE INDEX IF NOT EXISTS idx_location_treatments_active ON location_treatments(is_active);

-- Populate with existing data from treatments table
INSERT INTO location_treatments (location_id, treatment_id, is_active, price, duration_minutes)
SELECT 
    t.location_id,
    t.id as treatment_id,
    t.is_active,
    t.base_price as price,
    t.duration as duration_minutes
FROM treatments t
WHERE t.location_id IS NOT NULL
ON CONFLICT (location_id, treatment_id) DO NOTHING;

-- Add comment
COMMENT ON TABLE location_treatments IS 'Junction table linking locations to their available treatments with location-specific pricing and settings';
