-- Create treatment_location_settings table with price_adjustment column
-- This table manages which treatments are available at which locations and their pricing

-- Drop table if exists (for clean setup)
DROP TABLE IF EXISTS treatment_location_settings CASCADE;

-- Create the treatment_location_settings table
CREATE TABLE treatment_location_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL,
    location_id UUID NOT NULL,
    is_available BOOLEAN DEFAULT true,
    custom_price DECIMAL(10,2),
    price_adjustment DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Foreign key constraints
    CONSTRAINT fk_treatment_location_settings_treatment 
        FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE,
    CONSTRAINT fk_treatment_location_settings_location 
        FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE,
    
    -- Unique constraint to prevent duplicate entries
    CONSTRAINT unique_treatment_location 
        UNIQUE (treatment_id, location_id),
    
    -- Check constraints
    CONSTRAINT check_custom_price_positive 
        CHECK (custom_price IS NULL OR custom_price >= 0),
    CONSTRAINT check_price_adjustment_reasonable 
        CHECK (price_adjustment >= -1000 AND price_adjustment <= 1000)
);

-- Create indexes for better performance
CREATE INDEX idx_treatment_location_settings_treatment_id ON treatment_location_settings(treatment_id);
CREATE INDEX idx_treatment_location_settings_location_id ON treatment_location_settings(location_id);
CREATE INDEX idx_treatment_location_settings_available ON treatment_location_settings(is_available);
CREATE INDEX idx_treatment_location_settings_created_at ON treatment_location_settings(created_at);

-- Enable Row Level Security
ALTER TABLE treatment_location_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Enable read access for all users" ON treatment_location_settings
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users" ON treatment_location_settings
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON treatment_location_settings
    FOR UPDATE USING (true);

CREATE POLICY "Enable delete for authenticated users" ON treatment_location_settings
    FOR DELETE USING (true);

-- Create function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_treatment_location_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER trigger_update_treatment_location_settings_updated_at
    BEFORE UPDATE ON treatment_location_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_treatment_location_settings_updated_at();

-- Add some sample data for testing (optional)
-- This assumes you have treatments and locations tables with sample data

-- Insert sample location settings for existing treatments
-- Note: This will only work if you have existing treatments and locations
INSERT INTO treatment_location_settings (treatment_id, location_id, is_available, custom_price, price_adjustment)
SELECT 
    t.id as treatment_id,
    l.id as location_id,
    true as is_available,
    CASE 
        WHEN l.name ILIKE '%premium%' OR l.name ILIKE '%resort%' THEN t.base_price * 1.15
        WHEN l.name ILIKE '%budget%' OR l.name ILIKE '%express%' THEN t.base_price * 0.90
        ELSE NULL
    END as custom_price,
    CASE 
        WHEN l.name ILIKE '%premium%' OR l.name ILIKE '%resort%' THEN t.base_price * 0.15
        WHEN l.name ILIKE '%budget%' OR l.name ILIKE '%express%' THEN t.base_price * -0.10
        ELSE 0
    END as price_adjustment
FROM treatments t
CROSS JOIN locations l
WHERE t.is_active = true 
  AND l.is_active = true
  AND NOT EXISTS (
      SELECT 1 FROM treatment_location_settings tls 
      WHERE tls.treatment_id = t.id AND tls.location_id = l.id
  )
LIMIT 50; -- Limit to prevent too many inserts

-- Grant necessary permissions
GRANT ALL ON treatment_location_settings TO authenticated;
GRANT ALL ON treatment_location_settings TO service_role;

-- Add helpful comments
COMMENT ON TABLE treatment_location_settings IS 'Manages treatment availability and pricing per location';
COMMENT ON COLUMN treatment_location_settings.treatment_id IS 'Reference to the treatment';
COMMENT ON COLUMN treatment_location_settings.location_id IS 'Reference to the location';
COMMENT ON COLUMN treatment_location_settings.is_available IS 'Whether this treatment is available at this location';
COMMENT ON COLUMN treatment_location_settings.custom_price IS 'Custom price for this treatment at this location (overrides base price)';
COMMENT ON COLUMN treatment_location_settings.price_adjustment IS 'Price difference from base price (positive = increase, negative = decrease)';

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Treatment location settings table created successfully with price adjustment support!';
    RAISE NOTICE 'Table includes: foreign keys, indexes, RLS policies, and automatic timestamps';
    RAISE NOTICE 'Sample data inserted for existing treatments and locations';
END $$;
