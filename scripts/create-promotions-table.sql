-- Create promotions table
CREATE TABLE IF NOT EXISTS promotions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    is_first_time_only BOOLEAN DEFAULT true,
    max_uses_per_client INTEGER DEFAULT 1,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create promotion location pricing table
CREATE TABLE IF NOT EXISTS promotion_location_pricing (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    promotional_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(promotion_id, location_id)
);

-- Create promotion usage tracking
CREATE TABLE IF NOT EXISTS promotion_usage (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    promotional_price DECIMAL(10,2) NOT NULL,
    UNIQUE(promotion_id, client_id) -- Ensure one use per client per promotion
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_promotions_treatment_id ON promotions(treatment_id);
CREATE INDEX IF NOT EXISTS idx_promotions_active ON promotions(is_active);
CREATE INDEX IF NOT EXISTS idx_promotion_location_pricing_promotion_id ON promotion_location_pricing(promotion_id);
CREATE INDEX IF NOT EXISTS idx_promotion_location_pricing_location_id ON promotion_location_pricing(location_id);
CREATE INDEX IF NOT EXISTS idx_promotion_usage_promotion_id ON promotion_usage(promotion_id);
CREATE INDEX IF NOT EXISTS idx_promotion_usage_client_id ON promotion_usage(client_id);

-- Add some sample data
INSERT INTO promotions (name, description, treatment_id, is_first_time_only, expires_at) 
SELECT 
    'First Time Anti-Aging Special',
    'Special promotional pricing for first-time clients on anti-aging treatments',
    t.id,
    true,
    NOW() + INTERVAL '3 months'
FROM treatments t 
WHERE t.name ILIKE '%anti%aging%' OR t.name ILIKE '%facial%'
LIMIT 1;

-- Add location-specific pricing for the promotion
INSERT INTO promotion_location_pricing (promotion_id, location_id, promotional_price)
SELECT 
    p.id,
    l.id,
    CASE 
        WHEN l.city = 'Las Vegas' THEN 89.00
        WHEN l.city = 'Honolulu' THEN 99.00
        ELSE 79.00
    END
FROM promotions p
CROSS JOIN locations l
WHERE p.name = 'First Time Anti-Aging Special'
AND l.is_active = true;
