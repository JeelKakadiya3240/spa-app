-- Clean up any duplicate foreign key constraints on product_inventory table
-- This script ensures clean, single foreign key relationships

-- First, check current constraints
DO $$
BEGIN
    -- Drop existing foreign key constraints if they exist
    BEGIN
        ALTER TABLE product_inventory DROP CONSTRAINT IF EXISTS product_inventory_product_id_fkey;
    EXCEPTION
        WHEN undefined_object THEN NULL;
    END;
    
    BEGIN
        ALTER TABLE product_inventory DROP CONSTRAINT IF EXISTS product_inventory_location_id_fkey;
    EXCEPTION
        WHEN undefined_object THEN NULL;
    END;
    
    BEGIN
        ALTER TABLE product_inventory DROP CONSTRAINT IF EXISTS fk_product_inventory_product;
    EXCEPTION
        WHEN undefined_object THEN NULL;
    END;
    
    BEGIN
        ALTER TABLE product_inventory DROP CONSTRAINT IF EXISTS fk_product_inventory_location;
    EXCEPTION
        WHEN undefined_object THEN NULL;
    END;
END $$;

-- Add clean foreign key constraints
ALTER TABLE product_inventory 
ADD CONSTRAINT fk_product_inventory_product 
FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;

ALTER TABLE product_inventory 
ADD CONSTRAINT fk_product_inventory_location 
FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;

-- Test the relationships work
SELECT 
    pi.id,
    pi.product_id,
    pi.location_id,
    pi.current_stock,
    p.name as product_name,
    p.brand,
    p.base_retail_price,
    l.name as location_name
FROM product_inventory pi
JOIN products p ON pi.product_id = p.id
JOIN locations l ON pi.location_id = l.id
LIMIT 5;
