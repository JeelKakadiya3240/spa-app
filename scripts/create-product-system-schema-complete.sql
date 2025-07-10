-- Create product system schema with proper UUID handling
-- Drop existing tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS product_transactions CASCADE;
DROP TABLE IF EXISTS product_inventory CASCADE;
DROP TABLE IF EXISTS product_location_pricing CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS product_categories CASCADE;

-- Create product categories table
CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6', -- Default blue color
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create products table
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    sku VARCHAR(100) UNIQUE,
    category_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
    brand VARCHAR(100),
    base_retail_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    size_volume VARCHAR(50),
    unit VARCHAR(20) DEFAULT 'each',
    is_taxable BOOLEAN DEFAULT true,
    requires_prescription BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create product inventory table (tracks stock per location)
CREATE TABLE product_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    current_stock INTEGER DEFAULT 0 CHECK (current_stock >= 0),
    reorder_level INTEGER DEFAULT 5,
    unit_cost DECIMAL(10,2) DEFAULT 0.00,
    location_price DECIMAL(10,2), -- NULL means use base_retail_price
    last_restocked TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(product_id, location_id)
);

-- Create product location pricing table (for location-specific pricing)
CREATE TABLE product_location_pricing (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    price DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(product_id, location_id)
);

-- Create product transactions table (audit trail)
CREATE TABLE product_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('add', 'subtract', 'set', 'sale', 'return', 'adjustment', 'manual', 'restock', 'damage')),
    quantity_change INTEGER NOT NULL,
    quantity_after INTEGER NOT NULL CHECK (quantity_after >= 0),
    reason VARCHAR(100),
    notes TEXT,
    user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_product_inventory_product ON product_inventory(product_id);
CREATE INDEX idx_product_inventory_location ON product_inventory(location_id);
CREATE INDEX idx_product_inventory_stock ON product_inventory(current_stock);
CREATE INDEX idx_product_transactions_product ON product_transactions(product_id);
CREATE INDEX idx_product_transactions_location ON product_transactions(location_id);
CREATE INDEX idx_product_transactions_date ON product_transactions(created_at);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_product_categories_updated_at BEFORE UPDATE ON product_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_product_inventory_updated_at BEFORE UPDATE ON product_inventory FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_product_location_pricing_updated_at BEFORE UPDATE ON product_location_pricing FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample product categories
INSERT INTO product_categories (name, description, color) VALUES
('Skincare', 'Facial and body skincare products', '#10B981'),
('Makeup', 'Cosmetic and beauty products', '#F59E0B'),
('Tools & Equipment', 'Professional spa tools and equipment', '#6366F1'),
('Supplements', 'Health and wellness supplements', '#8B5CF6'),
('Hair Care', 'Hair treatment and styling products', '#EF4444'),
('Body Care', 'Body treatments and lotions', '#06B6D4');

-- Get location IDs for sample data (using actual UUIDs from locations table)
DO $$
DECLARE
    loc1_id UUID;
    loc2_id UUID;
    loc3_id UUID;
    cat_skincare_id UUID;
    cat_makeup_id UUID;
    cat_tools_id UUID;
    prod1_id UUID;
    prod2_id UUID;
    prod3_id UUID;
    prod4_id UUID;
    prod5_id UUID;
BEGIN
    -- Get first 3 location IDs
    SELECT id INTO loc1_id FROM locations WHERE is_active = true ORDER BY created_at LIMIT 1;
    SELECT id INTO loc2_id FROM locations WHERE is_active = true ORDER BY created_at LIMIT 1 OFFSET 1;
    SELECT id INTO loc3_id FROM locations WHERE is_active = true ORDER BY created_at LIMIT 1 OFFSET 2;
    
    -- If we don't have 3 locations, create them
    IF loc1_id IS NULL THEN
        INSERT INTO locations (name, slug, city, state, is_active) VALUES 
        ('Downtown Spa', 'downtown-spa', 'Downtown', 'CA', true) RETURNING id INTO loc1_id;
    END IF;
    
    IF loc2_id IS NULL THEN
        INSERT INTO locations (name, slug, city, state, is_active) VALUES 
        ('Uptown Spa', 'uptown-spa', 'Uptown', 'CA', true) RETURNING id INTO loc2_id;
    END IF;
    
    IF loc3_id IS NULL THEN
        INSERT INTO locations (name, slug, city, state, is_active) VALUES 
        ('Mall Spa', 'mall-spa', 'Mall', 'CA', true) RETURNING id INTO loc3_id;
    END IF;

    -- Get category IDs
    SELECT id INTO cat_skincare_id FROM product_categories WHERE name = 'Skincare';
    SELECT id INTO cat_makeup_id FROM product_categories WHERE name = 'Makeup';
    SELECT id INTO cat_tools_id FROM product_categories WHERE name = 'Tools & Equipment';

    -- Insert sample products
    INSERT INTO products (name, description, sku, category_id, brand, base_retail_price, size_volume, unit, is_taxable, requires_prescription) VALUES
    ('Vitamin C Serum', 'Brightening vitamin C serum for all skin types', 'VCS-001', cat_skincare_id, 'SkinLab', 45.00, '30', 'ml', true, false),
    ('Hydrating Face Mask', 'Deep hydrating mask with hyaluronic acid', 'HFM-002', cat_skincare_id, 'AquaGlow', 25.00, '50', 'ml', true, false),
    ('Professional Foundation', 'Full coverage liquid foundation', 'PF-003', cat_makeup_id, 'GlamPro', 35.00, '30', 'ml', true, false),
    ('Microdermabrasion Tool', 'Professional microdermabrasion device', 'MDT-004', cat_tools_id, 'SpaTools', 150.00, '1', 'each', true, false),
    ('Anti-Aging Cream', 'Advanced anti-aging night cream', 'AAC-005', cat_skincare_id, 'AgeLess', 65.00, '50', 'ml', true, false)
    RETURNING id INTO prod1_id;

    -- Get the product IDs that were just inserted
    SELECT id INTO prod1_id FROM products WHERE sku = 'VCS-001';
    SELECT id INTO prod2_id FROM products WHERE sku = 'HFM-002';
    SELECT id INTO prod3_id FROM products WHERE sku = 'PF-003';
    SELECT id INTO prod4_id FROM products WHERE sku = 'MDT-004';
    SELECT id INTO prod5_id FROM products WHERE sku = 'AAC-005';

    -- Insert sample inventory for each location
    INSERT INTO product_inventory (product_id, location_id, current_stock, reorder_level, unit_cost, location_price) VALUES
    -- Location 1 inventory
    (prod1_id, loc1_id, 25, 10, 22.50, 45.00),
    (prod2_id, loc1_id, 15, 5, 12.50, 25.00),
    (prod3_id, loc1_id, 8, 3, 17.50, 35.00),
    (prod4_id, loc1_id, 2, 1, 75.00, 150.00),
    (prod5_id, loc1_id, 12, 5, 32.50, 65.00),
    
    -- Location 2 inventory
    (prod1_id, loc2_id, 18, 10, 22.50, 47.00),
    (prod2_id, loc2_id, 22, 5, 12.50, 26.00),
    (prod3_id, loc2_id, 5, 3, 17.50, 36.00),
    (prod4_id, loc2_id, 1, 1, 75.00, 155.00),
    (prod5_id, loc2_id, 8, 5, 32.50, 67.00),
    
    -- Location 3 inventory
    (prod1_id, loc3_id, 30, 10, 22.50, 44.00),
    (prod2_id, loc3_id, 10, 5, 12.50, 24.00),
    (prod3_id, loc3_id, 12, 3, 17.50, 34.00),
    (prod4_id, loc3_id, 3, 1, 75.00, 148.00),
    (prod5_id, loc3_id, 20, 5, 32.50, 63.00);

    -- Insert some sample transactions
    INSERT INTO product_transactions (product_id, location_id, transaction_type, quantity_change, quantity_after, reason, notes) VALUES
    (prod1_id, loc1_id, 'restock', 25, 25, 'Initial stock', 'Opening inventory'),
    (prod2_id, loc1_id, 'restock', 15, 15, 'Initial stock', 'Opening inventory'),
    (prod1_id, loc1_id, 'sale', -2, 23, 'Customer purchase', 'Sold to walk-in customer'),
    (prod2_id, loc2_id, 'restock', 22, 22, 'Weekly restock', 'Regular inventory replenishment');

END $$;

-- Create RLS policies if RLS is enabled
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_location_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_transactions ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users
CREATE POLICY "Users can view product categories" ON product_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view products" ON products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view inventory" ON product_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view pricing" ON product_location_pricing FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view transactions" ON product_transactions FOR SELECT TO authenticated USING (true);

-- Admin policies for modifications
CREATE POLICY "Admins can manage categories" ON product_categories FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Admins can manage products" ON products FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
);

CREATE POLICY "Staff can manage inventory" ON product_inventory FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'staff'))
);

CREATE POLICY "Admins can manage pricing" ON product_location_pricing FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
);

CREATE POLICY "Staff can create transactions" ON product_transactions FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'staff'))
);

-- Grant permissions
GRANT ALL ON product_categories TO authenticated;
GRANT ALL ON products TO authenticated;
GRANT ALL ON product_inventory TO authenticated;
GRANT ALL ON product_location_pricing TO authenticated;
GRANT ALL ON product_transactions TO authenticated;

-- Create helpful views
CREATE OR REPLACE VIEW product_inventory_with_details AS
SELECT 
    pi.*,
    p.name as product_name,
    p.sku as product_sku,
    p.brand as product_brand,
    p.base_retail_price,
    p.size_volume,
    p.unit,
    pc.name as category_name,
    pc.color as category_color,
    l.name as location_name,
    l.slug as location_slug,
    COALESCE(pi.location_price, p.base_retail_price) as effective_price,
    CASE 
        WHEN pi.current_stock = 0 THEN 'out_of_stock'
        WHEN pi.current_stock <= pi.reorder_level THEN 'low_stock'
        ELSE 'in_stock'
    END as stock_status
FROM product_inventory pi
JOIN products p ON pi.product_id = p.id
LEFT JOIN product_categories pc ON p.category_id = pc.id
JOIN locations l ON pi.location_id = l.id
WHERE p.is_active = true AND l.is_active = true;

-- Create function to get low stock products
CREATE OR REPLACE FUNCTION get_low_stock_products(location_uuid UUID DEFAULT NULL)
RETURNS TABLE (
    product_id UUID,
    product_name VARCHAR,
    location_id UUID,
    location_name VARCHAR,
    current_stock INTEGER,
    reorder_level INTEGER,
    stock_status TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pi.product_id,
        p.name::VARCHAR as product_name,
        pi.location_id,
        l.name::VARCHAR as location_name,
        pi.current_stock,
        pi.reorder_level,
        CASE 
            WHEN pi.current_stock = 0 THEN 'out_of_stock'
            WHEN pi.current_stock <= pi.reorder_level THEN 'low_stock'
            ELSE 'in_stock'
        END::TEXT as stock_status
    FROM product_inventory pi
    JOIN products p ON pi.product_id = p.id
    JOIN locations l ON pi.location_id = l.id
    WHERE p.is_active = true 
        AND l.is_active = true
        AND pi.current_stock <= pi.reorder_level
        AND (location_uuid IS NULL OR pi.location_id = location_uuid)
    ORDER BY pi.current_stock ASC, p.name;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE product_categories IS 'Product categories for organizing inventory';
COMMENT ON TABLE products IS 'Master product catalog';
COMMENT ON TABLE product_inventory IS 'Location-specific inventory levels';
COMMENT ON TABLE product_location_pricing IS 'Location-specific pricing overrides';
COMMENT ON TABLE product_transactions IS 'Audit trail for all inventory changes';
