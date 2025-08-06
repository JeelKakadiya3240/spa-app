-- Create treatment_addons table with proper error handling
DO $$
BEGIN
    -- Drop table if it exists to start fresh
    DROP TABLE IF EXISTS treatment_addons CASCADE;
    
    -- Create the treatment_addons table
    CREATE TABLE treatment_addons (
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
    );
    
    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON treatment_addons USING btree (treatment_id);
    CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons USING btree (is_active);
    CREATE INDEX IF NOT EXISTS idx_treatment_addons_name ON treatment_addons USING btree (name);
    
    -- Create updated_at trigger function if it doesn't exist
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END;
    $$ language 'plpgsql';
    
    -- Create trigger for updated_at
    CREATE TRIGGER update_treatment_addons_updated_at
        BEFORE UPDATE ON treatment_addons
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    
    -- Add foreign key constraint only if treatments table exists and no orphaned records
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
        -- Clean up any orphaned records first
        UPDATE treatment_addons SET treatment_id = NULL 
        WHERE treatment_id IS NOT NULL 
        AND treatment_id NOT IN (SELECT id FROM treatments);
        
        -- Add the foreign key constraint
        ALTER TABLE treatment_addons 
        ADD CONSTRAINT fk_treatment_addons_treatment_id 
        FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Foreign key constraint added successfully';
    ELSE
        RAISE NOTICE 'Treatments table does not exist, skipping foreign key constraint';
    END IF;
    
    -- Insert sample data
    INSERT INTO treatment_addons (name, description, base_price, duration, consent_required, consent_text, is_active) VALUES
    ('Aromatherapy Enhancement', 'Add essential oils to enhance relaxation and therapeutic benefits', 25.00, 0, false, null, true),
    ('Hot Towel Service', 'Warm towel treatment for ultimate relaxation and muscle relief', 15.00, 5, false, null, true),
    ('Scalp Massage Add-on', 'Relaxing scalp massage to reduce tension and promote circulation', 30.00, 15, false, null, true),
    ('Hot Stone Enhancement', 'Add heated stones to any massage for deeper muscle relaxation', 45.00, 0, true, 'Hot stone therapy may cause burns if stones are too hot. Please inform your therapist of any sensitivity to heat.', true),
    ('CBD Oil Enhancement', 'Premium CBD-infused oils for enhanced relaxation and pain relief', 50.00, 0, true, 'CBD products may interact with certain medications. Please consult with your healthcare provider if you have concerns.', false),
    ('Paraffin Hand Treatment', 'Moisturizing paraffin treatment for soft, smooth hands', 20.00, 10, false, null, true),
    ('Cupping Therapy Add-on', 'Traditional cupping therapy to improve circulation and reduce muscle tension', 40.00, 20, true, 'Cupping may cause temporary marks on the skin. Please inform us of any blood disorders or skin conditions.', true),
    ('Reflexology Enhancement', 'Foot reflexology to stimulate pressure points and promote healing', 35.00, 15, false, null, true),
    ('Himalayan Salt Scrub', 'Exfoliating salt scrub with mineral-rich Himalayan salt', 30.00, 10, false, null, true),
    ('Collagen Face Mask', 'Anti-aging collagen mask to improve skin elasticity and hydration', 25.00, 0, false, null, true),
    ('Lymphatic Drainage', 'Gentle massage technique to stimulate lymphatic system', 55.00, 30, false, null, true),
    ('Prenatal Enhancement', 'Specialized techniques and positioning for expecting mothers', 20.00, 0, true, 'This service is designed for pregnant clients. Please confirm your pregnancy stage and any complications with your healthcare provider.', true),
    ('Deep Tissue Upgrade', 'Upgrade to deep tissue techniques for chronic muscle tension', 25.00, 0, false, null, true),
    ('Cooling Gel Treatment', 'Soothing cooling gel application for inflammation and muscle recovery', 18.00, 5, false, null, true),
    ('Meditation Session', 'Guided meditation session to enhance relaxation and mindfulness', 15.00, 10, false, null, true);
    
    -- Create a view for active addons
    CREATE OR REPLACE VIEW active_treatment_addons AS
    SELECT * FROM treatment_addons WHERE is_active = true;
    
    -- Grant permissions
    GRANT ALL ON treatment_addons TO authenticated;
    GRANT ALL ON active_treatment_addons TO authenticated;
    
    RAISE NOTICE 'Treatment addons table created successfully with % sample records', (SELECT COUNT(*) FROM treatment_addons);
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error creating treatment_addons table: %', SQLERRM;
        RAISE;
END $$;
