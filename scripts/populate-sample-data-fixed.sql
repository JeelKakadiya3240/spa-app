-- Fix foreign key constraint by using proper data handling
-- This script safely populates sample data without conflicts

-- First, let's handle existing data conflicts
DO $$
BEGIN
    -- Update stock_adjustments to remove location references that might conflict
    UPDATE stock_adjustments 
    SET location_id = NULL 
    WHERE location_id IN (
        SELECT id FROM locations 
        WHERE name LIKE '%Sample%' OR name LIKE '%Test%' OR name LIKE '%Downtown%' OR name LIKE '%Oceanview%' OR name LIKE '%Mountain%'
    );
    
    -- Soft delete existing sample data
    UPDATE locations 
    SET is_active = false, updated_at = NOW()
    WHERE name LIKE '%Sample%' OR name LIKE '%Test%' OR name LIKE '%Downtown%' OR name LIKE '%Oceanview%' OR name LIKE '%Mountain%';
    
    UPDATE treatments 
    SET is_active = false, updated_at = NOW()
    WHERE name LIKE '%Sample%' OR name LIKE '%Test%';
    
    UPDATE treatment_categories 
    SET is_active = false, updated_at = NOW()
    WHERE name LIKE '%Sample%' OR name LIKE '%Test%';
    
    -- Delete room types that might conflict
    DELETE FROM room_types 
    WHERE name IN ('Treatment Room', 'Couples Suite', 'Relaxation Lounge', 'Hydrotherapy Room', 'Individual Treatment Room', 'Couples Treatment Suite', 'Group Relaxation Lounge', 'Hydrotherapy Treatment Room');
    
    -- Delete existing sample equipment
    DELETE FROM equipment WHERE name LIKE '%Sample%' OR name LIKE '%Test%' OR name LIKE '%Professional%';
    
    -- Delete existing sample clients
    DELETE FROM client_profiles WHERE email LIKE '%@email.com';
    
END $$;

-- Insert treatment categories
INSERT INTO treatment_categories (id, name, description, color, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Facial Treatments', 'All facial and skincare treatments', '#10B981', true, NOW(), NOW()),
(gen_random_uuid(), 'Body Treatments', 'Full body massage and wellness treatments', '#3B82F6', true, NOW(), NOW()),
(gen_random_uuid(), 'Specialty Services', 'Unique and specialized spa treatments', '#8B5CF6', true, NOW(), NOW()),
(gen_random_uuid(), 'Wellness Packages', 'Comprehensive wellness and relaxation packages', '#F59E0B', true, NOW(), NOW());

-- Insert room types
INSERT INTO room_types (id, name, description, color, icon, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Individual Treatment Room', 'Standard individual treatment room', '#3B82F6', 'bed', true, NOW(), NOW()),
(gen_random_uuid(), 'Couples Treatment Suite', 'Spacious room for couples treatments', '#EC4899', 'heart', true, NOW(), NOW()),
(gen_random_uuid(), 'Group Relaxation Lounge', 'Open area for group relaxation', '#10B981', 'users', true, NOW(), NOW()),
(gen_random_uuid(), 'Hydrotherapy Treatment Room', 'Room with specialized water treatments', '#06B6D4', 'droplets', true, NOW(), NOW());

-- Insert sample locations
INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Downtown Wellness Spa', 'downtown-wellness', '123 Main Street', 'San Francisco', 'CA', '94102', '(415) 555-0123', 'downtown@wellnessspa.com', true, NOW(), NOW()),
(gen_random_uuid(), 'Oceanview Retreat Center', 'oceanview-retreat', '456 Ocean Boulevard', 'Santa Monica', 'CA', '90401', '(310) 555-0456', 'oceanview@wellnessspa.com', true, NOW(), NOW()),
(gen_random_uuid(), 'Mountain Serenity Spa', 'mountain-serenity', '789 Mountain View Drive', 'Boulder', 'CO', '80302', '(303) 555-0789', 'mountain@wellnessspa.com', true, NOW(), NOW());

-- Get the IDs we just created for foreign key references
DO $$
DECLARE
    facial_cat_id UUID;
    body_cat_id UUID;
    specialty_cat_id UUID;
    wellness_cat_id UUID;
    individual_room_id UUID;
    couples_suite_id UUID;
    relaxation_lounge_id UUID;
    hydro_room_id UUID;
    downtown_location_id UUID;
    oceanview_location_id UUID;
    mountain_location_id UUID;
BEGIN
    -- Get category IDs
    SELECT id INTO facial_cat_id FROM treatment_categories WHERE name = 'Facial Treatments' AND is_active = true;
    SELECT id INTO body_cat_id FROM treatment_categories WHERE name = 'Body Treatments' AND is_active = true;
    SELECT id INTO specialty_cat_id FROM treatment_categories WHERE name = 'Specialty Services' AND is_active = true;
    SELECT id INTO wellness_cat_id FROM treatment_categories WHERE name = 'Wellness Packages' AND is_active = true;
    
    -- Get room type IDs
    SELECT id INTO individual_room_id FROM room_types WHERE name = 'Individual Treatment Room' AND is_active = true;
    SELECT id INTO couples_suite_id FROM room_types WHERE name = 'Couples Treatment Suite' AND is_active = true;
    SELECT id INTO relaxation_lounge_id FROM room_types WHERE name = 'Group Relaxation Lounge' AND is_active = true;
    SELECT id INTO hydro_room_id FROM room_types WHERE name = 'Hydrotherapy Treatment Room' AND is_active = true;
    
    -- Get location IDs
    SELECT id INTO downtown_location_id FROM locations WHERE slug = 'downtown-wellness' AND is_active = true;
    SELECT id INTO oceanview_location_id FROM locations WHERE slug = 'oceanview-retreat' AND is_active = true;
    SELECT id INTO mountain_location_id FROM locations WHERE slug = 'mountain-serenity' AND is_active = true;
    
    -- Insert sample treatments
    INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at) VALUES
    (gen_random_uuid(), 'Classic European Facial', 'Deep cleansing facial with European techniques and premium products', 120.00, 60, facial_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Anti-Aging Facial Treatment', 'Advanced anti-aging treatment with peptides and collagen therapy', 180.00, 75, facial_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Hydrating Facial Therapy', 'Intensive hydration treatment for dry and sensitive skin', 140.00, 60, facial_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Swedish Relaxation Massage', 'Classic full-body Swedish massage for ultimate relaxation', 150.00, 60, body_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Deep Tissue Therapeutic Massage', 'Therapeutic deep tissue massage for muscle tension relief', 180.00, 60, body_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Hot Stone Massage Therapy', 'Relaxing massage with heated volcanic stones', 200.00, 90, body_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Couples Massage Experience', 'Side-by-side massage experience for two people', 350.00, 60, body_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Custom Aromatherapy Session', 'Personalized aromatherapy treatment with essential oils', 160.00, 45, specialty_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Reflexology Treatment', 'Therapeutic foot and hand reflexology massage', 100.00, 45, specialty_cat_id, true, NOW(), NOW()),
    (gen_random_uuid(), 'Full Day Wellness Package', 'Complete day of pampering and relaxation treatments', 450.00, 240, wellness_cat_id, true, NOW(), NOW());
    
    -- Insert sample equipment
    INSERT INTO equipment (id, name, description, category, is_portable, requires_booking, is_active, created_at, updated_at) VALUES
    (gen_random_uuid(), 'Professional Massage Table', 'Adjustable professional massage table with heating', 'Massage Equipment', false, false, true, NOW(), NOW()),
    (gen_random_uuid(), 'Facial Steaming Equipment', 'Professional facial steaming and aromatherapy equipment', 'Facial Equipment', true, true, true, NOW(), NOW()),
    (gen_random_uuid(), 'Hot Stone Warming System', 'Professional equipment for heating massage stones', 'Massage Equipment', true, true, true, NOW(), NOW()),
    (gen_random_uuid(), 'Aromatherapy Diffusion System', 'Essential oil diffusion and aromatherapy system', 'Aromatherapy Equipment', true, false, true, NOW(), NOW()),
    (gen_random_uuid(), 'UV Equipment Sanitizer', 'Professional equipment sanitization system', 'Sanitization Equipment', true, true, true, NOW(), NOW());
    
    -- Insert sample rooms for each location
    INSERT INTO rooms (id, name, location_id, room_type_id, capacity, is_active, created_at, updated_at) VALUES
    -- Downtown Wellness Spa rooms
    (gen_random_uuid(), 'Serenity Suite 1', downtown_location_id, individual_room_id, 1, true, NOW(), NOW()),
    (gen_random_uuid(), 'Serenity Suite 2', downtown_location_id, individual_room_id, 1, true, NOW(), NOW()),
    (gen_random_uuid(), 'Harmony Couples Room', downtown_location_id, couples_suite_id, 2, true, NOW(), NOW()),
    (gen_random_uuid(), 'Zen Relaxation Lounge', downtown_location_id, relaxation_lounge_id, 6, true, NOW(), NOW()),
    -- Oceanview Retreat rooms
    (gen_random_uuid(), 'Ocean Breeze Suite 1', oceanview_location_id, individual_room_id, 1, true, NOW(), NOW()),
    (gen_random_uuid(), 'Ocean Breeze Suite 2', oceanview_location_id, individual_room_id, 1, true, NOW(), NOW()),
    (gen_random_uuid(), 'Sunset Couples Suite', oceanview_location_id, couples_suite_id, 2, true, NOW(), NOW()),
    (gen_random_uuid(), 'Tidal Pool Hydro Room', oceanview_location_id, hydro_room_id, 1, true, NOW(), NOW()),
    -- Mountain Serenity Spa rooms
    (gen_random_uuid(), 'Alpine Retreat 1', mountain_location_id, individual_room_id, 1, true, NOW(), NOW()),
    (gen_random_uuid(), 'Alpine Retreat 2', mountain_location_id, individual_room_id, 1, true, NOW(), NOW()),
    (gen_random_uuid(), 'Summit Couples Suite', mountain_location_id, couples_suite_id, 2, true, NOW(), NOW()),
    (gen_random_uuid(), 'Mountain View Lounge', mountain_location_id, relaxation_lounge_id, 8, true, NOW(), NOW());
    
    -- Set up location treatments (make all treatments available at all locations)
    INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, custom_price, duration_override, created_at, updated_at)
    SELECT gen_random_uuid(), l.id, t.id, true, 0, NULL, NULL, NOW(), NOW()
    FROM locations l
    CROSS JOIN treatments t
    WHERE l.is_active = true AND t.is_active = true;
    
END $$;

-- Create some sample client profiles
INSERT INTO client_profiles (id, full_name, email, phone, date_of_birth, emergency_contact_name, emergency_contact_phone, is_active, created_at, updated_at) VALUES
(gen_random_uuid(), 'Sarah Johnson', 'sarah.johnson@email.com', '(555) 123-4567', '1985-03-15', 'John Johnson', '(555) 123-4568', true, NOW(), NOW()),
(gen_random_uuid(), 'Michael Chen', 'michael.chen@email.com', '(555) 234-5678', '1978-07-22', 'Lisa Chen', '(555) 234-5679', true, NOW(), NOW()),
(gen_random_uuid(), 'Emily Rodriguez', 'emily.rodriguez@email.com', '(555) 345-6789', '1992-11-08', 'Carlos Rodriguez', '(555) 345-6790', true, NOW(), NOW()),
(gen_random_uuid(), 'David Thompson', 'david.thompson@email.com', '(555) 456-7890', '1980-05-30', 'Jennifer Thompson', '(555) 456-7891', true, NOW(), NOW()),
(gen_random_uuid(), 'Lisa Wang', 'lisa.wang@email.com', '(555) 567-8901', '1987-09-12', 'Kevin Wang', '(555) 567-8902', true, NOW(), NOW());

-- Display summary of created data
SELECT 
    'Sample Data Population Complete' as status,
    (SELECT COUNT(*) FROM locations WHERE is_active = true) as locations_count,
    (SELECT COUNT(*) FROM treatments WHERE is_active = true) as treatments_count,
    (SELECT COUNT(*) FROM rooms WHERE is_active = true) as rooms_count,
    (SELECT COUNT(*) FROM equipment WHERE is_active = true) as equipment_count,
    (SELECT COUNT(*) FROM client_profiles WHERE is_active = true) as clients_count;
