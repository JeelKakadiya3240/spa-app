-- Insert comprehensive test data for JSO Spa Management System
-- This script will populate all tables with realistic test data matching the actual schema

BEGIN;

-- First, let's ensure we have locations (some might already exist)
INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, is_active) 
VALUES 
  ('JSO Spa Downtown', 'jso-spa-downtown', '123 Main Street', 'Jacksonville', 'FL', '32202', '(904) 555-0101', 'downtown@jsospa.com', true),
  ('JSO Spa Beaches', 'jso-spa-beaches', '456 Ocean Boulevard', 'Jacksonville Beach', 'FL', '32250', '(904) 555-0102', 'beaches@jsospa.com', true),
  ('JSO Spa Southside', 'jso-spa-southside', '789 Southside Drive', 'Jacksonville', 'FL', '32207', '(904) 555-0103', 'southside@jsospa.com', true),
  ('JSO Spa Riverside', 'jso-spa-riverside', '321 Park Street', 'Jacksonville', 'FL', '32204', '(904) 555-0104', 'riverside@jsospa.com', true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  address = EXCLUDED.address,
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  updated_at = NOW();

-- Insert comprehensive client profiles data using the correct schema
INSERT INTO client_profiles (
  email, phone, first_name, last_name, full_name, membership_number, qr_code, 
  date_of_birth, total_visits, is_active, last_visit, created_at, updated_at
) VALUES 
  (
    'sarah.johnson@email.com', '(555) 123-4567', 'Sarah', 'Johnson', 'Sarah Johnson',
    'MEM001', 'QR001', '1985-03-15',
    12, true, NOW() - INTERVAL '5 days',
    NOW() - INTERVAL '30 days', NOW() - INTERVAL '5 days'
  ),
  (
    'mike.chen@email.com', '(555) 234-5678', 'Mike', 'Chen', 'Mike Chen',
    'MEM002', 'QR002', '1990-07-22',
    8, true, NOW() - INTERVAL '3 days',
    NOW() - INTERVAL '25 days', NOW() - INTERVAL '3 days'
  ),
  (
    'emma.davis@email.com', '(555) 345-6789', 'Emma', 'Davis', 'Emma Davis',
    'MEM003', 'QR003', '1988-11-30',
    25, true, NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '45 days', NOW() - INTERVAL '2 days'
  ),
  (
    'alex.wilson@email.com', '(555) 456-7890', 'Alex', 'Wilson', 'Alex Wilson',
    'MEM004', 'QR004', '1992-05-18',
    3, false, NOW() - INTERVAL '45 days',
    NOW() - INTERVAL '60 days', NOW() - INTERVAL '15 days'
  ),
  (
    'jessica.brown@email.com', '(555) 567-8901', 'Jessica', 'Brown', 'Jessica Brown',
    'MEM005', 'QR005', '1987-09-12',
    15, true, NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '20 days', NOW() - INTERVAL '1 day'
  ),
  (
    'david.martinez@email.com', '(555) 678-9012', 'David', 'Martinez', 'David Martinez',
    'MEM006', 'QR006', '1983-12-08',
    6, true, NOW() - INTERVAL '10 days',
    NOW() - INTERVAL '40 days', NOW() - INTERVAL '10 days'
  ),
  (
    'jennifer.garcia@email.com', '(555) 789-0123', 'Jennifer', 'Garcia', 'Jennifer Garcia',
    'MEM007', 'QR007', '1991-04-25',
    9, true, NOW() - INTERVAL '7 days',
    NOW() - INTERVAL '35 days', NOW() - INTERVAL '7 days'
  ),
  (
    'robert.taylor@email.com', '(555) 890-1234', 'Robert', 'Taylor', 'Robert Taylor',
    'MEM008', 'QR008', '1979-08-14',
    18, true, NOW() - INTERVAL '4 days',
    NOW() - INTERVAL '90 days', NOW() - INTERVAL '4 days'
  )
ON CONFLICT (email) DO UPDATE SET
  phone = EXCLUDED.phone,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  full_name = EXCLUDED.full_name,
  total_visits = EXCLUDED.total_visits,
  last_visit = EXCLUDED.last_visit,
  updated_at = NOW();

-- Get location and client IDs for foreign key references
DO $$
DECLARE
    downtown_id UUID;
    beaches_id UUID;
    southside_id UUID;
    riverside_id UUID;
    sarah_id UUID;
    mike_id UUID;
    emma_id UUID;
    alex_id UUID;
    jessica_id UUID;
    david_id UUID;
    jennifer_id UUID;
    robert_id UUID;
    package_id UUID;
    treatment_id UUID;
    staff_id UUID;
BEGIN
    -- Get location IDs
    SELECT id INTO downtown_id FROM locations WHERE slug = 'jso-spa-downtown';
    SELECT id INTO beaches_id FROM locations WHERE slug = 'jso-spa-beaches';
    SELECT id INTO southside_id FROM locations WHERE slug = 'jso-spa-southside';
    SELECT id INTO riverside_id FROM locations WHERE slug = 'jso-spa-riverside';
    
    -- Get client IDs
    SELECT id INTO sarah_id FROM client_profiles WHERE email = 'sarah.johnson@email.com';
    SELECT id INTO mike_id FROM client_profiles WHERE email = 'mike.chen@email.com';
    SELECT id INTO emma_id FROM client_profiles WHERE email = 'emma.davis@email.com';
    SELECT id INTO alex_id FROM client_profiles WHERE email = 'alex.wilson@email.com';
    SELECT id INTO jessica_id FROM client_profiles WHERE email = 'jessica.brown@email.com';
    SELECT id INTO david_id FROM client_profiles WHERE email = 'david.martinez@email.com';
    SELECT id INTO jennifer_id FROM client_profiles WHERE email = 'jennifer.garcia@email.com';
    SELECT id INTO robert_id FROM client_profiles WHERE email = 'robert.taylor@email.com';

    -- Get a package ID (or create a basic one if none exists)
    SELECT id INTO package_id FROM packages LIMIT 1;
    
    IF package_id IS NULL THEN
        INSERT INTO packages (name, description, price, sessions, is_active)
        VALUES ('Basic Wellness Package', 'Essential treatments for wellness', 599.99, 6, true)
        RETURNING id INTO package_id;
    END IF;

    -- Get treatment and staff IDs (use existing ones)
    SELECT id INTO treatment_id FROM treatments WHERE is_active = true ORDER BY name LIMIT 1;
    SELECT id INTO staff_id FROM user_profiles WHERE role IN ('aesthetician', 'admin') AND is_active = true LIMIT 1;

    -- Insert client packages using the correct schema
    INSERT INTO client_packages (
        client_id, package_id, sessions_total, sessions_used, amount_paid, 
        purchase_date, expiry_date, is_active
    ) VALUES 
        -- Sarah's packages
        (sarah_id, package_id, 10, 4, 899.99, 
         NOW() - INTERVAL '15 days', NOW() + INTERVAL '165 days', true),
        
        -- Mike's packages
        (mike_id, package_id, 8, 3, 1299.99, 
         NOW() - INTERVAL '20 days', NOW() + INTERVAL '220 days', true),
        
        -- Emma's packages (VIP client with multiple packages)
        (emma_id, package_id, 15, 8, 2499.99, 
         NOW() - INTERVAL '60 days', NOW() + INTERVAL '300 days', true),
        
        -- Jessica's packages
        (jessica_id, package_id, 4, 2, 399.99, 
         NOW() - INTERVAL '30 days', NOW() + INTERVAL '60 days', true),
        
        -- David's packages (Corporate)
        (david_id, package_id, 6, 2, 699.99, 
         NOW() - INTERVAL '25 days', NOW() + INTERVAL '155 days', true),
        
        -- Jennifer's packages
        (jennifer_id, package_id, 8, 5, 799.99, 
         NOW() - INTERVAL '35 days', NOW() + INTERVAL '145 days', true),
        
        -- Robert's packages (Long-term client)
        (robert_id, package_id, 12, 4, 1199.99, 
         NOW() - INTERVAL '45 days', NOW() + INTERVAL '315 days', true)
    ON CONFLICT DO NOTHING;

    -- Insert appointment data using the correct schema (only if we have staff)
    IF staff_id IS NOT NULL AND treatment_id IS NOT NULL THEN
        INSERT INTO client_appointments (
            client_id, location_id, treatment_id, appointment_date, duration,
            status, notes, staff_id
        ) VALUES 
            -- Sarah's appointments
            (sarah_id, downtown_id, treatment_id, NOW() - INTERVAL '5 days', 90,
             'completed', 'Deep cleansing facial completed. Client very satisfied with results.', staff_id),
            
            (sarah_id, downtown_id, treatment_id, NOW() + INTERVAL '10 days', 60,
             'scheduled', 'Relaxation massage scheduled. Client requested same therapist.', staff_id),
            
            -- Mike's appointments
            (mike_id, beaches_id, treatment_id, NOW() - INTERVAL '3 days', 45,
             'completed', 'Laser hair removal - legs. Session 3 of 8. Good progress.', staff_id),
            
            (mike_id, beaches_id, treatment_id, NOW() + INTERVAL '14 days', 45,
             'scheduled', 'Laser hair removal - legs. Session 4 of 8.', staff_id),
            
            -- Emma's appointments (VIP client)
            (emma_id, downtown_id, treatment_id, NOW() - INTERVAL '2 days', 120,
             'completed', 'VIP Diamond Facial completed. Premium treatment with latest technology.', staff_id),
            
            (emma_id, downtown_id, treatment_id, NOW() + INTERVAL '18 days', 90,
             'scheduled', 'Advanced chemical peel scheduled. VIP package session.', staff_id),
            
            -- Jessica's appointments
            (jessica_id, downtown_id, treatment_id, NOW() - INTERVAL '1 day', 60,
             'completed', 'Monthly maintenance facial completed. Regular monthly appointment.', staff_id),
            
            (jessica_id, downtown_id, treatment_id, NOW() + INTERVAL '29 days', 60,
             'scheduled', 'Monthly maintenance facial scheduled.', staff_id),
            
            -- David's appointments
            (david_id, southside_id, treatment_id, NOW() - INTERVAL '10 days', 60,
             'completed', 'Stress relief massage completed. Corporate wellness session.', staff_id),
            
            -- Jennifer's appointments
            (jennifer_id, beaches_id, treatment_id, NOW() - INTERVAL '7 days', 75,
             'completed', 'Anti-aging facial completed. Client interested in advanced treatments.', staff_id),
            
            -- Robert's appointments
            (robert_id, riverside_id, treatment_id, NOW() - INTERVAL '4 days', 90,
             'completed', 'Comprehensive wellness massage completed. Long-term client maintenance.', staff_id)
        ON CONFLICT DO NOTHING;
    END IF;

END $$;

COMMIT;

-- Display summary of inserted data
SELECT 'CLIENT PROFILES' as table_name, COUNT(*) as record_count FROM client_profiles WHERE email LIKE '%@email.com'
UNION ALL
SELECT 'CLIENT PACKAGES' as table_name, COUNT(*) as record_count FROM client_packages
UNION ALL
SELECT 'CLIENT APPOINTMENTS' as table_name, COUNT(*) as record_count FROM client_appointments
UNION ALL
SELECT 'LOCATIONS' as table_name, COUNT(*) as record_count FROM locations WHERE slug LIKE 'jso-spa-%'
ORDER BY table_name;

-- Show sample client data for verification
SELECT 
    'SAMPLE CLIENT DATA' as section,
    full_name,
    email,
    membership_number,
    total_visits,
    is_active,
    last_visit
FROM client_profiles 
WHERE email LIKE '%@email.com'
ORDER BY created_at;
