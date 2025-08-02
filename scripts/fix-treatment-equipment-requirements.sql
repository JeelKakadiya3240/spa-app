-- Fix the treatment equipment requirements table structure
-- Add missing columns if they don't exist

-- Check if quantity_required column exists, if not add it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'treatment_equipment_requirements' 
        AND column_name = 'quantity_required'
    ) THEN
        ALTER TABLE treatment_equipment_requirements 
        ADD COLUMN quantity_required INTEGER DEFAULT 1;
    END IF;
END $$;

-- Update existing records to have default quantity
UPDATE treatment_equipment_requirements 
SET quantity_required = 1 
WHERE quantity_required IS NULL;

-- Verify the table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'treatment_equipment_requirements'
ORDER BY ordinal_position;
