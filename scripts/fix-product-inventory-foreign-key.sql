-- Fix the foreign key relationship between product_inventory and products
-- This script ensures the relationship is properly established in Supabase

-- First, let's check if the foreign key constraint exists
DO $$
BEGIN
    -- Check if the foreign key constraint already exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
            ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.referential_constraints rc
            ON tc.constraint_name = rc.constraint_name
        JOIN information_schema.key_column_usage kcu2
            ON rc.unique_constraint_name = kcu2.constraint_name
        WHERE tc.table_name = 'product_inventory' 
            AND tc.constraint_type = 'FOREIGN KEY'
            AND kcu.column_name = 'product_id'
            AND kcu2.table_name = 'products'
    ) THEN
        -- Add the foreign key constraint
        ALTER TABLE product_inventory 
        ADD CONSTRAINT fk_product_inventory_product_id 
        FOREIGN KEY (product_id) REFERENCES products(id) 
        ON DELETE CASCADE ON UPDATE CASCADE;
        
        RAISE NOTICE 'Foreign key constraint added: product_inventory.product_id -> products.id';
    ELSE
        RAISE NOTICE 'Foreign key constraint already exists: product_inventory.product_id -> products.id';
    END IF;
END $$;

-- Also ensure the location_id foreign key exists
DO $$
BEGIN
    -- Check if the location foreign key constraint exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
            ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.referential_constraints rc
            ON tc.constraint_name = rc.constraint_name
        JOIN information_schema.key_column_usage kcu2
            ON rc.unique_constraint_name = kcu2.constraint_name
        WHERE tc.table_name = 'product_inventory' 
            AND tc.constraint_type = 'FOREIGN KEY'
            AND kcu.column_name = 'location_id'
            AND kcu2.table_name = 'locations'
    ) THEN
        -- Add the foreign key constraint
        ALTER TABLE product_inventory 
        ADD CONSTRAINT fk_product_inventory_location_id 
        FOREIGN KEY (location_id) REFERENCES locations(id) 
        ON DELETE CASCADE ON UPDATE CASCADE;
        
        RAISE NOTICE 'Foreign key constraint added: product_inventory.location_id -> locations.id';
    ELSE
        RAISE NOTICE 'Foreign key constraint already exists: product_inventory.location_id -> locations.id';
    END IF;
END $$;

-- Verify the constraints were created
SELECT 
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    kcu2.table_name as referenced_table_name,
    kcu2.column_name as referenced_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.referential_constraints rc
    ON tc.constraint_name = rc.constraint_name
JOIN information_schema.key_column_usage kcu2
    ON rc.unique_constraint_name = kcu2.constraint_name
WHERE tc.table_name = 'product_inventory' 
    AND tc.constraint_type = 'FOREIGN KEY'
ORDER BY tc.constraint_name;

-- Test the relationship by running a sample join
SELECT 
    pi.id,
    pi.product_id,
    pi.current_stock,
    p.name as product_name,
    p.brand,
    p.base_retail_price,
    l.name as location_name
FROM product_inventory pi
JOIN products p ON pi.product_id = p.id
JOIN locations l ON pi.location_id = l.id
LIMIT 3;
