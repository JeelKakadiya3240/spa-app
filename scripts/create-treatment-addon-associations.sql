-- Create treatment_addon_associations table to link addons with specific treatments
CREATE TABLE IF NOT EXISTS treatment_addon_associations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique combinations
    UNIQUE(addon_id, treatment_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_addon_id ON treatment_addon_associations(addon_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addon_associations_treatment_id ON treatment_addon_associations(treatment_id);

-- Add some sample data if tables exist and have data
DO $$
DECLARE
    addon_count INTEGER;
    treatment_count INTEGER;
BEGIN
    -- Check if we have addons and treatments
    SELECT COUNT(*) INTO addon_count FROM treatment_addons WHERE is_active = true;
    SELECT COUNT(*) INTO treatment_count FROM treatments WHERE is_active = true;
    
    IF addon_count > 0 AND treatment_count > 0 THEN
        -- Insert some sample associations (optional)
        INSERT INTO treatment_addon_associations (addon_id, treatment_id)
        SELECT 
            ta.id as addon_id,
            t.id as treatment_id
        FROM treatment_addons ta
        CROSS JOIN treatments t
        WHERE ta.is_active = true 
        AND t.is_active = true
        AND ta.name ILIKE '%hot stone%'
        AND t.name ILIKE '%massage%'
        ON CONFLICT (addon_id, treatment_id) DO NOTHING;
        
        RAISE NOTICE 'Sample treatment addon associations created';
    ELSE
        RAISE NOTICE 'No addons or treatments found, skipping sample data';
    END IF;
END $$;

-- Add comments
COMMENT ON TABLE treatment_addon_associations IS 'Links treatment addons to specific treatments they can be used with';
COMMENT ON COLUMN treatment_addon_associations.addon_id IS 'Reference to the treatment addon';
COMMENT ON COLUMN treatment_addon_associations.treatment_id IS 'Reference to the treatment this addon can be used with';
