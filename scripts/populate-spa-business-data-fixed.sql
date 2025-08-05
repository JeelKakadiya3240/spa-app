-- Comprehensive Spa Business Data Population - FIXED VERSION
-- This script populates your database with realistic spa management data

-- ============================================================================
-- 1. LOCATIONS - 3 Spa Locations with Operating Hours
-- ============================================================================

INSERT INTO locations (id, name, slug, address, city, state, zip_code, phone, email, timezone, is_active, created_at, updated_at) VALUES
('loc_001', 'Serenity Spa Downtown', 'serenity-downtown', '123 Main Street', 'Austin', 'TX', '78701', '(512) 555-0101', 'downtown@serenityspa.com', 'America/Chicago', true, NOW(), NOW()),
('loc_002', 'Serenity Spa Westside', 'serenity-westside', '456 Oak Avenue', 'Austin', 'TX', '78746', '(512) 555-0102', 'westside@serenityspa.com', 'America/Chicago', true, NOW(), NOW()),
('loc_003', 'Serenity Spa North', 'serenity-north', '789 Cedar Lane', 'Austin', 'TX', '78758', '(512) 555-0103', 'north@serenityspa.com', 'America/Chicago', true, NOW(), NOW());

-- ============================================================================
-- 2. LOCATION OPERATING HOURS
-- ============================================================================

INSERT INTO location_hours (location_id, day_of_week, open_time, close_time, is_closed, created_at, updated_at) VALUES
-- Downtown Location Hours (Monday = 1, Sunday = 0)
('loc_001', 1, '08:00:00', '20:00:00', false, NOW(), NOW()), -- Monday
('loc_001', 2, '08:00:00', '20:00:00', false, NOW(), NOW()), -- Tuesday
('loc_001', 3, '08:00:00', '20:00:00', false, NOW(), NOW()), -- Wednesday
('loc_001', 4, '08:00:00', '20:00:00', false, NOW(), NOW()), -- Thursday
('loc_001', 5, '08:00:00', '21:00:00', false, NOW(), NOW()), -- Friday (extended)
('loc_001', 6, '09:00:00', '19:00:00', false, NOW(), NOW()), -- Saturday
('loc_001', 0, '10:00:00', '18:00:00', false, NOW(), NOW()), -- Sunday

-- Westside Location Hours (Largest location - extended hours)
('loc_002', 1, '07:00:00', '21:00:00', false, NOW(), NOW()), -- Monday
('loc_002', 2, '07:00:00', '21:00:00', false, NOW(), NOW()), -- Tuesday
('loc_002', 3, '07:00:00', '21:00:00', false, NOW(), NOW()), -- Wednesday
('loc_002', 4, '07:00:00', '21:00:00', false, NOW(), NOW()), -- Thursday
('loc_002', 5, '07:00:00', '22:00:00', false, NOW(), NOW()), -- Friday (latest)
('loc_002', 6, '08:00:00', '20:00:00', false, NOW(), NOW()), -- Saturday
('loc_002', 0, '09:00:00', '19:00:00', false, NOW(), NOW()), -- Sunday

-- North Location Hours (Smaller location - standard hours)
('loc_003', 1, '09:00:00', '19:00:00', false, NOW(), NOW()), -- Monday
('loc_003', 2, '09:00:00', '19:00:00', false, NOW(), NOW()), -- Tuesday
('loc_003', 3, '09:00:00', '19:00:00', false, NOW(), NOW()), -- Wednesday
('loc_003', 4, '09:00:00', '19:00:00', false, NOW(), NOW()), -- Thursday
('loc_003', 5, '09:00:00', '20:00:00', false, NOW(), NOW()), -- Friday
('loc_003', 6, '10:00:00', '18:00:00', false, NOW(), NOW()), -- Saturday
('loc_003', 0, '11:00:00', '17:00:00', false, NOW(), NOW()); -- Sunday

-- ============================================================================
-- 3. TREATMENT CATEGORIES
-- ============================================================================

INSERT INTO treatment_categories (id, name, description, color, is_active, created_at, updated_at) VALUES
('cat_001', 'Facial Treatments', 'Rejuvenating facial services for all skin types', '#E8F5E8', true, NOW(), NOW()),
('cat_002', 'Body Treatments', 'Full body wellness and relaxation services', '#F0E6FF', true, NOW(), NOW()),
('cat_003', 'Massage Therapy', 'Therapeutic and relaxation massage services', '#FFE6E6', true, NOW(), NOW()),
('cat_004', 'Wellness Services', 'Holistic wellness and beauty treatments', '#E6F3FF', true, NOW(), NOW());

-- ============================================================================
-- 4. TREATMENTS - Core Services
-- ============================================================================

INSERT INTO treatments (id, name, description, base_price, duration, treatment_categories, consent_required, consent_text, is_active, created_at, updated_at) VALUES
-- Facial Treatments
('trt_001', 'Classic European Facial', 'Deep cleansing facial with extractions and hydrating mask', 85.00, 60, 'cat_001', false, null, true, NOW(), NOW()),
('trt_002', 'Anti-Aging Facial', 'Advanced anti-aging treatment with peptides and collagen boost', 125.00, 75, 'cat_001', false, null, true, NOW(), NOW()),
('trt_003', 'Acne Treatment Facial', 'Specialized treatment for acne-prone skin with salicylic acid', 95.00, 60, 'cat_001', true, 'This treatment may cause temporary redness and peeling', true, NOW(), NOW()),
('trt_004', 'Hydrating Facial', 'Intensive moisture treatment for dry and sensitive skin', 90.00, 60, 'cat_001', false, null, true, NOW(), NOW()),

-- Body Treatments
('trt_005', 'Full Body Exfoliation', 'Invigorating body scrub with moisturizing treatment', 110.00, 60, 'cat_002', false, null, true, NOW(), NOW()),
('trt_006', 'Detox Body Wrap', 'Purifying clay wrap to eliminate toxins and reduce bloating', 135.00, 90, 'cat_002', true, 'Please inform us of any allergies or medical conditions', true, NOW(), NOW()),
('trt_007', 'Cellulite Treatment', 'Targeted treatment to improve skin texture and circulation', 150.00, 75, 'cat_002', false, null, true, NOW(), NOW()),

-- Massage Therapy
('trt_008', 'Swedish Massage', 'Classic relaxation massage with long, flowing strokes', 95.00, 60, 'cat_003', false, null, true, NOW(), NOW()),
('trt_009', 'Deep Tissue Massage', 'Therapeutic massage targeting muscle tension and knots', 115.00, 60, 'cat_003', true, 'This massage may cause temporary soreness', true, NOW(), NOW()),
('trt_010', 'Hot Stone Massage', 'Relaxing massage using heated volcanic stones', 130.00, 75, 'cat_003', false, null, true, NOW(), NOW()),
('trt_011', 'Prenatal Massage', 'Gentle massage designed for expecting mothers', 105.00, 60, 'cat_003', true, 'Must be past first trimester and have doctor approval', true, NOW(), NOW()),

-- Wellness Services
('trt_012', 'Aromatherapy Session', 'Customized essential oil treatment for relaxation', 75.00, 45, 'cat_004', false, null, true, NOW(), NOW()),
('trt_013', 'Reflexology', 'Therapeutic foot massage targeting pressure points', 85.00, 45, 'cat_004', false, null, true, NOW(), NOW()),
('trt_014', 'Reiki Healing', 'Energy healing session for balance and wellness', 90.00, 60, 'cat_004', false, null, true, NOW(), NOW()),
('trt_015', 'Couples Massage', 'Side-by-side relaxation massage for two people', 220.00, 60, 'cat_003', false, null, true, NOW(), NOW());

-- ============================================================================
-- 5. ROOM TYPES
-- ============================================================================

INSERT INTO room_types (id, name, description, color, icon, is_active, created_at, updated_at) VALUES
('rt_001', 'Treatment Room', 'Standard individual treatment room', '#E8F5E8', 'bed', true, NOW(), NOW()),
('rt_002', 'Couples Suite', 'Spacious room for couples treatments', '#FFE6E6', 'heart', true, NOW(), NOW()),
('rt_003', 'Relaxation Lounge', 'Quiet space for pre/post treatment relaxation', '#E6F3FF', 'armchair', true, NOW(), NOW()),
('rt_004', 'Consultation Room', 'Private room for client consultations', '#FFF3E6', 'clipboard', true, NOW(), NOW());

-- ============================================================================
-- 6. ROOMS - 4-5 per location
-- ============================================================================

-- Downtown Location Rooms
INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at) VALUES
('room_dt_001', 'Tranquil Room 1', 'loc_001', 'rt_001', 1, 'Peaceful treatment room with garden view', true, NOW(), NOW()),
('room_dt_002', 'Tranquil Room 2', 'loc_001', 'rt_001', 1, 'Cozy treatment room with soft lighting', true, NOW(), NOW()),
('room_dt_003', 'Harmony Suite', 'loc_001', 'rt_002', 2, 'Luxury couples treatment suite', true, NOW(), NOW()),
('room_dt_004', 'Zen Lounge', 'loc_001', 'rt_003', 6, 'Relaxation area with comfortable seating', true, NOW(), NOW()),
('room_dt_005', 'Consultation Office', 'loc_001', 'rt_004', 2, 'Private consultation space', true, NOW(), NOW());

-- Westside Location Rooms
INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at) VALUES
('room_ws_001', 'Serenity Room 1', 'loc_002', 'rt_001', 1, 'Modern treatment room with city view', true, NOW(), NOW()),
('room_ws_002', 'Serenity Room 2', 'loc_002', 'rt_001', 1, 'Elegant treatment room with natural light', true, NOW(), NOW()),
('room_ws_003', 'Serenity Room 3', 'loc_002', 'rt_001', 1, 'Spacious treatment room with premium amenities', true, NOW(), NOW()),
('room_ws_004', 'Bliss Suite', 'loc_002', 'rt_002', 2, 'Premium couples treatment suite', true, NOW(), NOW()),
('room_ws_005', 'Wellness Lounge', 'loc_002', 'rt_003', 8, 'Large relaxation area with tea service', true, NOW(), NOW());

-- North Location Rooms
INSERT INTO rooms (id, name, location_id, room_type_id, capacity, description, is_active, created_at, updated_at) VALUES
('room_nt_001', 'Oasis Room 1', 'loc_003', 'rt_001', 1, 'Intimate treatment room with aromatherapy', true, NOW(), NOW()),
('room_nt_002', 'Oasis Room 2', 'loc_003', 'rt_001', 1, 'Bright treatment room with healing crystals', true, NOW(), NOW()),
('room_nt_003', 'Oasis Room 3', 'loc_003', 'rt_001', 1, 'Quiet treatment room perfect for massage', true, NOW(), NOW()),
('room_nt_004', 'Sanctuary Suite', 'loc_003', 'rt_002', 2, 'Romantic couples treatment suite', true, NOW(), NOW());

-- ============================================================================
-- 7. EQUIPMENT
-- ============================================================================

INSERT INTO equipment (id, name, description, is_portable, requires_booking, is_active, created_at, updated_at) VALUES
('eq_001', 'Massage Table', 'Professional adjustable massage table', false, false, true, NOW(), NOW()),
('eq_002', 'Facial Steamer', 'Professional facial steaming equipment', true, false, true, NOW(), NOW()),
('eq_003', 'Hot Stone Warmer', 'Electric warmer for hot stone massage', true, true, true, NOW(), NOW()),
('eq_004', 'Microdermabrasion Machine', 'Advanced skin resurfacing equipment', true, true, true, NOW(), NOW()),
('eq_005', 'Ultrasonic Cleaner', 'Deep pore cleansing device', true, false, true, NOW(), NOW()),
('eq_006', 'LED Light Therapy', 'Anti-aging light therapy device', true, true, true, NOW(), NOW()),
('eq_007', 'Body Wrap Station', 'Complete body treatment setup', false, false, true, NOW(), NOW()),
('eq_008', 'Essential Oil Diffuser', 'Aromatherapy diffusion system', true, false, true, NOW(), NOW());

-- ============================================================================
-- 8. ROOM EQUIPMENT ASSIGNMENTS
-- ============================================================================

-- Standard equipment for all treatment rooms
INSERT INTO room_equipment (room_id, equipment_id, quantity, is_built_in, created_at, updated_at) VALUES
-- Downtown rooms
('room_dt_001', 'eq_001', 1, true, NOW(), NOW()),
('room_dt_001', 'eq_002', 1, false, NOW(), NOW()),
('room_dt_001', 'eq_008', 1, false, NOW(), NOW()),
('room_dt_002', 'eq_001', 1, true, NOW(), NOW()),
('room_dt_002', 'eq_005', 1, false, NOW(), NOW()),
('room_dt_002', 'eq_008', 1, false, NOW(), NOW()),
('room_dt_003', 'eq_001', 2, true, NOW(), NOW()),
('room_dt_003', 'eq_003', 1, false, NOW(), NOW()),
('room_dt_003', 'eq_008', 2, false, NOW(), NOW()),

-- Westside rooms
('room_ws_001', 'eq_001', 1, true, NOW(), NOW()),
('room_ws_001', 'eq_002', 1, false, NOW(), NOW()),
('room_ws_001', 'eq_006', 1, false, NOW(), NOW()),
('room_ws_002', 'eq_001', 1, true, NOW(), NOW()),
('room_ws_002', 'eq_004', 1, false, NOW(), NOW()),
('room_ws_002', 'eq_008', 1, false, NOW(), NOW()),
('room_ws_003', 'eq_001', 1, true, NOW(), NOW()),
('room_ws_003', 'eq_007', 1, true, NOW(), NOW()),
('room_ws_004', 'eq_001', 2, true, NOW(), NOW()),
('room_ws_004', 'eq_003', 1, false, NOW(), NOW()),

-- North rooms
('room_nt_001', 'eq_001', 1, true, NOW(), NOW()),
('room_nt_001', 'eq_002', 1, false, NOW(), NOW()),
('room_nt_002', 'eq_001', 1, true, NOW(), NOW()),
('room_nt_002', 'eq_005', 1, false, NOW(), NOW()),
('room_nt_003', 'eq_001', 1, true, NOW(), NOW()),
('room_nt_003', 'eq_003', 1, false, NOW(), NOW()),
('room_nt_004', 'eq_001', 2, true, NOW(), NOW());

-- ============================================================================
-- 9. LOCATION TREATMENTS - Configure treatments for each location
-- ============================================================================

-- Downtown location treatments (premium pricing)
INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes, created_at, updated_at) VALUES
('loc_001', 'trt_001', true, 10.00, 95.00, 60, NOW(), NOW()),
('loc_001', 'trt_002', true, 15.00, 140.00, 75, NOW(), NOW()),
('loc_001', 'trt_003', true, 10.00, 105.00, 60, NOW(), NOW()),
('loc_001', 'trt_004', true, 10.00, 100.00, 60, NOW(), NOW()),
('loc_001', 'trt_005', true, 15.00, 125.00, 60, NOW(), NOW()),
('loc_001', 'trt_006', true, 20.00, 155.00, 90, NOW(), NOW()),
('loc_001', 'trt_008', true, 10.00, 105.00, 60, NOW(), NOW()),
('loc_001', 'trt_009', true, 15.00, 130.00, 60, NOW(), NOW()),
('loc_001', 'trt_010', true, 20.00, 150.00, 75, NOW(), NOW()),
('loc_001', 'trt_012', true, 5.00, 80.00, 45, NOW(), NOW()),
('loc_001', 'trt_013', true, 10.00, 95.00, 45, NOW(), NOW()),
('loc_001', 'trt_015', true, 30.00, 250.00, 60, NOW(), NOW());

-- Westside location treatments (standard pricing)
INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes, created_at, updated_at) VALUES
('loc_002', 'trt_001', true, 0.00, 85.00, 60, NOW(), NOW()),
('loc_002', 'trt_002', true, 0.00, 125.00, 75, NOW(), NOW()),
('loc_002', 'trt_003', true, 0.00, 95.00, 60, NOW(), NOW()),
('loc_002', 'trt_004', true, 0.00, 90.00, 60, NOW(), NOW()),
('loc_002', 'trt_005', true, 0.00, 110.00, 60, NOW(), NOW()),
('loc_002', 'trt_006', true, 0.00, 135.00, 90, NOW(), NOW()),
('loc_002', 'trt_007', true, 0.00, 150.00, 75, NOW(), NOW()),
('loc_002', 'trt_008', true, 0.00, 95.00, 60, NOW(), NOW()),
('loc_002', 'trt_009', true, 0.00, 115.00, 60, NOW(), NOW()),
('loc_002', 'trt_010', true, 0.00, 130.00, 75, NOW(), NOW()),
('loc_002', 'trt_011', true, 0.00, 105.00, 60, NOW(), NOW()),
('loc_002', 'trt_012', true, 0.00, 75.00, 45, NOW(), NOW()),
('loc_002', 'trt_013', true, 0.00, 85.00, 45, NOW(), NOW()),
('loc_002', 'trt_014', true, 0.00, 90.00, 60, NOW(), NOW()),
('loc_002', 'trt_015', true, 0.00, 220.00, 60, NOW(), NOW());

-- North location treatments (value pricing)
INSERT INTO location_treatments (location_id, treatment_id, is_active, price_adjustment, price, duration_minutes, created_at, updated_at) VALUES
('loc_003', 'trt_001', true, -5.00, 80.00, 60, NOW(), NOW()),
('loc_003', 'trt_002', true, -10.00, 115.00, 75, NOW(), NOW()),
('loc_003', 'trt_003', true, -5.00, 90.00, 60, NOW(), NOW()),
('loc_003', 'trt_004', true, -5.00, 85.00, 60, NOW(), NOW()),
('loc_003', 'trt_005', true, -10.00, 100.00, 60, NOW(), NOW()),
('loc_003', 'trt_008', true, -5.00, 90.00, 60, NOW(), NOW()),
('loc_003', 'trt_009', true, -10.00, 105.00, 60, NOW(), NOW()),
('loc_003', 'trt_010', true, -15.00, 115.00, 75, NOW(), NOW()),
('loc_003', 'trt_011', true, -5.00, 100.00, 60, NOW(), NOW()),
('loc_003', 'trt_012', true, -5.00, 70.00, 45, NOW(), NOW()),
('loc_003', 'trt_013', true, -5.00, 80.00, 45, NOW(), NOW()),
('loc_003', 'trt_014', true, -5.00, 85.00, 60, NOW(), NOW());

-- ============================================================================
-- 10. USER PROFILES - Staff Members
-- ============================================================================

INSERT INTO user_profiles (id, email, role, first_name, last_name, full_name, phone, is_active, view_all_locations, created_at, updated_at) VALUES
-- Admin
('user_001', 'admin@serenityspa.com', 'admin', 'Sarah', 'Johnson', 'Sarah Johnson', '(512) 555-0001', true, true, NOW(), NOW()),

-- Downtown Staff
('user_002', 'manager.dt@serenityspa.com', 'office', 'Michael', 'Chen', 'Michael Chen', '(512) 555-0002', true, false, NOW(), NOW()),
('user_003', 'lisa.dt@serenityspa.com', 'aesthetician', 'Lisa', 'Rodriguez', 'Lisa Rodriguez', '(512) 555-0003', true, false, NOW(), NOW()),
('user_004', 'james.dt@serenityspa.com', 'aesthetician', 'James', 'Wilson', 'James Wilson', '(512) 555-0004', true, false, NOW(), NOW()),

-- Westside Staff
('user_005', 'manager.ws@serenityspa.com', 'office', 'Emily', 'Davis', 'Emily Davis', '(512) 555-0005', true, false, NOW(), NOW()),
('user_006', 'maria.ws@serenityspa.com', 'aesthetician', 'Maria', 'Garcia', 'Maria Garcia', '(512) 555-0006', true, false, NOW(), NOW()),
('user_007', 'david.ws@serenityspa.com', 'aesthetician', 'David', 'Thompson', 'David Thompson', '(512) 555-0007', true, false, NOW(), NOW()),
('user_008', 'anna.ws@serenityspa.com', 'consultant', 'Anna', 'Lee', 'Anna Lee', '(512) 555-0008', true, false, NOW(), NOW()),

-- North Staff
('user_009', 'manager.nt@serenityspa.com', 'office', 'Robert', 'Brown', 'Robert Brown', '(512) 555-0009', true, false, NOW(), NOW()),
('user_010', 'jessica.nt@serenityspa.com', 'aesthetician', 'Jessica', 'Miller', 'Jessica Miller', '(512) 555-0010', true, false, NOW(), NOW()),
('user_011', 'carlos.nt@serenityspa.com', 'aesthetician', 'Carlos', 'Martinez', 'Carlos Martinez', '(512) 555-0011', true, false, NOW(), NOW());

-- ============================================================================
-- 11. USER LOCATION ASSIGNMENTS
-- ============================================================================

INSERT INTO user_location_assignments (user_id, location_id, assigned_at, is_active, created_at, updated_at) VALUES
-- Downtown assignments
('user_002', 'loc_001', NOW(), true, NOW(), NOW()),
('user_003', 'loc_001', NOW(), true, NOW(), NOW()),
('user_004', 'loc_001', NOW(), true, NOW(), NOW()),

-- Westside assignments
('user_005', 'loc_002', NOW(), true, NOW(), NOW()),
('user_006', 'loc_002', NOW(), true, NOW(), NOW()),
('user_007', 'loc_002', NOW(), true, NOW(), NOW()),
('user_008', 'loc_002', NOW(), true, NOW(), NOW()),

-- North assignments
('user_009', 'loc_003', NOW(), true, NOW(), NOW()),
('user_010', 'loc_003', NOW(), true, NOW(), NOW()),
('user_011', 'loc_003', NOW(), true, NOW(), NOW());

-- ============================================================================
-- 12. STAFF SCHEDULES - Aligned with Location Operating Hours
-- ============================================================================

-- DOWNTOWN LOCATION STAFF SCHEDULES (Hours: 8am-8pm weekdays, 9am-7pm Sat, 10am-6pm Sun)
INSERT INTO staff_schedules (id, user_id, location_id, day_of_week, start_time, end_time, is_available, break_start, break_end, notes, created_at, updated_at) VALUES

-- Michael Chen (Downtown Manager) - Monday to Friday, early shift
('sched_dt_mgr_001', 'user_002', 'loc_001', 1, '08:00:00', '17:00:00', true, '12:00:00', '13:00:00', 'Opening manager', NOW(), NOW()),
('sched_dt_mgr_002', 'user_002', 'loc_001', 2, '08:00:00', '17:00:00', true, '12:00:00', '13:00:00', 'Opening manager', NOW(), NOW()),
('sched_dt_mgr_003', 'user_002', 'loc_001', 3, '08:00:00', '17:00:00', true, '12:00:00', '13:00:00', 'Opening manager', NOW(), NOW()),
('sched_dt_mgr_004', 'user_002', 'loc_001', 4, '08:00:00', '17:00:00', true, '12:00:00', '13:00:00', 'Opening manager', NOW(), NOW()),
('sched_dt_mgr_005', 'user_002', 'loc_001', 5, '08:00:00', '17:00:00', true, '12:00:00', '13:00:00', 'Opening manager', NOW(), NOW()),

-- Lisa Rodriguez (Downtown Aesthetician) - Tuesday to Saturday, mid shift
('sched_dt_aes1_001', 'user_003', 'loc_001', 2, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Facial specialist', NOW(), NOW()),
('sched_dt_aes1_002', 'user_003', 'loc_001', 3, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Facial specialist', NOW(), NOW()),
('sched_dt_aes1_003', 'user_003', 'loc_001', 4, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Facial specialist', NOW(), NOW()),
('sched_dt_aes1_004', 'user_003', 'loc_001', 5, '10:00:00', '20:00:00', true, '14:00:00', '15:00:00', 'Facial specialist', NOW(), NOW()),
('sched_dt_aes1_005', 'user_003', 'loc_001', 6, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Facial specialist', NOW(), NOW()),

-- James Wilson (Downtown Aesthetician) - Monday, Wednesday, Friday, Saturday, Sunday
('sched_dt_aes2_001', 'user_004', 'loc_001', 1, '11:00:00', '20:00:00', true, '15:00:00', '16:00:00', 'Massage therapist', NOW(), NOW()),
('sched_dt_aes2_002', 'user_004', 'loc_001', 3, '11:00:00', '20:00:00', true, '15:00:00', '16:00:00', 'Massage therapist', NOW(), NOW()),
('sched_dt_aes2_003', 'user_004', 'loc_001', 5, '11:00:00', '21:00:00', true, '15:00:00', '16:00:00', 'Massage therapist', NOW(), NOW()),
('sched_dt_aes2_004', 'user_004', 'loc_001', 6, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Massage therapist', NOW(), NOW()),
('sched_dt_aes2_005', 'user_004', 'loc_001', 0, '10:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Massage therapist', NOW(), NOW()),

-- WESTSIDE LOCATION STAFF SCHEDULES (Hours: 7am-9pm weekdays, 8am-8pm Sat, 9am-7pm Sun)
-- Emily Davis (Westside Manager) - Monday to Friday, opening shift
('sched_ws_mgr_001', 'user_005', 'loc_002', 1, '07:00:00', '16:00:00', true, '11:00:00', '12:00:00', 'Opening manager', NOW(), NOW()),
('sched_ws_mgr_002', 'user_005', 'loc_002', 2, '07:00:00', '16:00:00', true, '11:00:00', '12:00:00', 'Opening manager', NOW(), NOW()),
('sched_ws_mgr_003', 'user_005', 'loc_002', 3, '07:00:00', '16:00:00', true, '11:00:00', '12:00:00', 'Opening manager', NOW(), NOW()),
('sched_ws_mgr_004', 'user_005', 'loc_002', 4, '07:00:00', '16:00:00', true, '11:00:00', '12:00:00', 'Opening manager', NOW(), NOW()),
('sched_ws_mgr_005', 'user_005', 'loc_002', 5, '07:00:00', '16:00:00', true, '11:00:00', '12:00:00', 'Opening manager', NOW(), NOW()),

-- Maria Garcia (Westside Aesthetician) - Monday, Tuesday, Thursday, Friday, Saturday
('sched_ws_aes1_001', 'user_006', 'loc_002', 1, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Body treatments', NOW(), NOW()),
('sched_ws_aes1_002', 'user_006', 'loc_002', 2, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Body treatments', NOW(), NOW()),
('sched_ws_aes1_003', 'user_006', 'loc_002', 4, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Body treatments', NOW(), NOW()),
('sched_ws_aes1_004', 'user_006', 'loc_002', 5, '09:00:00', '19:00:00', true, '13:00:00', '14:00:00', 'Body treatments', NOW(), NOW()),
('sched_ws_aes1_005', 'user_006', 'loc_002', 6, '08:00:00', '17:00:00', true, '12:00:00', '13:00:00', 'Body treatments', NOW(), NOW()),

-- David Thompson (Westside Aesthetician) - Tuesday, Wednesday, Thursday, Friday, Sunday
('sched_ws_aes2_001', 'user_007', 'loc_002', 2, '12:00:00', '21:00:00', true, '16:00:00', '17:00:00', 'Evening massage specialist', NOW(), NOW()),
('sched_ws_aes2_002', 'user_007', 'loc_002', 3, '12:00:00', '21:00:00', true, '16:00:00', '17:00:00', 'Evening massage specialist', NOW(), NOW()),
('sched_ws_aes2_003', 'user_007', 'loc_002', 4, '12:00:00', '21:00:00', true, '16:00:00', '17:00:00', 'Evening massage specialist', NOW(), NOW()),
('sched_ws_aes2_004', 'user_007', 'loc_002', 5, '13:00:00', '22:00:00', true, '17:00:00', '18:00:00', 'Evening massage specialist', NOW(), NOW()),
('sched_ws_aes2_005', 'user_007', 'loc_002', 0, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Sunday specialist', NOW(), NOW()),

-- Anna Lee (Westside Consultant) - Wednesday, Thursday, Friday, Saturday
('sched_ws_con_001', 'user_008', 'loc_002', 3, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Wellness consultant', NOW(), NOW()),
('sched_ws_con_002', 'user_008', 'loc_002', 4, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Wellness consultant', NOW(), NOW()),
('sched_ws_con_003', 'user_008', 'loc_002', 5, '10:00:00', '20:00:00', true, '14:00:00', '15:00:00', 'Wellness consultant', NOW(), NOW()),
('sched_ws_con_004', 'user_008', 'loc_002', 6, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Weekend consultant', NOW(), NOW()),

-- NORTH LOCATION STAFF SCHEDULES (Hours: 9am-7pm weekdays, 10am-6pm Sat, 11am-5pm Sun)
-- Robert Brown (North Manager) - Monday to Friday
('sched_nt_mgr_001', 'user_009', 'loc_003', 1, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Manager', NOW(), NOW()),
('sched_nt_mgr_002', 'user_009', 'loc_003', 2, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Manager', NOW(), NOW()),
('sched_nt_mgr_003', 'user_009', 'loc_003', 3, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Manager', NOW(), NOW()),
('sched_nt_mgr_004', 'user_009', 'loc_003', 4, '09:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Manager', NOW(), NOW()),
('sched_nt_mgr_005', 'user_009', 'loc_003', 5, '09:00:00', '19:00:00', true, '13:00:00', '14:00:00', 'Manager', NOW(), NOW()),

-- Jessica Miller (North Aesthetician) - Tuesday, Wednesday, Thursday, Friday, Saturday
('sched_nt_aes1_001', 'user_010', 'loc_003', 2, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Facial & body specialist', NOW(), NOW()),
('sched_nt_aes1_002', 'user_010', 'loc_003', 3, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Facial & body specialist', NOW(), NOW()),
('sched_nt_aes1_003', 'user_010', 'loc_003', 4, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Facial & body specialist', NOW(), NOW()),
('sched_nt_aes1_004', 'user_010', 'loc_003', 5, '10:00:00', '20:00:00', true, '14:00:00', '15:00:00', 'Facial & body specialist', NOW(), NOW()),
('sched_nt_aes1_005', 'user_010', 'loc_003', 6, '10:00:00', '18:00:00', true, '13:00:00', '14:00:00', 'Weekend specialist', NOW(), NOW()),

-- Carlos Martinez (North Aesthetician) - Monday, Wednesday, Friday, Saturday, Sunday
('sched_nt_aes2_001', 'user_011', 'loc_003', 1, '10:00:00', '19:00:00', true, '14:00:00', '15:00:00', 'Massage & wellness', NOW(), NOW()),
('sched_nt_aes2_002', 'user_011', 'loc_003', 3, '11:00:00', '19:00:00', true, '15:00:00', '16:00:00', 'Massage & wellness', NOW(), NOW()),
('sched_nt_aes2_003', 'user_011', 'loc_003', 5, '11:00:00', '20:00:00', true, '15:00:00', '16:00:00', 'Massage & wellness', NOW(), NOW()),
('sched_nt_aes2_004', 'user_011', 'loc_003', 6, '11:00:00', '18:00:00', true, '14:00:00', '15:00:00', 'Weekend massage', NOW(), NOW()),
('sched_nt_aes2_005', 'user_011', 'loc_003', 0, '11:00:00', '17:00:00', true, '13:00:00', '14:00:00', 'Sunday wellness', NOW(), NOW());

-- ============================================================================
-- 13. SAMPLE CLIENT PROFILES
-- ============================================================================

INSERT INTO client_profiles (id, first_name, last_name, full_name, email, phone, membership_number, qr_code, date_of_birth, preferred_location_id, address, city, state, zip_code, emergency_contact_name, emergency_contact_phone, marketing_consent, is_active, total_visits, created_at, updated_at) VALUES
('client_001', 'Jennifer', 'Smith', 'Jennifer Smith', 'jennifer.smith@email.com', '(512) 555-1001', 'SPA-2024-001001', 'QR-SPA-2024-001001', '1985-03-15', 'loc_001', '123 Elm Street', 'Austin', 'TX', '78701', 'John Smith', '(512) 555-1002', true, true, 0, NOW(), NOW()),
('client_002', 'Amanda', 'Johnson', 'Amanda Johnson', 'amanda.johnson@email.com', '(512) 555-1003', 'SPA-2024-001002', 'QR-SPA-2024-001002', '1990-07-22', 'loc_002', '456 Pine Avenue', 'Austin', 'TX', '78746', 'Mike Johnson', '(512) 555-1004', true, true, 0, NOW(), NOW()),
('client_003', 'Rachel', 'Williams', 'Rachel Williams', 'rachel.williams@email.com', '(512) 555-1005', 'SPA-2024-001003', 'QR-SPA-2024-001003', '1988-11-08', 'loc_003', '789 Oak Lane', 'Austin', 'TX', '78758', 'David Williams', '(512) 555-1006', true, true, 0, NOW(), NOW()),
('client_004', 'Michelle', 'Brown', 'Michelle Brown', 'michelle.brown@email.com', '(512) 555-1007', 'SPA-2024-001004', 'QR-SPA-2024-001004', '1992-01-30', 'loc_001', '321 Maple Drive', 'Austin', 'TX', '78701', 'Steve Brown', '(512) 555-1008', true, true, 0, NOW(), NOW()),
('client_005', 'Lisa', 'Davis', 'Lisa Davis', 'lisa.davis@email.com', '(512) 555-1009', 'SPA-2024-001005', 'QR-SPA-2024-001005', '1987-05-12', 'loc_002', '654 Cedar Street', 'Austin', 'TX', '78746', 'Tom Davis', '(512) 555-1010', true, true, 0, NOW(), NOW()),
('client_006', 'Sarah', 'Wilson', 'Sarah Wilson', 'sarah.wilson@email.com', '(512) 555-1011', 'SPA-2024-001006', 'QR-SPA-2024-001006', '1991-09-18', 'loc_003', '987 Birch Road', 'Austin', 'TX', '78758', 'Mark Wilson', '(512) 555-1012', false, true, 0, NOW(), NOW()),
('client_007', 'Jessica', 'Garcia', 'Jessica Garcia', 'jessica.garcia@email.com', '(512) 555-1013', 'SPA-2024-001007', 'QR-SPA-2024-001007', '1989-12-03', 'loc_001', '147 Willow Way', 'Austin', 'TX', '78701', 'Carlos Garcia', '(512) 555-1014', true, true, 0, NOW(), NOW()),
('client_008', 'Nicole', 'Martinez', 'Nicole Martinez', 'nicole.martinez@email.com', '(512) 555-1015', 'SPA-2024-001008', 'QR-SPA-2024-001008', '1993-04-25', 'loc_002', '258 Spruce Circle', 'Austin', 'TX', '78746', 'Luis Martinez', '(512) 555-1016', true, true, 0, NOW(), NOW());

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

SELECT 
    'DATABASE POPULATION COMPLETE!' as status,
    '✅ 3 Spa Locations with operating hours' as locations,
    '✅ 15 Treatments with location-specific pricing' as treatments,
    '✅ 14 Rooms with equipment assignments' as rooms,
    '✅ 11 Staff members with location-aligned schedules' as staff,
    '✅ 8 Sample clients ready for booking' as clients,
    '✅ Complete spa management system ready!' as ready;
