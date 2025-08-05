-- Check if tables exist and their structure
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name IN ('products', 'product_inventory', 'treatments', 'packages')
ORDER BY table_name, ordinal_position;

-- Check foreign key constraints
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_name IN ('product_inventory', 'package_treatments', 'package_products');

-- Check if product_inventory has proper foreign keys
SELECT * FROM product_inventory LIMIT 3;
SELECT * FROM products LIMIT 3;

-- Test the join that's failing
SELECT 
    pi.*,
    p.name as product_name,
    p.brand,
    p.base_retail_price
FROM product_inventory pi
LEFT JOIN products p ON pi.product_id = p.id
LIMIT 5;
