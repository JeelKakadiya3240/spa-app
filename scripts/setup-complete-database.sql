-- Complete Database Setup Script for JSO Spa Management System
-- This script creates all necessary tables and sample data

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist (in correct order to handle foreign keys)
DROP TABLE IF EXISTS treatment_addon_associations CASCADE;
DROP TABLE IF EXISTS treatment_location_settings CASCADE;
DROP TABLE IF EXISTS treatment_addons CASCADE;
DROP TABLE IF EXISTS treatments CASCADE;
DROP TABLE IF EXISTS treatment_categories CASCADE;
DROP TABLE IF EXISTS locations CASCADE;

-- Create treatment categories table
CREATE TABLE treatment_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create locations table
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create treatments table
CREATE TABLE treatments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    base_price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL, -- in minutes
    category_id UUID REFERENCES treatment_categories(id),
    requires_consent BOOLEAN DEFAULT false,
    consent_text TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create treatment addons table
CREATE TABLE treatment_addons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER DEFAULT 0, -- additional minutes
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create treatment location settings table (for location-specific pricing)
CREATE TABLE treatment_location_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    custom_price DECIMAL(10,2),
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, location_id)
);

-- Create treatment addon associations table
CREATE TABLE treatment_addon_associations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES treatment_addons(id) ON DELETE CASCADE,
    is_recommended BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(treatment_id, addon_id)
);

-- Insert sample treatment categories
INSERT INTO treatment_categories (name, description, color) VALUES
('Facial Treatments', 'Various facial care and rejuvenation treatments', '#10B981'),
('Body Treatments', 'Full body wellness and therapeutic treatments', '#3B82F6'),
('Massage Therapy', 'Relaxation and therapeutic massage services', '#8B5CF6'),
('Wellness Services', 'Holistic wellness and health services', '#F59E0B');

-- Insert sample locations
INSERT INTO locations (name, slug, address, phone, email) VALUES
('Downtown Spa', 'downtown', '123 Main St, Downtown', '(555) 123-4567', 'downtown@jsospa.com'),
('Westside Wellness', 'westside', '456 West Ave, Westside', '(555) 234-5678', 'westside@jsospa.com'),
('Eastside Retreat', 'eastside', '789 East Blvd, Eastside', '(555) 345-6789', 'eastside@jsospa.com');

-- Insert sample treatments
INSERT INTO treatments (name, description, base_price, duration, category_id, requires_consent) VALUES
('Classic European Facial', 'A traditional facial treatment with cleansing, exfoliation, and moisturizing', 85.00, 60, (SELECT id FROM treatment_categories WHERE name = 'Facial Treatments'), false),
('Anti-Aging Facial', 'Advanced facial treatment targeting signs of aging with specialized serums', 120.00, 75, (SELECT id FROM treatment_categories WHERE name = 'Facial Treatments'), false),
('Deep Tissue Massage', 'Therapeutic massage targeting deep muscle tension and knots', 95.00, 60, (SELECT id FROM treatment_categories WHERE name = 'Massage Therapy'), false),
('Swedish Massage', 'Relaxing full-body massage with gentle, flowing strokes', 80.00, 60, (SELECT id FROM treatment_categories WHERE name = 'Massage Therapy'), false),
('Hot Stone Massage', 'Therapeutic massage using heated stones for deep relaxation', 110.00, 90, (SELECT id FROM treatment_categories WHERE name = 'Massage Therapy'), false),
('Body Wrap Treatment', 'Detoxifying body wrap with natural ingredients', 100.00, 75, (SELECT id FROM treatment_categories WHERE name = 'Body Treatments'), false),
('Aromatherapy Session', 'Relaxing treatment using essential oils for wellness', 70.00, 45, (SELECT id FROM treatment_categories WHERE name = 'Wellness Services'), false),
('Couples Massage', 'Side-by-side massage experience for two people', 180.00, 60, (SELECT id FROM treatment_categories WHERE name = 'Massage Therapy'), false);

-- Insert sample treatment addons
INSERT INTO treatment_addons (name, description, price, duration) VALUES
('Essential Oil Enhancement', 'Add premium essential oils to any treatment', 15.00, 0),
('Extended Session', 'Add 30 minutes to your treatment', 35.00, 30),
('Hot Towel Service', 'Warm towel application for enhanced relaxation', 10.00, 5),
('Scalp Massage Add-on', 'Relaxing scalp massage addition', 20.00, 15),
('Aromatherapy Enhancement', 'Custom aromatherapy blend for your treatment', 18.00, 0),
('Paraffin Hand Treatment', 'Moisturizing paraffin treatment for hands', 25.00, 20);

-- Create treatment location settings (different pricing at different locations)
INSERT INTO treatment_location_settings (treatment_id, location_id, custom_price, is_available)
SELECT 
    t.id,
    l.id,
    CASE 
        WHEN l.slug = 'downtown' THEN t.base_price * 1.1  -- 10% premium for downtown
        WHEN l.slug = 'westside' THEN t.base_price * 0.95  -- 5% discount for westside
        ELSE t.base_price  -- regular price for eastside
    END,
    true
FROM treatments t
CROSS JOIN locations l;

-- Create some treatment addon associations
INSERT INTO treatment_addon_associations (treatment_id, addon_id, is_recommended)
SELECT 
    t.id,
    a.id,
    CASE 
        WHEN t.name LIKE '%Massage%' AND a.name LIKE '%Essential Oil%' THEN true
        WHEN t.name LIKE '%Facial%' AND a.name LIKE '%Aromatherapy%' THEN true
        ELSE false
    END
FROM treatments t
CROSS JOIN treatment_addons a
WHERE 
    (t.name LIKE '%Massage%' AND a.name IN ('Essential Oil Enhancement', 'Hot Towel Service', 'Extended Session'))
    OR (t.name LIKE '%Facial%' AND a.name IN ('Aromatherapy Enhancement', 'Extended Session'))
    OR (t.name LIKE '%Body%' AND a.name IN ('Essential Oil Enhancement', 'Aromatherapy Enhancement'));

-- Create indexes for better performance
CREATE INDEX idx_treatments_category ON treatments(category_id);
CREATE INDEX idx_treatments_active ON treatments(is_active);
CREATE INDEX idx_treatment_location_settings_treatment ON treatment_location_settings(treatment_id);
CREATE INDEX idx_treatment_location_settings_location ON treatment_location_settings(location_id);
CREATE INDEX idx_treatment_addon_associations_treatment ON treatment_addon_associations(treatment_id);
CREATE INDEX idx_treatment_addon_associations_addon ON treatment_addon_associations(addon_id);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_treatment_categories_updated_at BEFORE UPDATE ON treatment_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON locations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_treatments_updated_at BEFORE UPDATE ON treatments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_treatment_addons_updated_at BEFORE UPDATE ON treatment_addons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_treatment_location_settings_updated_at BEFORE UPDATE ON treatment_location_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Summary
SELECT 
    'Database setup completed successfully!' as message,
    (SELECT COUNT(*) FROM treatment_categories) as categories_created,
    (SELECT COUNT(*) FROM locations) as locations_created,
    (SELECT COUNT(*) FROM treatments) as treatments_created,
    (SELECT COUNT(*) FROM treatment_addons) as addons_created,
    (SELECT COUNT(*) FROM treatment_location_settings) as location_settings_created,
    (SELECT COUNT(*) FROM treatment_addon_associations) as addon_associations_created;
