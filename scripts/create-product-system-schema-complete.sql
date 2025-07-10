-- Drop existing tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS product_transactions CASCADE;
DROP TABLE IF EXISTS product_inventory CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS product_categories CASCADE;

-- Create product categories table
CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create products table
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    sku VARCHAR(100) UNIQUE,
    category_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
    base_retail_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    brand VARCHAR(255),
    size_volume VARCHAR(50),
    unit VARCHAR(20) DEFAULT 'each',
    is_taxable BOOLEAN NOT NULL DEFAULT true,
    requires_prescription BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create product inventory table
CREATE TABLE product_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    current_stock INTEGER NOT NULL DEFAULT 0,
    reorder_level INTEGER NOT NULL DEFAULT 0,
    unit_cost DECIMAL(10,2) DEFAULT 0,
    location_price DECIMAL(10,2),
    last_restocked TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(product_id, location_id)
);

-- Create product transactions table for audit trail
CREATE TABLE product_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('add', 'subtract', 'set', 'sale', 'return', 'adjustment')),
    quantity_change INTEGER NOT NULL,
    quantity_after INTEGER NOT NULL,
    reason VARCHAR(255),
    notes TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_is_active ON products(is_active);
CREATE INDEX idx_product_inventory_product_id ON product_inventory(product_id);
CREATE INDEX idx_product_inventory_location_id ON product_inventory(location_id);
CREATE INDEX idx_product_transactions_product_id ON product_transactions(product_id);
CREATE INDEX idx_product_transactions_location_id ON product_transactions(location_id);
CREATE INDEX idx_product_transactions_created_at ON product_transactions(created_at);

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_product_categories_updated_at
    BEFORE UPDATE ON product_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_inventory_updated_at
    BEFORE UPDATE ON product_inventory
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample product categories
INSERT INTO product_categories (name, description, color) VALUES
('Skincare', 'Facial and body skincare products', '#10B981'),
('Makeup', 'Cosmetic and beauty products', '#F59E0B'),
('Tools', 'Beauty tools and equipment', '#6366F1'),
('Supplements', 'Health and wellness supplements', '#8B5CF6'),
('Hair Care', 'Hair treatment and styling products', '#EF4444');

-- Insert sample products
INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit) 
SELECT 
    'Vitamin C Serum',
    'Brightening vitamin C serum for all skin types',
    'VCS-001',
    pc.id,
    45.00,
    'SkinLux',
    '30ml',
    'bottle'
FROM product_categories pc WHERE pc.name = 'Skincare';

INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit) 
SELECT 
    'Hydrating Face Mask',
    'Deep hydrating mask with hyaluronic acid',
    'HFM-002',
    pc.id,
    25.00,
    'AquaGlow',
    '50ml',
    'tube'
FROM product_categories pc WHERE pc.name = 'Skincare';

INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit) 
SELECT 
    'Foundation Brush',
    'Professional foundation application brush',
    'FB-003',
    pc.id,
    35.00,
    'ProTools',
    'Standard',
    'piece'
FROM product_categories pc WHERE pc.name = 'Tools';

INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit) 
SELECT 
    'Lip Gloss Set',
    'Set of 6 high-shine lip glosses',
    'LGS-004',
    pc.id,
    28.00,
    'GlamLux',
    '6 x 5ml',
    'set'
FROM product_categories pc WHERE pc.name = 'Makeup';

INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit) 
SELECT 
    'Collagen Supplement',
    'Marine collagen peptides for skin health',
    'CS-005',
    pc.id,
    55.00,
    'VitalHealth',
    '30 capsules',
    'bottle'
FROM product_categories pc WHERE pc.name = 'Supplements';

-- Insert sample inventory for existing locations
INSERT INTO product_inventory (product_id, location_id, current_stock, reorder_level, unit_cost, location_price)
SELECT 
    p.id,
    l.id,
    CASE 
        WHEN p.sku = 'VCS-001' THEN 25
        WHEN p.sku = 'HFM-002' THEN 15
        WHEN p.sku = 'FB-003' THEN 10
        WHEN p.sku = 'LGS-004' THEN 20
        WHEN p.sku = 'CS-005' THEN 8
        ELSE 5
    END as current_stock,
    CASE 
        WHEN p.sku = 'VCS-001' THEN 5
        WHEN p.sku = 'HFM-002' THEN 3
        WHEN p.sku = 'FB-003' THEN 2
        WHEN p.sku = 'LGS-004' THEN 5
        WHEN p.sku = 'CS-005' THEN 2
        ELSE 1
    END as reorder_level,
    p.base_retail_price * 0.6 as unit_cost,
    p.base_retail_price as location_price
FROM products p
CROSS JOIN locations l
WHERE p.is_active = true AND l.is_active = true;

-- Enable RLS
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_transactions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view product categories" ON product_categories FOR SELECT USING (true);
CREATE POLICY "Admins can manage product categories" ON product_categories FOR ALL USING (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'manager')
        AND is_active = true
    )
);

CREATE POLICY "Users can view products" ON products FOR SELECT USING (true);
CREATE POLICY "Admins can manage products" ON products FOR ALL USING (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'manager')
        AND is_active = true
    )
);

CREATE POLICY "Users can view inventory" ON product_inventory FOR SELECT USING (true);
CREATE POLICY "Admins can manage inventory" ON product_inventory FOR ALL USING (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'manager')
        AND is_active = true
    )
);

CREATE POLICY "Users can view transactions" ON product_transactions FOR SELECT USING (true);
CREATE POLICY "Admins can manage transactions" ON product_transactions FOR ALL USING (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'manager')
        AND is_active = true
    )
);

-- Grant permissions
GRANT ALL ON product_categories TO authenticated;
GRANT ALL ON products TO authenticated;
GRANT ALL ON product_inventory TO authenticated;
GRANT ALL ON product_transactions TO authenticated;

COMMIT;
