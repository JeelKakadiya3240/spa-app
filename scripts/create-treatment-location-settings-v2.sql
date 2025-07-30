-- Create treatment_location_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS treatment_location_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  is_available BOOLEAN NOT NULL DEFAULT true,
  price DECIMAL(10,2),
  duration INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(treatment_id, location_id)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_location_settings_treatment_id ON treatment_location_settings(treatment_id);
CREATE INDEX IF NOT EXISTS idx_treatment_location_settings_location_id ON treatment_location_settings(location_id);
CREATE INDEX IF NOT EXISTS idx_treatment_location_settings_available ON treatment_location_settings(is_available);

-- Create a function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_treatment_location_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS trigger_update_treatment_location_settings_updated_at ON treatment_location_settings;
CREATE TRIGGER trigger_update_treatment_location_settings_updated_at
    BEFORE UPDATE ON treatment_location_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_treatment_location_settings_updated_at();

-- Insert some sample data if the table is empty
INSERT INTO treatment_location_settings (treatment_id, location_id, is_available, price, duration)
SELECT 
    t.id as treatment_id,
    l.id as location_id,
    true as is_available,
    NULL as price, -- Use treatment's base price
    NULL as duration -- Use treatment's base duration
FROM treatments t
CROSS JOIN locations l
WHERE t.name = 'testtt' AND l.name IN ('Downtown Spa', 'JSO Spa Honolulu')
ON CONFLICT (treatment_id, location_id) DO NOTHING;
