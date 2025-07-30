-- Simple script to add test inventory data without foreign key conflicts

-- First, let's check what locations we have
DO $$
DECLARE
    location_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations WHERE is_active = true;
    RAISE NOTICE 'Found % active locations', location_count;
    
    IF location_count = 0 THEN
        RAISE EXCEPTION 'No active locations found. Please create locations first.';
    END IF;
END $$;

-- Clean up existing test data safely in correct order
DELETE FROM stock_adjustments WHERE product_id IN (SELECT id FROM products WHERE sku LIKE 'TEST-%');
DELETE FROM product_transactions WHERE product_id IN (SELECT id FROM products WHERE sku LIKE 'TEST-%');
DELETE FROM product_inventory WHERE product_id IN (SELECT id FROM products WHERE sku LIKE 'TEST-%');
DELETE FROM products WHERE sku LIKE 'TEST-%';

-- Create test categories if they don't exist
INSERT INTO product_categories (id, name, description, color, is_active, created_at, updated_at) 
VALUES 
  (gen_random_uuid(), 'Test Skincare', 'Test skincare products', '#3B82F6', true, now(), now()),
  (gen_random_uuid(), 'Test Wellness', 'Test wellness products', '#10B981', true, now(), now())
ON CONFLICT (name) DO NOTHING;

-- Get a test category ID and create products with inventory
DO $$
DECLARE
    test_category_id UUID;
    location_ids UUID[];
    product_id UUID;
    loc_id UUID;
BEGIN
    -- Get test category
    SELECT id INTO test_category_id FROM product_categories WHERE name = 'Test Skincare' LIMIT 1;
    
    -- Get location IDs
    SELECT ARRAY(SELECT id FROM locations WHERE is_active = true LIMIT 3) INTO location_ids;
    
    -- Insert test products one by one
    INSERT INTO products (id, name, description, sku, category_id, base_retail_price, brand, size_volume, unit, is_taxable, is_active, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Test Hydrating Serum', 'Premium hydrating facial serum', 'TEST-HYD-001', test_category_id, 89.99, 'SkinCare Pro', '30ml', 'bottle', true, true, now(), now())
    RETURNING id INTO product_id;
    
    -- Add inventory for this product at each location
    FOREACH loc_id IN ARRAY location_ids
    LOOP
        INSERT INTO product_inventory (id, product_id, location_id, current_stock, reorder_level, unit_cost, location_price, created_at, updated_at)
        VALUES (gen_random_uuid(), product_id, loc_id, 25, 5, 45.00, 89.99, now(), now());
    END LOOP;
    
    -- Insert another product
    INSERT INTO products (id, name, description, sku, category_id, base_retail_price, brand, size_volume, unit, is_taxable, is_active, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Test Vitamin C Cream', 'Brightening vitamin C face cream', 'TEST-VIT-002', test_category_id, 65.50, 'GlowLab', '50ml', 'jar', true, true, now(), now())
    RETURNING id INTO product_id;
    
    -- Add inventory for this product at each location
    FOREACH loc_id IN ARRAY location_ids
    LOOP
        INSERT INTO product_inventory (id, product_id, location_id, current_stock, reorder_level, unit_cost, location_price, created_at, updated_at)
        VALUES (gen_random_uuid(), product_id, loc_id, 15, 3, 35.00, 65.50, now(), now());
    END LOOP;
    
    -- Insert third product
    INSERT INTO products (id, name, description, sku, category_id, base_retail_price, brand, size_volume, unit, is_taxable, is_active, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Test Cleansing Oil', 'Gentle makeup removing oil', 'TEST-CLN-003', test_category_id, 42.00, 'PureBeauty', '100ml', 'bottle', true, true, now(), now())
    RETURNING id INTO product_id;
    
    -- Add inventory for this product at each location
    FOREACH loc_id IN ARRAY location_ids
    LOOP
        INSERT INTO product_inventory (id, product_id, location_id, current_stock, reorder_level, unit_cost, location_price, created_at, updated_at)
        VALUES (gen_random_uuid(), product_id, loc_id, 30, 8, 25.00, 42.00, now(), now());
    END LOOP;
    
    RAISE NOTICE 'Test inventory data created successfully';
END $$;

-- Verify the data
SELECT 
  p.name as product_name,
  p.sku,
  l.name as location_name,
  pi.current_stock,
  pi.reorder_level
FROM product_inventory pi
JOIN products p ON pi.product_id = p.id
JOIN locations l ON pi.location_id = l.id
WHERE p.sku LIKE 'TEST-%'
ORDER BY l.name, p.name;
