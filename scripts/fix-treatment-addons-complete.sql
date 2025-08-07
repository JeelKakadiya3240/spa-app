-- Complete fix for treatment_addons table
-- This will drop and recreate the table with the correct structure

-- Step 1: Drop the existing table completely to avoid constraint issues
DROP TABLE IF EXISTS treatment_addons CASCADE;

-- Step 2: Drop any related tables that might reference treatment_addons
DROP TABLE IF EXISTS treatment_addon_assignments CASCADE;

-- Step 3: Create the simplified treatment_addons table from scratch
CREATE TABLE public.treatment_addons (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  price numeric(10, 2) NOT NULL DEFAULT 0.00,
  duration integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT treatment_addons_pkey PRIMARY KEY (id),
  CONSTRAINT treatment_addons_name_unique UNIQUE (name),
  CONSTRAINT treatment_addons_price_positive CHECK (price >= 0),
  CONSTRAINT treatment_addons_duration_positive CHECK (duration >= 0)
);

-- Step 4: Create the assignment table for linking addons to treatments
CREATE TABLE public.treatment_addon_assignments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  addon_id uuid NOT NULL,
  treatment_id uuid NOT NULL,
  custom_price numeric(10, 2) DEFAULT NULL,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT treatment_addon_assignments_pkey PRIMARY KEY (id),
  CONSTRAINT treatment_addon_assignments_unique UNIQUE (addon_id, treatment_id),
  CONSTRAINT fk_addon_assignments_addon FOREIGN KEY (addon_id) REFERENCES treatment_addons(id) ON DELETE CASCADE,
  CONSTRAINT fk_addon_assignments_treatment FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE,
  CONSTRAINT treatment_addon_assignments_custom_price_positive CHECK (custom_price IS NULL OR custom_price >= 0)
);

-- Step 5: Create indexes for better performance
CREATE INDEX idx_treatment_addons_active ON treatment_addons (is_active);
CREATE INDEX idx_treatment_addons_name ON treatment_addons (name);
CREATE INDEX idx_treatment_addons_price ON treatment_addons (price);
CREATE INDEX idx_treatment_addon_assignments_addon ON treatment_addon_assignments (addon_id);
CREATE INDEX idx_treatment_addon_assignments_treatment ON treatment_addon_assignments (treatment_id);
CREATE INDEX idx_treatment_addon_assignments_available ON treatment_addon_assignments (is_available);

-- Step 6: Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Step 7: Create triggers for updated_at
CREATE TRIGGER update_treatment_addons_updated_at
    BEFORE UPDATE ON treatment_addons
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_treatment_addon_assignments_updated_at
    BEFORE UPDATE ON treatment_addon_assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Step 8: Insert sample treatment addons
INSERT INTO treatment_addons (name, description, price, duration, is_active) VALUES
('Aromatherapy Enhancement', 'Add premium essential oils to enhance relaxation and therapeutic benefits', 25.00, 0, true),
('Hot Towel Service', 'Warm towel treatment for ultimate relaxation and muscle relief', 15.00, 5, true),
('Scalp Massage Add-on', 'Relaxing scalp massage to reduce tension and promote circulation', 30.00, 15, true),
('Paraffin Hand Treatment', 'Moisturizing paraffin treatment for soft, smooth hands', 20.00, 10, true),
('Eye Treatment Enhancement', 'Specialized eye area treatment with cooling gel masks', 35.00, 10, true),
('Foot Reflexology Add-on', 'Therapeutic foot massage focusing on pressure points', 40.00, 20, true),
('Hot Stone Enhancement', 'Add heated stones to any massage for deeper muscle relaxation', 45.00, 0, true),
('CBD Oil Enhancement', 'Premium CBD-infused oils for enhanced relaxation and pain relief', 50.00, 0, true),
('Exfoliation Upgrade', 'Full body exfoliation treatment to remove dead skin cells', 25.00, 15, true),
('Hydrating Mask Add-on', 'Intensive hydrating facial mask for dry or mature skin', 30.00, 10, true),
('Extended Session (15 min)', 'Add 15 minutes to your treatment', 20.00, 15, true),
('Extended Session (30 min)', 'Add 30 minutes to your treatment', 35.00, 30, true),
('Cupping Therapy Add-on', 'Traditional cupping therapy for muscle tension relief', 40.00, 10, true),
('Reflexology Enhancement', 'Add reflexology techniques to any treatment', 25.00, 0, true),
('Organic Product Upgrade', 'Upgrade to premium organic products for your treatment', 15.00, 0, true)
ON CONFLICT (name) DO NOTHING;

-- Step 9: Create views for easier querying
CREATE OR REPLACE VIEW active_treatment_addons AS
SELECT 
    id,
    name,
    description,
    price,
    duration,
    created_at,
    updated_at
FROM treatment_addons 
WHERE is_active = true
ORDER BY name;

-- Step 10: Set up RLS policies
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_addon_assignments ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to manage addons
CREATE POLICY "Allow authenticated users to manage treatment addons" ON treatment_addons
    FOR ALL USING (auth.role() = 'authenticated');

-- Policy for public read access to active addons
CREATE POLICY "Allow public read access to active treatment addons" ON treatment_addons
    FOR SELECT USING (is_active = true);

-- Policy for authenticated users to manage assignments
CREATE POLICY "Allow authenticated users to manage addon assignments" ON treatment_addon_assignments
    FOR ALL USING (auth.role() = 'authenticated');

-- Step 11: Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON treatment_addons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON treatment_addon_assignments TO authenticated;
GRANT SELECT ON active_treatment_addons TO authenticated;

-- Step 12: Verify the table structure
SELECT 
    table_name,
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name IN ('treatment_addons', 'treatment_addon_assignments')
ORDER BY table_name, ordinal_position;

-- Step 13: Show sample data
SELECT 
    'treatment_addons' as table_name,
    COUNT(*) as record_count
FROM treatment_addons
UNION ALL
SELECT 
    'treatment_addon_assignments' as table_name,
    COUNT(*) as record_count
FROM treatment_addon_assignments;

-- Step 14: Display the created addons
SELECT 
    id,
    name,
    description,
    price,
    duration,
    is_active,
    created_at
FROM treatment_addons 
ORDER BY name;
