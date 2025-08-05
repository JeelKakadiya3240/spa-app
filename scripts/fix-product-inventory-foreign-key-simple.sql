-- Simple script to add foreign key constraints to product_inventory table

-- Check if foreign key constraints already exist and add them if they don't

-- Add foreign key constraint for product_id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_product_inventory_product_id' 
        AND table_name = 'product_inventory'
    ) THEN
        ALTER TABLE product_inventory 
        ADD CONSTRAINT fk_product_inventory_product_id 
        FOREIGN KEY (product_id) REFERENCES products(id) 
        ON DELETE CASCADE ON UPDATE CASCADE;
        
        RAISE NOTICE 'Added foreign key constraint: fk_product_inventory_product_id';
    ELSE
        RAISE NOTICE 'Foreign key constraint fk_product_inventory_product_id already exists';
    END IF;
END $$;

-- Add foreign key constraint for location_id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_product_inventory_location_id' 
        AND table_name = 'product_inventory'
    ) THEN
        ALTER TABLE product_inventory 
        ADD CONSTRAINT fk_product_inventory_location_id 
        FOREIGN KEY (location_id) REFERENCES locations(id) 
        ON DELETE CASCADE ON UPDATE CASCADE;
        
        RAISE NOTICE 'Added foreign key constraint: fk_product_inventory_location_id';
    ELSE
        RAISE NOTICE 'Foreign key constraint fk_product_inventory_location_id already exists';
    END IF;
END $$;

-- Verify the constraints exist
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'product_inventory'::regclass
    AND contype = 'f'
ORDER BY conname;

-- Test the relationship with a sample join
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
