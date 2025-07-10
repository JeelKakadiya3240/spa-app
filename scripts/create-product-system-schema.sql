-- Create Product System Schema
-- This script creates all tables, relationships, and functions needed for the product management system

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create product_categories table
CREATE TABLE IF NOT EXISTS product_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) NOT NULL DEFAULT '#6b7280', -- Hex color code
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create products table
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    sku VARCHAR(100) UNIQUE,
    brand VARCHAR(100),
    size_volume VARCHAR(50),
    unit VARCHAR(20) DEFAULT 'each',
    category_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
    base_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    base_retail_price DECIMAL(10,2),
    cost_price DECIMAL(10,2) DEFAULT 0,
    is_taxable BOOLEAN NOT NULL DEFAULT true,
    requires_prescription BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create product_inventory table
CREATE TABLE IF NOT EXISTS product_inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    current_stock INTEGER NOT NULL DEFAULT 0,
    stock_quantity INTEGER NOT NULL DEFAULT 0, -- Alias for current_stock for compatibility
    reorder_level INTEGER NOT NULL DEFAULT 5,
    unit_cost DECIMAL(10,2) DEFAULT 0,
    last_restocked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(product_id, location_id)
);

-- Create product_location_pricing table
CREATE TABLE IF NOT EXISTS product_location_pricing (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    price DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(product_id, location_id)
);

-- Create product_transactions table for tracking inventory changes
CREATE TABLE IF NOT EXISTS product_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('add', 'subtract', 'set', 'sale', 'return', 'adjustment')),
    quantity_change INTEGER NOT NULL,
    quantity_after INTEGER NOT NULL,
    reason VARCHAR(100),
    notes TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_product_inventory_product_id ON product_inventory(product_id);
CREATE INDEX IF NOT EXISTS idx_product_inventory_location_id ON product_inventory(location_id);
CREATE INDEX IF NOT EXISTS idx_product_inventory_low_stock ON product_inventory(location_id, product_id) WHERE current_stock <= reorder_level;
CREATE INDEX IF NOT EXISTS idx_product_transactions_product_id ON product_transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_product_transactions_location_id ON product_transactions(location_id);
CREATE INDEX IF NOT EXISTS idx_product_transactions_created_at ON product_transactions(created_at DESC);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to all tables
DROP TRIGGER IF EXISTS update_product_categories_updated_at ON product_categories;
CREATE TRIGGER update_product_categories_updated_at
    BEFORE UPDATE ON product_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_product_inventory_updated_at ON product_inventory;
CREATE TRIGGER update_product_inventory_updated_at
    BEFORE UPDATE ON product_inventory
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_product_location_pricing_updated_at ON product_location_pricing;
CREATE TRIGGER update_product_location_pricing_updated_at
    BEFORE UPDATE ON product_location_pricing
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Sync current_stock with stock_quantity
CREATE OR REPLACE FUNCTION sync_inventory_stock()
RETURNS TRIGGER AS $$
BEGIN
    -- If stock_quantity is updated, sync current_stock
    IF NEW.stock_quantity IS DISTINCT FROM OLD.stock_quantity THEN
        NEW.current_stock = NEW.stock_quantity;
    END IF;
    
    -- If current_stock is updated, sync stock_quantity
    IF NEW.current_stock IS DISTINCT FROM OLD.current_stock THEN
        NEW.stock_quantity = NEW.current_stock;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS sync_product_inventory_stock ON product_inventory;
CREATE TRIGGER sync_product_inventory_stock
    BEFORE UPDATE ON product_inventory
    FOR EACH ROW
    EXECUTE FUNCTION sync_inventory_stock();

-- Insert default product categories
INSERT INTO product_categories (name, description, color) VALUES
    ('Skincare', 'Facial treatments and skincare products', '#3b82f6'),
    ('Body Care', 'Body treatments and care products', '#10b981'),
    ('Tools & Equipment', 'Professional tools and equipment', '#f59e0b'),
    ('Supplements', 'Health and beauty supplements', '#8b5cf6'),
    ('Accessories', 'Beauty accessories and supplies', '#ef4444')
ON CONFLICT (name) DO NOTHING;

-- Create RLS policies
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_location_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for product_categories
CREATE POLICY "Users can view active product categories" ON product_categories
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage product categories" ON product_categories
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.id = auth.uid() 
            AND user_profiles.role = 'admin'
            AND user_profiles.is_active = true
        )
    );

-- RLS Policies for products
CREATE POLICY "Users can view active products" ON products
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins and office staff can manage products" ON products
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.id = auth.uid() 
            AND user_profiles.role IN ('admin', 'office_staff')
            AND user_profiles.is_active = true
        )
    );

-- RLS Policies for product_inventory
CREATE POLICY "Users can view inventory for their locations" ON product_inventory
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_location_assignments ula
            JOIN user_profiles up ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND ula.location_id = product_inventory.location_id
            AND ula.is_active = true
            AND up.is_active = true
        )
    );

CREATE POLICY "Admins and office staff can manage inventory" ON product_inventory
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.id = auth.uid() 
            AND user_profiles.role IN ('admin', 'office_staff')
            AND user_profiles.is_active = true
        )
    );

-- RLS Policies for product_location_pricing
CREATE POLICY "Users can view pricing for their locations" ON product_location_pricing
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_location_assignments ula
            JOIN user_profiles up ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND ula.location_id = product_location_pricing.location_id
            AND ula.is_active = true
            AND up.is_active = true
        )
    );

CREATE POLICY "Admins and office staff can manage pricing" ON product_location_pricing
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.id = auth.uid() 
            AND user_profiles.role IN ('admin', 'office_staff')
            AND user_profiles.is_active = true
        )
    );

-- RLS Policies for product_transactions
CREATE POLICY "Users can view transactions for their locations" ON product_transactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_location_assignments ula
            JOIN user_profiles up ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND ula.location_id = product_transactions.location_id
            AND ula.is_active = true
            AND up.is_active = true
        )
    );

CREATE POLICY "Admins and office staff can manage transactions" ON product_transactions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_profiles.id = auth.uid() 
            AND user_profiles.role IN ('admin', 'office_staff')
            AND user_profiles.is_active = true
        )
    );

-- Create helper functions
CREATE OR REPLACE FUNCTION get_low_stock_products(location_uuid UUID DEFAULT NULL)
RETURNS TABLE (
    product_id UUID,
    product_name VARCHAR,
    product_sku VARCHAR,
    location_id UUID,
    location_name VARCHAR,
    current_stock INTEGER,
    reorder_level INTEGER,
    stock_status TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id as product_id,
        p.name as product_name,
        p.sku as product_sku,
        pi.location_id,
        l.name as location_name,
        pi.current_stock,
        pi.reorder_level,
        CASE 
            WHEN pi.current_stock = 0 THEN 'out_of_stock'
            WHEN pi.current_stock <= pi.reorder_level THEN 'low_stock'
            ELSE 'in_stock'
        END as stock_status
    FROM products p
    JOIN product_inventory pi ON p.id = pi.product_id
    JOIN locations l ON pi.location_id = l.id
    WHERE p.is_active = true
    AND l.is_active = true
    AND pi.current_stock <= pi.reorder_level
    AND (location_uuid IS NULL OR pi.location_id = location_uuid)
    ORDER BY pi.current_stock ASC, p.name ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Create sample data (optional)
DO $$
DECLARE
    skincare_cat_id UUID;
    bodycare_cat_id UUID;
    downtown_loc_id UUID;
    uptown_loc_id UUID;
    product1_id UUID;
    product2_id UUID;
BEGIN
    -- Get category IDs
    SELECT id INTO skincare_cat_id FROM product_categories WHERE name = 'Skincare' LIMIT 1;
    SELECT id INTO bodycare_cat_id FROM product_categories WHERE name = 'Body Care' LIMIT 1;
    
    -- Get location IDs (assuming they exist)
    SELECT id INTO downtown_loc_id FROM locations WHERE slug = 'downtown' LIMIT 1;
    SELECT id INTO uptown_loc_id FROM locations WHERE slug = 'uptown' LIMIT 1;
    
    -- Only create sample data if we have the required references
    IF skincare_cat_id IS NOT NULL AND downtown_loc_id IS NOT NULL THEN
        -- Insert sample products
        INSERT INTO products (name, description, sku, brand, category_id, base_price, base_retail_price, cost_price, size_volume, unit)
        VALUES 
            ('Hydrating Facial Cleanser', 'Gentle cleanser for all skin types', 'HFC-001', 'SkinLux', skincare_cat_id, 45.00, 65.00, 25.00, '150', 'ml'),
            ('Anti-Aging Serum', 'Advanced anti-aging treatment serum', 'AAS-002', 'SkinLux', skincare_cat_id, 120.00, 180.00, 60.00, '30', 'ml')
        ON CONFLICT (sku) DO NOTHING
        RETURNING id INTO product1_id;
        
        -- Get product IDs if they already existed
        IF product1_id IS NULL THEN
            SELECT id INTO product1_id FROM products WHERE sku = 'HFC-001' LIMIT 1;
        END IF;
        
        SELECT id INTO product2_id FROM products WHERE sku = 'AAS-002' LIMIT 1;
        
        -- Insert inventory records
        IF product1_id IS NOT NULL THEN
            INSERT INTO product_inventory (product_id, location_id, current_stock, stock_quantity, reorder_level, unit_cost)
            VALUES 
                (product1_id, downtown_loc_id, 25, 25, 10, 25.00),
                (product1_id, uptown_loc_id, 15, 15, 10, 25.00)
            ON CONFLICT (product_id, location_id) DO NOTHING;
        END IF;
        
        IF product2_id IS NOT NULL THEN
            INSERT INTO product_inventory (product_id, location_id, current_stock, stock_quantity, reorder_level, unit_cost)
            VALUES 
                (product2_id, downtown_loc_id, 8, 8, 5, 60.00),
                (product2_id, uptown_loc_id, 12, 12, 5, 60.00)
            ON CONFLICT (product_id, location_id) DO NOTHING;
        END IF;
    END IF;
END $$;

-- Final verification
SELECT 'Product system schema created successfully!' as status;
