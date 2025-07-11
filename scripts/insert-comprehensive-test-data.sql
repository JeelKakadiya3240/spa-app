-- Insert comprehensive test data for JSO Spa Management System
-- This script will populate all tables with realistic test data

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

-- Insert comprehensive client profiles data
INSERT INTO client_profiles (
  email, phone, first_name, last_name, full_name, membership_number, qr_code, 
  date_of_birth, emergency_contact_name, emergency_contact_phone, 
  total_visits, is_active, notes, created_at, updated_at
) VALUES 
  (
    'sarah.johnson@email.com', '(555) 123-4567', 'Sarah', 'Johnson', 'Sarah Johnson',
    'MEM001', 'QR001', '1985-03-15',
    'John Johnson', '(555) 987-6543', 12, true,
    'VIP client with premium package preferences. Sensitive skin - use gentle products only. Prefers morning appointments.',
    NOW() - INTERVAL '30 days', NOW() - INTERVAL '5 days'
  ),
  (
    'mike.chen@email.com', '(555) 234-5678', 'Mike', 'Chen', 'Mike Chen',
    'MEM002', 'QR002', '1990-07-22',
    'Lisa Chen', '(555) 876-5432', 8, true,
    'Allergic to certain products - check treatment notes before each session. Prefers male therapists when available.',
    NOW() - INTERVAL '25 days', NOW() - INTERVAL '3 days'
  ),
  (
    'emma.davis@email.com', '(555) 345-6789', 'Emma', 'Davis', 'Emma Davis',
    'MEM003', 'QR003', '1988-11-30',
    'David Davis', '(555) 765-4321', 25, true,
    'VIP client - premium packages. Prefers advanced treatments and latest technology. Regular monthly maintenance schedule.',
    NOW() - INTERVAL '45 days', NOW() - INTERVAL '2 days'
  ),
  (
    'alex.wilson@email.com', '(555) 456-7890', 'Alex', 'Wilson', 'Alex Wilson',
    'MEM004', 'QR004', '1992-05-18',
    'Sam Wilson', '(555) 654-3210', 3, false,
    'Account suspended - payment issues. Contact billing department before reactivation. Had good results with laser treatments.',
    NOW() - INTERVAL '60 days', NOW() - INTERVAL '15 days'
  ),
  (
    'jessica.brown@email.com', '(555) 567-8901', 'Jessica', 'Brown', 'Jessica Brown',
    'MEM005', 'QR005', '1987-09-12',
    'Tom Brown', '(555) 543-2109', 15, true,
    'Regular monthly appointments. Prefers consistent scheduling and same staff member. Excellent client referral source.',
    NOW() - INTERVAL '20 days', NOW() - INTERVAL '1 day'
  ),
  (
    'david.martinez@email.com', '(555) 678-9012', 'David', 'Martinez', 'David Martinez',
    'MEM006', 'QR006', '1983-12-08',
    'Maria Martinez', '(555) 432-1098', 6, true,
    'Corporate client - company wellness program. Prefers afternoon appointments. Interested in stress relief treatments.',
    NOW() - INTERVAL '40 days', NOW() - INTERVAL '10 days'
  ),
  (
    'jennifer.garcia@email.com', '(555) 789-0123', 'Jennifer', 'Garcia', 'Jennifer Garcia',
    'MEM007', 'QR007', '1991-04-25',
    'Carlos Garcia', '(555) 321-0987', 9, true,
    'Prefers weekend appointments. Interested in anti-aging treatments. Regular package purchaser.',
    NOW() - INTERVAL '35 days', NOW() - INTERVAL '7 days'
  ),
  (
    'robert.taylor@email.com', '(555) 890-1234', 'Robert', 'Taylor', 'Robert Taylor',
    'MEM008', 'QR008', '1979-08-14',
    'Susan Taylor', '(555) 210-9876', 18, true,
    'Long-term client with multiple package history. Prefers consistent staff. Excellent treatment compliance.',
    NOW() - INTERVAL '90 days', NOW() - INTERVAL '4 days'
  )
ON CONFLICT (email) DO UPDATE SET
  phone = EXCLUDED.phone,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  full_name = EXCLUDED.full_name,
  total_visits = EXCLUDED.total_visits,
  notes = EXCLUDED.notes,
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

    -- Insert package sessions data
    INSERT INTO package_sessions (
        client_id, package_id, location_id, total_paid, sessions_remaining, 
        total_sessions, purchased_at, expires_at, status, payment_method, 
        payment_reference, notes
    ) VALUES 
        -- Sarah's packages
        (sarah_id, (SELECT id FROM packages WHERE name ILIKE '%Glow Starter%' LIMIT 1), downtown_id, 
         899.99, 6, 10, NOW() - INTERVAL '15 days', NOW() + INTERVAL '165 days', 
         'active', 'Credit Card', 'CC-2024-001', 'Wellness Essentials Package - VIP client discount applied'),
        
        (sarah_id, (SELECT id FROM packages WHERE name ILIKE '%Ultimate Renewal%' LIMIT 1), downtown_id, 
         599.99, 0, 6, NOW() - INTERVAL '90 days', NOW() + INTERVAL '90 days', 
         'completed', 'Credit Card', 'CC-2023-156', 'Premium Facial Series - Completed successfully'),
        
        -- Mike's packages
        (mike_id, (SELECT id FROM packages WHERE name ILIKE '%Ultimate Renewal%' LIMIT 1), beaches_id, 
         1299.99, 5, 8, NOW() - INTERVAL '20 days', NOW() + INTERVAL '220 days', 
         'active', 'Credit Card', 'CC-2024-045', 'Laser Hair Removal Package - 8 sessions'),
        
        -- Emma's packages (VIP client with multiple packages)
        (emma_id, (SELECT id FROM packages WHERE name ILIKE '%Ultimate Renewal%' LIMIT 1), downtown_id, 
         2499.99, 7, 15, NOW() - INTERVAL '60 days', NOW() + INTERVAL '300 days', 
         'active', 'Credit Card', 'CC-2023-289', 'VIP Ultimate Experience Package'),
        
        (emma_id, (SELECT id FROM packages WHERE name ILIKE '%Glow Starter%' LIMIT 1), downtown_id, 
         1899.99, 0, 12, NOW() - INTERVAL '180 days', NOW() - INTERVAL '30 days', 
         'expired', 'Credit Card', 'CC-2023-156', 'Advanced Anti-Aging Series - Expired'),
        
        -- Jessica's packages
        (jessica_id, (SELECT id FROM packages WHERE name ILIKE '%Monthly Maintenance%' LIMIT 1), downtown_id, 
         399.99, 2, 4, NOW() - INTERVAL '30 days', NOW() + INTERVAL '60 days', 
         'active', 'Credit Card', 'CC-2024-012', 'Monthly Maintenance Package'),
        
        -- David's packages (Corporate)
        (david_id, (SELECT id FROM packages WHERE name ILIKE '%Glow Starter%' LIMIT 1), southside_id, 
         699.99, 4, 6, NOW() - INTERVAL '25 days', NOW() + INTERVAL '155 days', 
         'active', 'Corporate Account', 'CORP-2023-078', 'Corporate Wellness Package'),
        
        -- Jennifer's packages
        (jennifer_id, (SELECT id FROM packages WHERE name ILIKE '%Ultimate Renewal%' LIMIT 1), beaches_id, 
         799.99, 3, 8, NOW() - INTERVAL '35 days', NOW() + INTERVAL '145 days', 
         'active', 'Credit Card', 'CC-2024-067', 'Anti-Aging Package Series'),
        
        -- Robert's packages (Long-term client)
        (robert_id, (SELECT id FROM packages WHERE name ILIKE '%Ultimate Renewal%' LIMIT 1), riverside_id, 
         1199.99, 8, 12, NOW() - INTERVAL '45 days', NOW() + INTERVAL '315 days', 
         'active', 'Credit Card', 'CC-2023-234', 'Comprehensive Wellness Package'),
        
        (robert_id, (SELECT id FROM packages WHERE name ILIKE '%Monthly Maintenance%' LIMIT 1), riverside_id, 
         299.99, 1, 3, NOW() - INTERVAL '90 days', NOW() + INTERVAL '30 days', 
         'active', 'Credit Card', 'CC-2023-189', 'Maintenance Add-on Package')
    ON CONFLICT DO NOTHING;

END $$;

-- Insert appointments data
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
    facial_treatment_id UUID;
    massage_treatment_id UUID;
    laser_treatment_id UUID;
    peel_treatment_id UUID;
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
    
    -- Get treatment IDs
    SELECT id INTO facial_treatment_id FROM treatments WHERE name ILIKE '%facial%' LIMIT 1;
    SELECT id INTO massage_treatment_id FROM treatments WHERE name ILIKE '%massage%' LIMIT 1;
    SELECT id INTO laser_treatment_id FROM treatments WHERE name ILIKE '%laser%' LIMIT 1;
    SELECT id INTO peel_treatment_id FROM treatments WHERE name ILIKE '%peel%' LIMIT 1;
    
    -- If we don't have specific treatments, get any available treatments
    IF facial_treatment_id IS NULL THEN
        SELECT id INTO facial_treatment_id FROM treatments WHERE is_active = true ORDER BY name LIMIT 1;
    END IF;
    
    -- Create appointments table if it doesn't exist
    CREATE TABLE IF NOT EXISTS appointments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        client_id UUID REFERENCES client_profiles(id),
        location_id UUID REFERENCES locations(id),
        treatment_id UUID REFERENCES treatments(id),
        appointment_date TIMESTAMP WITH TIME ZONE NOT NULL,
        duration_minutes INTEGER DEFAULT 60,
        status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show')),
        staff_name VARCHAR(100),
        amount_charged DECIMAL(10,2) DEFAULT 0.00,
        payment_method VARCHAR(50),
        notes TEXT,
        package_session_used BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Insert appointment data
    INSERT INTO appointments (
        client_id, location_id, treatment_id, appointment_date, duration_minutes,
        status, staff_name, amount_charged, payment_method, notes, package_session_used
    ) VALUES 
        -- Sarah's appointments
        (sarah_id, downtown_id, facial_treatment_id, NOW() - INTERVAL '5 days', 90,
         'completed', 'Maria Rodriguez', 0.00, 'Package Session', 
         'Deep cleansing facial completed. Client very satisfied with results. Recommended follow-up in 4 weeks. Used gentle products due to sensitive skin.',
         true),
        
        (sarah_id, downtown_id, massage_treatment_id, NOW() + INTERVAL '10 days', 60,
         'scheduled', 'James Wilson', 0.00, 'Package Session',
         'Relaxation massage scheduled. Client requested same therapist as last time. Prefers medium pressure.',
         false),
        
        (sarah_id, downtown_id, facial_treatment_id, NOW() - INTERVAL '30 days', 75,
         'completed', 'Sarah Kim', 0.00, 'Package Session',
         'Hydrating facial - first session of wellness package. Client loved the experience. Skin responded well to treatment.',
         true),
        
        -- Mike's appointments
        (mike_id, beaches_id, laser_treatment_id, NOW() - INTERVAL '3 days', 45,
         'completed', 'Dr. Amanda Chen', 0.00, 'Package Session',
         'Laser hair removal - legs. Session 3 of 8. Good progress, minimal discomfort. Client tolerating treatment well.',
         true),
        
        (mike_id, beaches_id, laser_treatment_id, NOW() + INTERVAL '14 days', 45,
         'scheduled', 'Dr. Amanda Chen', 0.00, 'Package Session',
         'Laser hair removal - legs. Session 4 of 8. Continue with same settings. Client prefers afternoon appointments.',
         false),
        
        -- Emma's appointments (VIP client)
        (emma_id, downtown_id, facial_treatment_id, NOW() - INTERVAL '2 days', 120,
         'completed', 'Isabella Martinez', 0.00, 'Package Session',
         'VIP Diamond Facial completed. Premium treatment with latest technology. Excellent results. Client very pleased with VIP experience.',
         true),
        
        (emma_id, downtown_id, peel_treatment_id, NOW() + INTERVAL '18 days', 90,
         'scheduled', 'Dr. Michael Thompson', 0.00, 'Package Session',
         'Advanced chemical peel scheduled. VIP package session. Use premium products. Client interested in anti-aging benefits.',
         false),
        
        -- Alex's appointments (suspended account)
        (alex_id, beaches_id, facial_treatment_id, NOW() - INTERVAL '45 days', 60,
         'completed', 'Maria Rodriguez', 85.00, 'Credit Card',
         'Basic facial completed. Last appointment before account suspension. Good treatment results.',
         false),
        
        -- Jessica's appointments (regular maintenance)
        (jessica_id, downtown_id, facial_treatment_id, NOW() - INTERVAL '1 day', 60,
         'completed', 'Sarah Kim', 0.00, 'Package Session',
         'Monthly maintenance facial completed. Regular monthly appointment. Skin looking great. Client very consistent with care routine.',
         true),
        
        (jessica_id, downtown_id, facial_treatment_id, NOW() + INTERVAL '29 days', 60,
         'scheduled', 'Sarah Kim', 0.00, 'Package Session',
         'Monthly maintenance facial scheduled. Regular monthly appointment. Continue with current routine.',
         false),
        
        -- David's appointments (corporate wellness)
        (david_id, southside_id, massage_treatment_id, NOW() - INTERVAL '10 days', 60,
         'completed', 'James Wilson', 0.00, 'Corporate Package',
         'Stress relief massage completed. Corporate wellness session. Client reported high stress levels. Recommended regular sessions.',
         true),
        
        (david_id, southside_id, massage_treatment_id, NOW() + INTERVAL '7 days', 75,
         'scheduled', 'James Wilson', 0.00, 'Corporate Package',
         'Deep tissue massage scheduled. Follow-up corporate wellness session. Focus on neck and shoulder tension.',
         false),
        
        -- Jennifer's appointments
        (jennifer_id, beaches_id, facial_treatment_id, NOW() - INTERVAL '7 days', 75,
         'completed', 'Isabella Martinez', 0.00, 'Package Session',
         'Anti-aging facial completed. Client interested in advanced treatments. Good results with current regimen.',
         true),
        
        (jennifer_id, beaches_id, peel_treatment_id, NOW() + INTERVAL '21 days', 60,
         'scheduled', 'Dr. Amanda Chen', 0.00, 'Package Session',
         'Chemical peel scheduled. Client wants to enhance anti-aging results. Weekend appointment as requested.',
         false),
        
        -- Robert's appointments (long-term client)
        (robert_id, riverside_id, massage_treatment_id, NOW() - INTERVAL '4 days', 90,
         'completed', 'James Wilson', 0.00, 'Package Session',
         'Comprehensive wellness massage completed. Long-term client maintenance session. Excellent treatment compliance.',
         true),
        
        (robert_id, riverside_id, facial_treatment_id, NOW() + INTERVAL '12 days', 75,
         'scheduled', 'Sarah Kim', 0.00, 'Package Session',
         'Maintenance facial scheduled. Consistent treatment schedule. Client prefers same staff member.',
         false),
        
        (robert_id, riverside_id, massage_treatment_id, NOW() - INTERVAL '35 days', 75,
         'completed', 'James Wilson', 0.00, 'Package Session',
         'Previous wellness session. Part of comprehensive package. Client responded well to treatment plan.',
         true)
    ON CONFLICT DO NOTHING;

END $$;

-- Insert user profiles (staff) data if not exists
INSERT INTO user_profiles (
    email, first_name, last_name, full_name, role, is_active, 
    phone, specialties, created_at, updated_at
) VALUES 
    ('maria.rodriguez@jsospa.com', 'Maria', 'Rodriguez', 'Maria Rodriguez', 'aesthetician', true,
     '(904) 555-1001', 'Facials, Skin Analysis, Anti-Aging Treatments', NOW() - INTERVAL '180 days', NOW()),
    
    ('amanda.chen@jsospa.com', 'Dr. Amanda', 'Chen', 'Dr. Amanda Chen', 'medical_director', true,
     '(904) 555-1002', 'Laser Treatments, Medical Aesthetics, Injectables', NOW() - INTERVAL '365 days', NOW()),
    
    ('james.wilson@jsospa.com', 'James', 'Wilson', 'James Wilson', 'massage_therapist', true,
     '(904) 555-1003', 'Deep Tissue Massage, Relaxation Massage, Sports Massage', NOW() - INTERVAL '200 days', NOW()),
    
    ('sarah.kim@jsospa.com', 'Sarah', 'Kim', 'Sarah Kim', 'aesthetician', true,
     '(904) 555-1004', 'Facials, Chemical Peels, Microdermabrasion', NOW() - INTERVAL '120 days', NOW()),
    
    ('isabella.martinez@jsospa.com', 'Isabella', 'Martinez', 'Isabella Martinez', 'vip_specialist', true,
     '(904) 555-1005', 'VIP Services, Premium Treatments, Client Relations', NOW() - INTERVAL '150 days', NOW()),
    
    ('michael.thompson@jsospa.com', 'Dr. Michael', 'Thompson', 'Dr. Michael Thompson', 'dermatologist', true,
     '(904) 555-1006', 'Medical Dermatology, Cosmetic Procedures, Skin Cancer Screening', NOW() - INTERVAL '300 days', NOW())
ON CONFLICT (email) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    specialties = EXCLUDED.specialties,
    updated_at = NOW();

-- Create client sessions table for login functionality
CREATE TABLE IF NOT EXISTS client_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
    access_token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    login_method VARCHAR(20) NOT NULL DEFAULT 'credentials' CHECK (login_method IN ('credentials', 'qr_code')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for client sessions
CREATE INDEX IF NOT EXISTS idx_client_sessions_token ON client_sessions(access_token);
CREATE INDEX IF NOT EXISTS idx_client_sessions_client_id ON client_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_client_sessions_expires ON client_sessions(expires_at);

COMMIT;

-- Display summary of inserted data
SELECT 'CLIENT PROFILES' as table_name, COUNT(*) as record_count FROM client_profiles WHERE email LIKE '%@email.com'
UNION ALL
SELECT 'PACKAGE SESSIONS' as table_name, COUNT(*) as record_count FROM package_sessions
UNION ALL
SELECT 'APPOINTMENTS' as table_name, COUNT(*) as record_count FROM appointments
UNION ALL
SELECT 'USER PROFILES (STAFF)' as table_name, COUNT(*) as record_count FROM user_profiles WHERE email LIKE '%@jsospa.com'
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
    CASE WHEN notes IS NOT NULL THEN 'Has Notes' ELSE 'No Notes' END as notes_status
FROM client_profiles 
WHERE email LIKE '%@email.com'
ORDER BY created_at;
