-- Remove is_available column from location_treatments (simplified to only is_active)
ALTER TABLE location_treatments DROP COLUMN IF EXISTS is_available;

-- Ensure location_treatments has the correct structure
ALTER TABLE location_treatments 
ADD COLUMN IF NOT EXISTS price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;

-- Create pricing history table for audit trail
CREATE TABLE IF NOT EXISTS location_treatment_price_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    old_price DECIMAL(10,2),
    new_price DECIMAL(10,2),
    old_price_adjustment DECIMAL(10,2) DEFAULT 0,
    new_price_adjustment DECIMAL(10,2) DEFAULT 0,
    old_duration_minutes INTEGER,
    new_duration_minutes INTEGER,
    change_type TEXT NOT NULL CHECK (change_type IN ('price_update', 'adjustment_update', 'duration_update', 'activation', 'deactivation', 'initial_setup')),
    changed_by UUID REFERENCES auth.users(id),
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reason TEXT
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_price_history_location_id ON location_treatment_price_history(location_id);
CREATE INDEX IF NOT EXISTS idx_price_history_treatment_id ON location_treatment_price_history(treatment_id);
CREATE INDEX IF NOT EXISTS idx_price_history_changed_at ON location_treatment_price_history(changed_at);

-- Enable RLS
ALTER TABLE location_treatment_price_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for price history
DROP POLICY IF EXISTS "Users can view price history" ON location_treatment_price_history;
CREATE POLICY "Users can view price history" ON location_treatment_price_history
    FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can insert price history" ON location_treatment_price_history;
CREATE POLICY "Authenticated users can insert price history" ON location_treatment_price_history
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Update location_treatments RLS policies to reflect simplified system
DROP POLICY IF EXISTS "Users can view location treatments" ON location_treatments;
CREATE POLICY "Users can view location treatments" ON location_treatments
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage location treatments" ON location_treatments;
CREATE POLICY "Authenticated users can manage location treatments" ON location_treatments
    FOR ALL USING (auth.role() = 'authenticated');

-- Function to automatically track price changes
CREATE OR REPLACE FUNCTION track_location_treatment_changes()
RETURNS TRIGGER AS $$
BEGIN
    -- Track price changes
    IF OLD.price IS DISTINCT FROM NEW.price THEN
        INSERT INTO location_treatment_price_history (
            location_id, treatment_id, old_price, new_price, 
            change_type, changed_by, reason
        ) VALUES (
            NEW.location_id, NEW.treatment_id, OLD.price, NEW.price,
            'price_update', auth.uid(), 'Price updated'
        );
    END IF;
    
    -- Track price adjustment changes
    IF OLD.price_adjustment IS DISTINCT FROM NEW.price_adjustment THEN
        INSERT INTO location_treatment_price_history (
            location_id, treatment_id, old_price_adjustment, new_price_adjustment,
            change_type, changed_by, reason
        ) VALUES (
            NEW.location_id, NEW.treatment_id, OLD.price_adjustment, NEW.price_adjustment,
            'adjustment_update', auth.uid(), 'Price adjustment updated'
        );
    END IF;
    
    -- Track duration changes
    IF OLD.duration_minutes IS DISTINCT FROM NEW.duration_minutes THEN
        INSERT INTO location_treatment_price_history (
            location_id, treatment_id, old_duration_minutes, new_duration_minutes,
            change_type, changed_by, reason
        ) VALUES (
            NEW.location_id, NEW.treatment_id, OLD.duration_minutes, NEW.duration_minutes,
            'duration_update', auth.uid(), 'Duration updated'
        );
    END IF;
    
    -- Track activation/deactivation
    IF OLD.is_active IS DISTINCT FROM NEW.is_active THEN
        INSERT INTO location_treatment_price_history (
            location_id, treatment_id, change_type, changed_by, reason
        ) VALUES (
            NEW.location_id, NEW.treatment_id, 
            CASE WHEN NEW.is_active THEN 'activation' ELSE 'deactivation' END,
            auth.uid(), 
            CASE WHEN NEW.is_active THEN 'Treatment activated' ELSE 'Treatment deactivated' END
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic price change tracking
DROP TRIGGER IF EXISTS location_treatment_changes_trigger ON location_treatments;
CREATE TRIGGER location_treatment_changes_trigger
    AFTER UPDATE ON location_treatments
    FOR EACH ROW
    EXECUTE FUNCTION track_location_treatment_changes();

-- Function to track initial setup
CREATE OR REPLACE FUNCTION track_initial_location_treatment_setup()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO location_treatment_price_history (
        location_id, treatment_id, new_price, new_price_adjustment, new_duration_minutes,
        change_type, changed_by, reason
    ) VALUES (
        NEW.location_id, NEW.treatment_id, NEW.price, NEW.price_adjustment, NEW.duration_minutes,
        'initial_setup', auth.uid(), 'Treatment added to location'
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for initial setup tracking
DROP TRIGGER IF EXISTS location_treatment_initial_setup_trigger ON location_treatments;
CREATE TRIGGER location_treatment_initial_setup_trigger
    AFTER INSERT ON location_treatments
    FOR EACH ROW
    EXECUTE FUNCTION track_initial_location_treatment_setup();
