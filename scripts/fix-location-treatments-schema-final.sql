-- Fix location treatments schema and ensure proper relationships
-- This script handles existing data and adds missing columns safely

DO $$
BEGIN
    -- Add missing columns to location_treatments if they don't exist
    BEGIN
        ALTER TABLE location_treatments ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added is_active column to location_treatments';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'Column is_active already exists in location_treatments';
    END;

    BEGIN
        ALTER TABLE location_treatments ADD COLUMN IF NOT EXISTS price NUMERIC;
        RAISE NOTICE 'Added price column to location_treatments';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'Column price already exists in location_treatments';
    END;

    BEGIN
        ALTER TABLE location_treatments ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;
        RAISE NOTICE 'Added duration_minutes column to location_treatments';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'Column duration_minutes already exists in location_treatments';
    END;

    -- Update existing records to have proper defaults
    UPDATE location_treatments 
    SET is_active = true 
    WHERE is_active IS NULL;

    -- Ensure treatment_categories table exists with proper structure
    CREATE TABLE IF NOT EXISTS treatment_categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        color VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
        icon VARCHAR(50),
        is_active BOOLEAN DEFAULT true,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Insert default categories if they don't exist
    INSERT INTO treatment_categories (name, color, icon, display_order)
    SELECT * FROM (VALUES
        ('Facial Treatments', '#10B981', 'Sparkles', 1),
        ('Body Treatments', '#8B5CF6', 'User', 2),
        ('Skin Care', '#F59E0B', 'Heart', 3),
        ('Anti-Aging', '#EF4444', 'Clock', 4),
        ('Wellness', '#06B6D4', 'Leaf', 5)
    ) AS new_categories(name, color, icon, display_order)
    WHERE NOT EXISTS (
        SELECT 1 FROM treatment_categories tc 
        WHERE tc.name = new_categories.name
    );

    -- Ensure treatments table has proper foreign key to categories
    BEGIN
        ALTER TABLE treatments 
        ADD CONSTRAINT treatments_treatment_categories_fkey 
        FOREIGN KEY (treatment_categories) 
        REFERENCES treatment_categories(id);
        RAISE NOTICE 'Added foreign key constraint for treatments.treatment_categories';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Foreign key constraint already exists for treatments.treatment_categories';
    END;

    -- Create sample treatments if none exist
    INSERT INTO treatments (name, description, base_price, duration, treatment_categories, is_active)
    SELECT 
        t.name, 
        t.description, 
        t.base_price, 
        t.duration, 
        tc.id, 
        true
    FROM (VALUES
        ('Classic European Facial', 'Deep cleansing facial with extractions and mask', 85.00, 60),
        ('HydraFacial MD', 'Advanced hydrating and resurfacing treatment', 150.00, 45),
        ('Chemical Peel', 'Exfoliating treatment for skin renewal', 120.00, 30),
        ('Microdermabrasion', 'Gentle exfoliation for smoother skin', 95.00, 45),
        ('LED Light Therapy', 'Anti-aging light treatment', 75.00, 30),
        ('Full Body Massage', 'Relaxing therapeutic massage', 110.00, 60),
        ('Hot Stone Therapy', 'Warming massage with heated stones', 130.00, 75),
        ('Body Wrap Treatment', 'Detoxifying and hydrating body wrap', 140.00, 90)
    ) AS t(name, description, base_price, duration)
    CROSS JOIN treatment_categories tc
    WHERE tc.name = CASE 
        WHEN t.name LIKE '%Facial%' OR t.name LIKE '%Peel%' OR t.name LIKE '%Microderm%' OR t.name LIKE '%LED%' THEN 'Facial Treatments'
        WHEN t.name LIKE '%Body%' OR t.name LIKE '%Massage%' OR t.name LIKE '%Stone%' OR t.name LIKE '%Wrap%' THEN 'Body Treatments'
        ELSE 'Skin Care'
    END
    AND NOT EXISTS (
        SELECT 1 FROM treatments existing 
        WHERE existing.name = t.name
    );

    -- Ensure proper indexes exist
    CREATE INDEX IF NOT EXISTS idx_location_treatments_location_id ON location_treatments(location_id);
    CREATE INDEX IF NOT EXISTS idx_location_treatments_treatment_id ON location_treatments(treatment_id);
    CREATE INDEX IF NOT EXISTS idx_location_treatments_active ON location_treatments(is_active);
    CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(treatment_categories);
    CREATE INDEX IF NOT EXISTS idx_treatments_active ON treatments(is_active);

    RAISE NOTICE 'Location treatments schema fix completed successfully';
END $$;
