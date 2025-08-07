-- Fix treatment addon assignments table and relationships
DO $$
BEGIN
    -- Drop existing tables if they exist to start fresh
    DROP TABLE IF EXISTS treatment_addon_assignments CASCADE;
    
    -- Check if treatment_addons table exists and has the right structure
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatment_addons') THEN
        -- Check if category column exists, if not add it
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name = 'treatment_addons' AND column_name = 'category') THEN
            ALTER TABLE treatment_addons ADD COLUMN category text NULL;
            RAISE NOTICE 'Added category column to treatment_addons table';
        END IF;
        
        -- Update existing records to have base_price instead of price if needed
        IF EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'treatment_addons' AND column_name = 'price') THEN
            -- Rename price to base_price for consistency
            ALTER TABLE treatment_addons RENAME COLUMN price TO base_price;
            RAISE NOTICE 'Renamed price column to base_price in treatment_addons table';
        END IF;
        
        -- Ensure base_price column exists
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name = 'treatment_addons' AND column_name = 'base_price') THEN
            ALTER TABLE treatment_addons ADD COLUMN base_price numeric(10, 2) NOT NULL DEFAULT 0.00;
            RAISE NOTICE 'Added base_price column to treatment_addons table';
        END IF;
    ELSE
        -- Create treatment_addons table if it doesn't exist
        CREATE TABLE treatment_addons (
            id uuid NOT NULL DEFAULT gen_random_uuid(),
            name text NOT NULL,
            description text NULL,
            base_price numeric(10, 2) NOT NULL DEFAULT 0.00,
            duration integer NOT NULL DEFAULT 0,
            category text NULL,
            is_active boolean NOT NULL DEFAULT true,
            created_at timestamp with time zone NULL DEFAULT now(),
            updated_at timestamp with time zone NULL DEFAULT now(),
            CONSTRAINT treatment_addons_pkey PRIMARY KEY (id)
        );
        
        -- Create indexes
        CREATE INDEX IF NOT EXISTS idx_treatment_addons_active ON treatment_addons USING btree (is_active);
        CREATE INDEX IF NOT EXISTS idx_treatment_addons_name ON treatment_addons USING btree (name);
        CREATE INDEX IF NOT EXISTS idx_treatment_addons_category ON treatment_addons USING btree (category);
        
        RAISE NOTICE 'Created treatment_addons table';
    END IF;
    
    -- Create treatment_addon_assignments table
    CREATE TABLE treatment_addon_assignments (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        addon_id uuid NOT NULL,
        treatment_id uuid NOT NULL,
        custom_price numeric(10, 2) NULL,
        is_available boolean NOT NULL DEFAULT true,
        created_at timestamp with time zone NULL DEFAULT now(),
        updated_at timestamp with time zone NULL DEFAULT now(),
        CONSTRAINT treatment_addon_assignments_pkey PRIMARY KEY (id),
        CONSTRAINT treatment_addon_assignments_unique UNIQUE (addon_id, treatment_id)
    );
    
    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_treatment_addon_assignments_addon_id ON treatment_addon_assignments USING btree (addon_id);
    CREATE INDEX IF NOT EXISTS idx_treatment_addon_assignments_treatment_id ON treatment_addon_assignments USING btree (treatment_id);
    CREATE INDEX IF NOT EXISTS idx_treatment_addon_assignments_available ON treatment_addon_assignments USING btree (is_available);
    
    -- Add foreign key constraints
    ALTER TABLE treatment_addon_assignments 
    ADD CONSTRAINT fk_treatment_addon_assignments_addon_id 
    FOREIGN KEY (addon_id) REFERENCES treatment_addons(id) ON DELETE CASCADE;
    
    -- Add foreign key to treatments table if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
        ALTER TABLE treatment_addon_assignments 
        ADD CONSTRAINT fk_treatment_addon_assignments_treatment_id 
        FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE;
        RAISE NOTICE 'Added foreign key constraint to treatments table';
    ELSE
        RAISE NOTICE 'Treatments table does not exist, skipping foreign key constraint';
    END IF;
    
    -- Create updated_at trigger function if it doesn't exist
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END;
    $$ language 'plpgsql';
    
    -- Create triggers for updated_at
    CREATE TRIGGER update_treatment_addons_updated_at
        BEFORE UPDATE ON treatment_addons
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
        
    CREATE TRIGGER update_treatment_addon_assignments_updated_at
        BEFORE UPDATE ON treatment_addon_assignments
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    
    -- Insert sample treatment addons
    INSERT INTO treatment_addons (name, description, base_price, duration, category, is_active) VALUES
    ('Essential Oil Enhancement', 'Add premium essential oils to any treatment for enhanced aromatherapy benefits', 15.00, 0, 'Enhancement', true),
    ('Extended Session', 'Add 30 minutes to your treatment for deeper relaxation', 35.00, 30, 'Time Extension', true),
    ('Hot Towel Service', 'Warm towel application for enhanced relaxation and muscle relief', 10.00, 5, 'Comfort', true),
    ('Scalp Massage Add-on', 'Relaxing scalp massage to reduce tension and promote circulation', 20.00, 15, 'Massage', true),
    ('Aromatherapy Enhancement', 'Custom aromatherapy blend tailored to your needs', 18.00, 0, 'Enhancement', true),
    ('Paraffin Hand Treatment', 'Moisturizing paraffin treatment for soft, smooth hands', 25.00, 20, 'Treatment', true),
    ('Hot Stone Enhancement', 'Add heated stones to any massage for deeper muscle relaxation', 45.00, 0, 'Enhancement', true),
    ('Cupping Therapy Add-on', 'Traditional cupping therapy to improve circulation', 40.00, 20, 'Therapy', true),
    ('Reflexology Enhancement', 'Foot reflexology to stimulate pressure points', 35.00, 15, 'Therapy', true),
    ('Himalayan Salt Scrub', 'Exfoliating salt scrub with mineral-rich Himalayan salt', 30.00, 10, 'Treatment', true),
    ('Collagen Face Mask', 'Anti-aging collagen mask for improved skin elasticity', 25.00, 0, 'Skincare', true),
    ('Lymphatic Drainage', 'Gentle massage technique to stimulate lymphatic system', 55.00, 30, 'Therapy', true),
    ('Deep Tissue Upgrade', 'Upgrade to deep tissue techniques for chronic muscle tension', 25.00, 0, 'Upgrade', true),
    ('Cooling Gel Treatment', 'Soothing cooling gel for inflammation and muscle recovery', 18.00, 5, 'Treatment', true),
    ('Meditation Session', 'Guided meditation to enhance relaxation and mindfulness', 15.00, 10, 'Wellness', true)
    ON CONFLICT (name) DO NOTHING;
    
    -- Get some addon and treatment IDs for sample assignments
    DECLARE
        addon_ids uuid[];
        treatment_ids uuid[];
    BEGIN
        -- Get addon IDs
        SELECT ARRAY(SELECT id FROM treatment_addons LIMIT 5) INTO addon_ids;
        
        -- Get treatment IDs if treatments table exists
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treatments') THEN
            SELECT ARRAY(SELECT id FROM treatments WHERE is_active = true LIMIT 4) INTO treatment_ids;
            
            -- Insert sample assignments if we have both addons and treatments
            IF array_length(addon_ids, 1) > 0 AND array_length(treatment_ids, 1) > 0 THEN
                -- Essential Oil Enhancement -> Multiple treatments
                INSERT INTO treatment_addon_assignments (addon_id, treatment_id, is_available) VALUES
                (addon_ids[1], treatment_ids[1], true),
                (addon_ids[1], treatment_ids[2], true);
                
                -- Extended Session -> Massage treatments
                INSERT INTO treatment_addon_assignments (addon_id, treatment_id, custom_price, is_available) VALUES
                (addon_ids[2], treatment_ids[1], 40.00, true),
                (addon_ids[2], treatment_ids[3], 45.00, true);
                
                -- Hot Towel Service -> All treatments
                INSERT INTO treatment_addon_assignments (addon_id, treatment_id, is_available) VALUES
                (addon_ids[3], treatment_ids[1], true),
                (addon_ids[3], treatment_ids[2], true),
                (addon_ids[3], treatment_ids[3], true),
                (addon_ids[3], treatment_ids[4], true);
                
                -- Scalp Massage -> Facial and massage treatments
                INSERT INTO treatment_addon_assignments (addon_id, treatment_id, is_available) VALUES
                (addon_ids[4], treatment_ids[2], true),
                (addon_ids[4], treatment_ids[4], true);
                
                -- Aromatherapy -> Selected treatments
                INSERT INTO treatment_addon_assignments (addon_id, treatment_id, custom_price, is_available) VALUES
                (addon_ids[5], treatment_ids[1], 20.00, true),
                (addon_ids[5], treatment_ids[3], 22.00, true);
                
                RAISE NOTICE 'Inserted sample treatment addon assignments';
            ELSE
                RAISE NOTICE 'No treatments found, skipping sample assignments';
            END IF;
        ELSE
            RAISE NOTICE 'Treatments table does not exist, skipping sample assignments';
        END IF;
    END;
    
    -- Grant permissions
    GRANT ALL ON treatment_addons TO authenticated;
    GRANT ALL ON treatment_addon_assignments TO authenticated;
    
    RAISE NOTICE 'Treatment addon assignments table setup completed successfully';
    RAISE NOTICE 'Created % treatment addons', (SELECT COUNT(*) FROM treatment_addons);
    RAISE NOTICE 'Created % treatment addon assignments', (SELECT COUNT(*) FROM treatment_addon_assignments);
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error setting up treatment addon assignments: %', SQLERRM;
        RAISE;
END $$;
