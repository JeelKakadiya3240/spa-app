-- Create treatment addon assignments table
CREATE TABLE IF NOT EXISTS treatment_addon_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    custom_price DECIMAL(10,2) NULL,
    is_available BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique combination of addon and treatment
    UNIQUE(addon_id, treatment_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_assignments_addon_id 
ON treatment_addon_assignments(addon_id);

CREATE INDEX IF NOT EXISTS idx_treatment_addon_assignments_treatment_id 
ON treatment_addon_assignments(treatment_id);

CREATE INDEX IF NOT EXISTS idx_treatment_addon_assignments_available 
ON treatment_addon_assignments(is_available);

-- Add some sample data
INSERT INTO treatment_addon_assignments (addon_id, treatment_id, custom_price, is_available) VALUES
-- Essential Oil Enhancement assignments
('mock-addon-1', '1', NULL, true),
('mock-addon-1', '2', 20.00, true),

-- Extended Session assignments  
('mock-addon-2', '1', NULL, true),
('mock-addon-2', '3', NULL, true),

-- Scalp Massage Add-on assignments
('mock-addon-4', '4', NULL, true)

ON CONFLICT (addon_id, treatment_id) DO NOTHING;

COMMENT ON TABLE treatment_addon_assignments IS 'Links treatment addons to specific treatments with optional custom pricing';
COMMENT ON COLUMN treatment_addon_assignments.custom_price IS 'Override price for this addon when used with this specific treatment';
COMMENT ON COLUMN treatment_addon_assignments.is_available IS 'Whether this addon is available for this treatment';
