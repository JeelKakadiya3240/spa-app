-- Ensure location_treatments table exists with correct structure
CREATE TABLE IF NOT EXISTS location_treatments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    is_available BOOLEAN DEFAULT false,
    price_adjustment DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(location_id, treatment_id)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_location_treatments_location_id ON location_treatments(location_id);
CREATE INDEX IF NOT EXISTS idx_location_treatments_treatment_id ON location_treatments(treatment_id);
CREATE INDEX IF NOT EXISTS idx_location_treatments_available ON location_treatments(is_available);

-- Enable RLS
ALTER TABLE location_treatments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view location treatments" ON location_treatments;
CREATE POLICY "Users can view location treatments" ON location_treatments
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage location treatments" ON location_treatments;
CREATE POLICY "Authenticated users can manage location treatments" ON location_treatments
    FOR ALL USING (auth.role() = 'authenticated');

-- Add some sample data if the table is empty
INSERT INTO location_treatments (location_id, treatment_id, is_available, price_adjustment)
SELECT 
    l.id as location_id,
    t.id as treatment_id,
    true as is_available,
    0 as price_adjustment
FROM locations l
CROSS JOIN treatments t
WHERE l.is_active = true 
  AND t.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM location_treatments lt 
    WHERE lt.location_id = l.id AND lt.treatment_id = t.id
  )
LIMIT 50; -- Limit to prevent too many inserts

-- Update timestamps trigger
CREATE OR REPLACE FUNCTION update_location_treatments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_location_treatments_updated_at ON location_treatments;
CREATE TRIGGER update_location_treatments_updated_at
    BEFORE UPDATE ON location_treatments
    FOR EACH ROW
    EXECUTE FUNCTION update_location_treatments_updated_at();
