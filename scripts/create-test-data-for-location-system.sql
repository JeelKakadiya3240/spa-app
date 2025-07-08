-- Create test data for location system testing
-- This script creates sample locations, users, treatments, and assignments

-- First, let's create some test locations if they don't exist
DO $$
BEGIN
    -- Insert Downtown Spa if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'downtown-spa') THEN
        INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at)
        VALUES (
            gen_random_uuid(),
            'Downtown Spa',
            'downtown-spa',
            '123 Main Street',
            'Downtown',
            'CA',
            '90210',
            '(555) 123-4567',
            'downtown@jsospa.com',
            true,
            NOW(),
            NOW()
        );
    END IF;

    -- Insert Westside Wellness if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'westside-wellness') THEN
        INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at)
        VALUES (
            gen_random_uuid(),
            'Westside Wellness',
            'westside-wellness',
            '456 Oak Avenue',
            'Westside',
            'CA',
            '90211',
            '(555) 234-5678',
            'westside@jsospa.com',
            true,
            NOW(),
            NOW()
        );
    END IF;

    -- Insert Eastside Retreat if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM locations WHERE slug = 'eastside-retreat') THEN
        INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, is_active, created_at, updated_at)
        VALUES (
            gen_random_uuid(),
            'Eastside Retreat',
            'eastside-retreat',
            '789 Pine Boulevard',
            'Eastside',
            'CA',
            '90212',
            '(555) 345-6789',
            'eastside@jsospa.com',
            false,
            NOW(),
            NOW()
        );
    END IF;
END $$;

-- Create some test treatment categories if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Massage Therapy') THEN
        INSERT INTO treatment_categories (id, name, color, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Massage Therapy', '#10B981', NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Facial Treatments') THEN
        INSERT INTO treatment_categories (id, name, color, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Facial Treatments', '#3B82F6', NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Body Treatments') THEN
        INSERT INTO treatment_categories (id, name, color, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Body Treatments', '#8B5CF6', NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatment_categories WHERE name = 'Wellness Services') THEN
        INSERT INTO treatment_categories (id, name, color, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Wellness Services', '#F59E0B', NOW(), NOW());
    END IF;
END $$;

-- Create some test treatments if they don't exist
DO $$
DECLARE
    massage_category_id UUID;
    facial_category_id UUID;
    body_category_id UUID;
    wellness_category_id UUID;
BEGIN
    -- Get category IDs
    SELECT id INTO massage_category_id FROM treatment_categories WHERE name = 'Massage Therapy' LIMIT 1;
    SELECT id INTO facial_category_id FROM treatment_categories WHERE name = 'Facial Treatments' LIMIT 1;
    SELECT id INTO body_category_id FROM treatment_categories WHERE name = 'Body Treatments' LIMIT 1;
    SELECT id INTO wellness_category_id FROM treatment_categories WHERE name = 'Wellness Services' LIMIT 1;

    -- Insert treatments if they don't exist
    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Swedish Massage') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Swedish Massage', 'Relaxing full-body massage', 120.00, 60, massage_category_id, true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Deep Tissue Massage') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Deep Tissue Massage', 'Therapeutic deep tissue work', 140.00, 75, massage_category_id, true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Hot Stone Massage') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Hot Stone Massage', 'Massage with heated stones', 160.00, 90, massage_category_id, true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Classic Facial') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Classic Facial', 'Cleansing and moisturizing facial', 80.00, 45, facial_category_id, true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Anti-Aging Facial') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Anti-Aging Facial', 'Advanced anti-aging treatment', 120.00, 60, facial_category_id, true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Body Wrap') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Body Wrap', 'Detoxifying body treatment', 100.00, 60, body_category_id, true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Salt Scrub') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Salt Scrub', 'Exfoliating body scrub', 90.00, 45, body_category_id, true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM treatments WHERE name = 'Aromatherapy Session') THEN
        INSERT INTO treatments (id, name, description, base_price, duration, category_id, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Aromatherapy Session', 'Essential oil therapy', 70.00, 30, wellness_category_id, true, NOW(), NOW());
    END IF;
END $$;

-- Create some test user profiles if they don't exist
-- Note: These would normally be created through the auth system
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE email = 'therapist1@jsospa.com') THEN
        INSERT INTO user_profiles (id, email, first_name, last_name, full_name, role, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'therapist1@jsospa.com', 'Sarah', 'Johnson', 'Sarah Johnson', 'aesthetician', true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE email = 'therapist2@jsospa.com') THEN
        INSERT INTO user_profiles (id, email, first_name, last_name, full_name, role, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'therapist2@jsospa.com', 'Mike', 'Chen', 'Mike Chen', 'aesthetician', true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE email = 'manager1@jsospa.com') THEN
        INSERT INTO user_profiles (id, email, first_name, last_name, full_name, role, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'manager1@jsospa.com', 'Lisa', 'Rodriguez', 'Lisa Rodriguez', 'office', true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE email = 'receptionist1@jsospa.com') THEN
        INSERT INTO user_profiles (id, email, first_name, last_name, full_name, role, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'receptionist1@jsospa.com', 'Emma', 'Wilson', 'Emma Wilson', 'consultant', true, NOW(), NOW());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE email = 'admin1@jsospa.com') THEN
        INSERT INTO user_profiles (id, email, first_name, last_name, full_name, role, view_all_locations, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'admin1@jsospa.com', 'David', 'Kim', 'David Kim', 'admin', true, true, NOW(), NOW());
    END IF;
END $$;

-- Assign some users to locations
DO $$
DECLARE
    downtown_location_id UUID;
    westside_location_id UUID;
    user_id UUID;
BEGIN
    -- Get location IDs
    SELECT id INTO downtown_location_id FROM locations WHERE slug = 'downtown-spa' LIMIT 1;
    SELECT id INTO westside_location_id FROM locations WHERE slug = 'westside-wellness' LIMIT 1;

    -- Assign therapist1 to downtown
    SELECT id INTO user_id FROM user_profiles WHERE email = 'therapist1@jsospa.com' LIMIT 1;
    IF user_id IS NOT NULL AND downtown_location_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM user_location_assignments WHERE user_id = user_id AND location_id = downtown_location_id) THEN
            INSERT INTO user_location_assignments (id, user_id, location_id, is_active, created_at, updated_at)
            VALUES (gen_random_uuid(), user_id, downtown_location_id, true, NOW(), NOW());
        END IF;
    END IF;

    -- Assign therapist2 to westside
    SELECT id INTO user_id FROM user_profiles WHERE email = 'therapist2@jsospa.com' LIMIT 1;
    IF user_id IS NOT NULL AND westside_location_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM user_location_assignments WHERE user_id = user_id AND location_id = westside_location_id) THEN
            INSERT INTO user_location_assignments (id, user_id, location_id, is_active, created_at, updated_at)
            VALUES (gen_random_uuid(), user_id, westside_location_id, true, NOW(), NOW());
        END IF;
    END IF;

    -- Assign manager to both locations
    SELECT id INTO user_id FROM user_profiles WHERE email = 'manager1@jsospa.com' LIMIT 1;
    IF user_id IS NOT NULL THEN
        IF downtown_location_id IS NOT NULL THEN
            IF NOT EXISTS (SELECT 1 FROM user_location_assignments WHERE user_id = user_id AND location_id = downtown_location_id) THEN
                INSERT INTO user_location_assignments (id, user_id, location_id, is_active, created_at, updated_at)
                VALUES (gen_random_uuid(), user_id, downtown_location_id, true, NOW(), NOW());
            END IF;
        END IF;
        IF westside_location_id IS NOT NULL THEN
            IF NOT EXISTS (SELECT 1 FROM user_location_assignments WHERE user_id = user_id AND location_id = westside_location_id) THEN
                INSERT INTO user_location_assignments (id, user_id, location_id, is_active, created_at, updated_at)
                VALUES (gen_random_uuid(), user_id, westside_location_id, true, NOW(), NOW());
            END IF;
        END IF;
    END IF;

    -- Assign receptionist to downtown
    SELECT id INTO user_id FROM user_profiles WHERE email = 'receptionist1@jsospa.com' LIMIT 1;
    IF user_id IS NOT NULL AND downtown_location_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM user_location_assignments WHERE user_id = user_id AND location_id = downtown_location_id) THEN
            INSERT INTO user_location_assignments (id, user_id, location_id, is_active, created_at, updated_at)
            VALUES (gen_random_uuid(), user_id, downtown_location_id, true, NOW(), NOW());
        END IF;
    END IF;
END $$;

-- Assign some treatments to locations
DO $$
DECLARE
    downtown_location_id UUID;
    westside_location_id UUID;
    treatment_id UUID;
BEGIN
    -- Get location IDs
    SELECT id INTO downtown_location_id FROM locations WHERE slug = 'downtown-spa' LIMIT 1;
    SELECT id INTO westside_location_id FROM locations WHERE slug = 'westside-wellness' LIMIT 1;

    -- Assign Swedish Massage to downtown
    SELECT id INTO treatment_id FROM treatments WHERE name = 'Swedish Massage' LIMIT 1;
    IF treatment_id IS NOT NULL AND downtown_location_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = downtown_location_id AND treatment_id = treatment_id) THEN
            INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
            VALUES (gen_random_uuid(), downtown_location_id, treatment_id, true, 0, NOW(), NOW());
        END IF;
    END IF;

    -- Assign Deep Tissue Massage to downtown with price adjustment
    SELECT id INTO treatment_id FROM treatments WHERE name = 'Deep Tissue Massage' LIMIT 1;
    IF treatment_id IS NOT NULL AND downtown_location_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = downtown_location_id AND treatment_id = treatment_id) THEN
            INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
            VALUES (gen_random_uuid(), downtown_location_id, treatment_id, true, 10, NOW(), NOW());
        END IF;
    END IF;

    -- Assign Classic Facial to both locations
    SELECT id INTO treatment_id FROM treatments WHERE name = 'Classic Facial' LIMIT 1;
    IF treatment_id IS NOT NULL THEN
        IF downtown_location_id IS NOT NULL THEN
            IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = downtown_location_id AND treatment_id = treatment_id) THEN
                INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
                VALUES (gen_random_uuid(), downtown_location_id, treatment_id, true, 0, NOW(), NOW());
            END IF;
        END IF;
        IF westside_location_id IS NOT NULL THEN
            IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = westside_location_id AND treatment_id = treatment_id) THEN
                INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
                VALUES (gen_random_uuid(), westside_location_id, treatment_id, true, -5, NOW(), NOW());
            END IF;
        END IF;
    END IF;

    -- Assign Hot Stone Massage to westside only
    SELECT id INTO treatment_id FROM treatments WHERE name = 'Hot Stone Massage' LIMIT 1;
    IF treatment_id IS NOT NULL AND westside_location_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = westside_location_id AND treatment_id = treatment_id) THEN
            INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
            VALUES (gen_random_uuid(), westside_location_id, treatment_id, true, 15, NOW(), NOW());
        END IF;
    END IF;

    -- Assign Anti-Aging Facial to both locations
    SELECT id INTO treatment_id FROM treatments WHERE name = 'Anti-Aging Facial' LIMIT 1;
    IF treatment_id IS NOT NULL THEN
        IF downtown_location_id IS NOT NULL THEN
            IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = downtown_location_id AND treatment_id = treatment_id) THEN
                INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
                VALUES (gen_random_uuid(), downtown_location_id, treatment_id, true, 5, NOW(), NOW());
            END IF;
        END IF;
        IF westside_location_id IS NOT NULL THEN
            IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = westside_location_id AND treatment_id = treatment_id) THEN
                INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
                VALUES (gen_random_uuid(), westside_location_id, treatment_id, true, 0, NOW(), NOW());
            END IF;
        END IF;
    END IF;

    -- Assign Body Wrap to westside
    SELECT id INTO treatment_id FROM treatments WHERE name = 'Body Wrap' LIMIT 1;
    IF treatment_id IS NOT NULL AND westside_location_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM location_treatments WHERE location_id = westside_location_id AND treatment_id = treatment_id) THEN
            INSERT INTO location_treatments (id, location_id, treatment_id, is_active, price_adjustment, created_at, updated_at)
            VALUES (gen_random_uuid(), westside_location_id, treatment_id, true, 0, NOW(), NOW());
        END IF;
    END IF;
END $$;

-- Display summary of created test data
SELECT 
    'Test Data Creation Summary' as summary,
    (SELECT COUNT(*) FROM locations WHERE name LIKE '%Spa' OR name LIKE '%Wellness' OR name LIKE '%Retreat') as test_locations_created,
    (SELECT COUNT(*) FROM treatment_categories) as categories_created,
    (SELECT COUNT(*) FROM treatments) as treatments_created,
    (SELECT COUNT(*) FROM user_profiles WHERE email LIKE '%@jsospa.com') as test_users_created,
    (SELECT COUNT(*) FROM user_location_assignments) as staff_assignments_created,
    (SELECT COUNT(*) FROM location_treatments) as treatment_assignments_created;

-- Show the test locations
SELECT 
    'Test Locations' as info,
    name,
    slug,
    city,
    is_active
FROM locations 
WHERE name LIKE '%Spa' OR name LIKE '%Wellness' OR name LIKE '%Retreat'
ORDER BY name;

-- Show test users
SELECT 
    'Test Users' as info,
    full_name,
    email,
    role,
    is_active
FROM user_profiles 
WHERE email LIKE '%@jsospa.com'
ORDER BY role, full_name;

-- Show staff assignments
SELECT 
    'Staff Assignments' as info,
    up.full_name,
    up.role,
    l.name as location_name,
    ula.is_active
FROM user_location_assignments ula
JOIN user_profiles up ON ula.user_id = up.id
JOIN locations l ON ula.location_id = l.id
WHERE up.email LIKE '%@jsospa.com'
ORDER BY l.name, up.full_name;

-- Show treatment assignments
SELECT 
    'Treatment Assignments' as info,
    l.name as location_name,
    t.name as treatment_name,
    lt.is_active,
    t.base_price,
    lt.price_adjustment,
    (t.base_price + COALESCE(lt.price_adjustment, 0)) as final_price
FROM location_treatments lt
JOIN locations l ON lt.location_id = l.id
JOIN treatments t ON lt.treatment_id = t.id
WHERE l.name LIKE '%Spa' OR l.name LIKE '%Wellness' OR l.name LIKE '%Retreat'
ORDER BY l.name, t.name;
