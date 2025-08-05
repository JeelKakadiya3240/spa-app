-- Fix duplicate foreign key constraints that are causing join issues

-- First, let's check what constraints currently exist
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'product_inventory'::regclass
    AND contype = 'f'
ORDER BY conname;

-- Drop any existing foreign key constraints to start clean
DO $$
DECLARE
    constraint_record RECORD;
BEGIN
    -- Drop all foreign key constraints on product_inventory table
    FOR constraint_record IN 
        SELECT conname 
        FROM pg_constraint 
        WHERE conrelid = 'product_inventory'::regclass 
        AND contype = 'f'
    LOOP
        EXECUTE 'ALTER TABLE product_inventory DROP CONSTRAINT IF EXISTS ' || constraint_record.conname;
        RAISE NOTICE 'Dropped constraint: %', constraint_record.conname;
    END LOOP;
END $$;

-- Now add clean, single foreign key constraints
ALTER TABLE product_inventory 
ADD CONSTRAINT product_inventory_product_id_fkey 
FOREIGN KEY (product_id) REFERENCES products(id) 
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE product_inventory 
ADD CONSTRAINT product_inventory_location_id_fkey 
FOREIGN KEY (location_id) REFERENCES locations(id) 
ON DELETE CASCADE ON UPDATE CASCADE;

-- Verify the constraints are now clean
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'product_inventory'::regclass
    AND contype = 'f'
ORDER BY conname;

-- Test the relationships work correctly
SELECT 
    pi.id,
    pi.product_id,
    pi.location_id,
    pi.current_stock,
    p.name as product_name,
    p.brand,
    l.name as location_name
FROM product_inventory pi
JOIN products p ON pi.product_id = p.id
JOIN locations l ON pi.location_id = l.id
LIMIT 5;

-- Test that Supabase joins work correctly
SELECT 
    pi.*,
    p.name as product_name,
    p.brand,
    l.name as location_name
FROM product_inventory pi
LEFT JOIN products p ON pi.product_id = p.id
LEFT JOIN locations l ON pi.location_id = l.id
LIMIT 3;
