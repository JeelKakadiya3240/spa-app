-- Create clients table if it doesn't exist
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT,
  last_name TEXT,
  email TEXT UNIQUE,
  phone TEXT,
  date_of_birth DATE,
  address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  medical_conditions TEXT,
  allergies TEXT,
  medications TEXT,
  preferred_location_id UUID REFERENCES locations(id),
  marketing_consent BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create packages table if it doesn't exist
CREATE TABLE IF NOT EXISTS packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  total_price DECIMAL(10,2) NOT NULL,
  expires_months INTEGER NOT NULL DEFAULT 6,
  is_active BOOLEAN DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create package_treatments table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_treatments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  treatment_id UUID NOT NULL REFERENCES treatments(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create package_products table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create package_locations table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id),
  is_active BOOLEAN DEFAULT true,
  assigned_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(package_id, location_id)
);

-- Create package_sessions table if it doesn't exist
CREATE TABLE IF NOT EXISTS package_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  package_id UUID NOT NULL REFERENCES packages(id),
  location_id UUID NOT NULL REFERENCES locations(id),
  total_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
  sessions_remaining INTEGER NOT NULL DEFAULT 0,
  total_sessions INTEGER NOT NULL DEFAULT 0,
  purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'completed')),
  payment_method TEXT,
  payment_reference TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create product_categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#3B82F6',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create products table if it doesn't exist
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  sku TEXT UNIQUE NOT NULL,
  category_id UUID REFERENCES product_categories(id),
  base_retail_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  brand TEXT,
  size_volume TEXT,
  unit TEXT DEFAULT 'each',
  is_taxable BOOLEAN DEFAULT true,
  requires_prescription BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create product_inventory table for location-based inventory tracking
CREATE TABLE IF NOT EXISTS product_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  current_stock INTEGER NOT NULL DEFAULT 0,
  last_restocked TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(product_id, location_id)
);

-- Add new columns to product_inventory if they don't exist
DO $$
BEGIN
    -- Add quantity_available column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'product_inventory' AND column_name = 'quantity_available') THEN
        ALTER TABLE product_inventory ADD COLUMN quantity_available INTEGER NOT NULL DEFAULT 0;
    END IF;
    
    -- Add quantity_reserved column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'product_inventory' AND column_name = 'quantity_reserved') THEN
        ALTER TABLE product_inventory ADD COLUMN quantity_reserved INTEGER NOT NULL DEFAULT 0;
    END IF;
    
    -- Add reorder_level column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'product_inventory' AND column_name = 'reorder_level') THEN
        ALTER TABLE product_inventory ADD COLUMN reorder_level INTEGER NOT NULL DEFAULT 5;
    END IF;
    
    -- Add unit_cost column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'product_inventory' AND column_name = 'unit_cost') THEN
        ALTER TABLE product_inventory ADD COLUMN unit_cost DECIMAL(10,2) DEFAULT 0;
    END IF;
    
    -- Add location_price column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'product_inventory' AND column_name = 'location_price') THEN
        ALTER TABLE product_inventory ADD COLUMN location_price DECIMAL(10,2);
    END IF;
END $$;

-- Update existing records to set quantity_available = current_stock where it's 0
UPDATE product_inventory 
SET quantity_available = current_stock 
WHERE quantity_available = 0 AND current_stock > 0;

-- Create stock_adjustments table for tracking inventory changes
CREATE TABLE IF NOT EXISTS stock_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  location_id UUID NOT NULL REFERENCES locations(id),
  adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('increase', 'decrease', 'set', 'sale', 'return', 'transfer', 'damage', 'correction')),
  quantity_before INTEGER NOT NULL,
  quantity_after INTEGER NOT NULL,
  quantity_changed INTEGER NOT NULL,
  reason TEXT,
  notes TEXT,
  reference_number TEXT,
  adjusted_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create product_transactions table for detailed transaction history
CREATE TABLE IF NOT EXISTS product_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  location_id UUID NOT NULL REFERENCES locations(id),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('add', 'subtract', 'set', 'sale', 'return', 'adjustment', 'transfer')),
  quantity_change INTEGER NOT NULL,
  quantity_after INTEGER NOT NULL,
  reason TEXT,
  notes TEXT,
  reference_number TEXT,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_package_sessions_client_id ON package_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_package_id ON package_sessions(package_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_location_id ON package_sessions(location_id);
CREATE INDEX IF NOT EXISTS idx_package_sessions_status ON package_sessions(status);
CREATE INDEX IF NOT EXISTS idx_package_sessions_expires_at ON package_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_package_treatments_package_id ON package_treatments(package_id);
CREATE INDEX IF NOT EXISTS idx_package_products_package_id ON package_products(package_id);
CREATE INDEX IF NOT EXISTS idx_package_locations_package_id ON package_locations(package_id);

CREATE INDEX IF NOT EXISTS idx_product_inventory_product_id ON product_inventory(product_id);
CREATE INDEX IF NOT EXISTS idx_product_inventory_location_id ON product_inventory(location_id);
CREATE INDEX IF NOT EXISTS idx_product_inventory_low_stock ON product_inventory(current_stock, reorder_level);

CREATE INDEX IF NOT EXISTS idx_stock_adjustments_product_location ON stock_adjustments(product_id, location_id);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_created_at ON stock_adjustments(created_at);

CREATE INDEX IF NOT EXISTS idx_product_transactions_product_location ON product_transactions(product_id, location_id);
CREATE INDEX IF NOT EXISTS idx_product_transactions_created_at ON product_transactions(created_at);

-- Insert sample product categories if none exist
INSERT INTO product_categories (name, description, color) 
SELECT 'Skincare', 'Facial and body skincare products', '#10B981'
WHERE NOT EXISTS (SELECT 1 FROM product_categories LIMIT 1);

INSERT INTO product_categories (name, description, color) 
SELECT 'Supplements', 'Health and wellness supplements', '#8B5CF6'
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE name = 'Supplements');

INSERT INTO product_categories (name, description, color) 
SELECT 'Tools & Equipment', 'Beauty tools and equipment', '#F59E0B'
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE name = 'Tools & Equipment');

-- Insert some sample clients if none exist
INSERT INTO clients (first_name, last_name, email, phone) 
SELECT 'John', 'Doe', 'john.doe@example.com', '555-0101'
WHERE NOT EXISTS (SELECT 1 FROM clients LIMIT 1);

INSERT INTO clients (first_name, last_name, email, phone) 
SELECT 'Jane', 'Smith', 'jane.smith@example.com', '555-0102'
WHERE NOT EXISTS (SELECT 1 FROM clients WHERE email = 'jane.smith@example.com');

INSERT INTO clients (first_name, last_name, email, phone) 
SELECT 'Sarah', 'Johnson', 'sarah.johnson@example.com', '555-0103'
WHERE NOT EXISTS (SELECT 1 FROM clients WHERE email = 'sarah.johnson@example.com');

-- Insert sample products if none exist
DO $$
DECLARE
    skincare_category_id UUID;
    supplements_category_id UUID;
    location_record RECORD;
BEGIN
    -- Get category IDs
    SELECT id INTO skincare_category_id FROM product_categories WHERE name = 'Skincare' LIMIT 1;
    SELECT id INTO supplements_category_id FROM product_categories WHERE name = 'Supplements' LIMIT 1;
    
    -- Insert products if they don't exist
    INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit)
    SELECT 'Hydrating Serum', 'Premium hydrating facial serum', 'HS001', skincare_category_id, 89.99, 'SkinCare Pro', '30', 'ml'
    WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'HS001');

    INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit)
    SELECT 'Anti-Aging Cream', 'Advanced anti-aging moisturizer', 'AAC001', skincare_category_id, 129.99, 'SkinCare Pro', '50', 'ml'
    WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'AAC001');

    INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit)
    SELECT 'Vitamin C Serum', 'Brightening vitamin C serum', 'VCS001', skincare_category_id, 79.99, 'GlowLab', '30', 'ml'
    WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'VCS001');

    INSERT INTO products (name, description, sku, category_id, base_retail_price, brand, size_volume, unit)
    SELECT 'Collagen Supplement', 'Marine collagen powder', 'COL001', supplements_category_id, 49.99, 'WellnessPlus', '300', 'g'
    WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'COL001');

    -- Insert inventory for each product at each active location
    FOR location_record IN SELECT id FROM locations WHERE is_active = true LOOP
        -- Insert inventory records for each product at this location
        INSERT INTO product_inventory (product_id, location_id, current_stock, quantity_available, reorder_level, unit_cost, location_price)
        SELECT p.id, location_record.id, 25, 25, 5, p.base_retail_price * 0.6, p.base_retail_price
        FROM products p
        WHERE NOT EXISTS (
            SELECT 1 FROM product_inventory pi 
            WHERE pi.product_id = p.id AND pi.location_id = location_record.id
        );
    END LOOP;
END $$;

-- Create a function to automatically update quantity_available when current_stock or quantity_reserved changes
CREATE OR REPLACE FUNCTION update_quantity_available()
RETURNS TRIGGER AS $$
BEGIN
    NEW.quantity_available = NEW.current_stock - NEW.quantity_reserved;
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update quantity_available
DROP TRIGGER IF EXISTS trigger_update_quantity_available ON product_inventory;
CREATE TRIGGER trigger_update_quantity_available
    BEFORE INSERT OR UPDATE ON product_inventory
    FOR EACH ROW
    EXECUTE FUNCTION update_quantity_available();

-- Create a function to log stock adjustments
CREATE OR REPLACE FUNCTION log_stock_adjustment()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if current_stock actually changed
    IF OLD.current_stock != NEW.current_stock THEN
        INSERT INTO stock_adjustments (
            product_id,
            location_id,
            adjustment_type,
            quantity_before,
            quantity_after,
            quantity_changed,
            reason
        ) VALUES (
            NEW.product_id,
            NEW.location_id,
            CASE 
                WHEN NEW.current_stock > OLD.current_stock THEN 'increase'
                WHEN NEW.current_stock < OLD.current_stock THEN 'decrease'
                ELSE 'set'
            END,
            OLD.current_stock,
            NEW.current_stock,
            NEW.current_stock - OLD.current_stock,
            'Automatic adjustment'
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically log stock adjustments
DROP TRIGGER IF EXISTS trigger_log_stock_adjustment ON product_inventory;
CREATE TRIGGER trigger_log_stock_adjustment
    AFTER UPDATE ON product_inventory
    FOR EACH ROW
    EXECUTE FUNCTION log_stock_adjustment();
