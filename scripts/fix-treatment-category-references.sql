-- Fix treatment category references and ensure proper data structure

-- First, let's check the current structure of treatment_categories table
-- and make sure it has all required columns
ALTER TABLE treatment_categories 
ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT '#3B82F6',
ADD COLUMN IF NOT EXISTS icon VARCHAR(50),
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Update existing categories to have proper colors if they don't have them
UPDATE treatment_categories 
SET color = '#3B82F6' 
WHERE color IS NULL OR color = '';

-- Update display_order for existing categories if not set
UPDATE treatment_categories 
SET display_order = 1 
WHERE id = '9b447073-870a-488a-bd07-6dccf429592c' AND (display_order IS NULL OR display_order = 0);

-- Ensure the Body category has a proper color
UPDATE treatment_categories 
SET color = '#10B981', display_order = 2
WHERE id = '9b447073-870a-488a-bd07-6dccf429592c';

-- Add some default categories if they don't exist
INSERT INTO treatment_categories (id, name, description, color, is_active, display_order, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Facial', 'Facial treatments and skincare services', '#3B82F6', true, 1, NOW(), NOW()),
  (gen_random_uuid(), 'Massage', 'Massage therapy and relaxation services', '#8B5CF6', true, 3, NOW(), NOW()),
  (gen_random_uuid(), 'Wellness', 'General wellness and health services', '#22C55E', true, 4, NOW(), NOW()),
  (gen_random_uuid(), 'Beauty', 'Beauty and cosmetic treatments', '#EC4899', true, 5, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Ensure treatments table references are correct
-- Check if any treatments are referencing non-existent categories
UPDATE treatments 
SET treatment_categories = '9b447073-870a-488a-bd07-6dccf429592c'
WHERE treatment_categories IS NULL 
   OR treatment_categories NOT IN (SELECT id FROM treatment_categories WHERE is_active = true);

-- Same for treatment_addons
UPDATE treatment_addons 
SET treatment_categories = '9b447073-870a-488a-bd07-6dccf429592c'
WHERE treatment_categories IS NULL 
   OR treatment_categories NOT IN (SELECT id FROM treatment_categories WHERE is_active = true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatment_categories_active ON treatment_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_treatment_categories_order ON treatment_categories(display_order);
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(treatment_categories);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_category ON treatment_addons(treatment_categories);

-- Verify the data
SELECT 
  tc.id,
  tc.name,
  tc.description,
  tc.color,
  tc.is_active,
  tc.display_order,
  COUNT(t.id) as treatment_count,
  COUNT(ta.id) as addon_count
FROM treatment_categories tc
LEFT JOIN treatments t ON t.treatment_categories = tc.id AND t.is_active = true
LEFT JOIN treatment_addons ta ON ta.treatment_categories = tc.id AND ta.is_active = true
WHERE tc.is_active = true
GROUP BY tc.id, tc.name, tc.description, tc.color, tc.is_active, tc.display_order
ORDER BY tc.display_order, tc.name;
