-- Comprehensive Database Schema Analysis
-- This script analyzes your existing spa management database

-- ============================================================================
-- 1. TABLE OVERVIEW - Get all tables with row counts
-- ============================================================================
SELECT 
    'TABLE OVERVIEW' as section,
    '============================================' as divider;

SELECT 
    schemaname,
    tablename,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- ============================================================================
-- 2. CORE BUSINESS TABLES ANALYSIS
-- ============================================================================
SELECT 
    'CORE BUSINESS TABLES' as section,
    '============================================' as divider;

-- Locations Analysis
SELECT 'LOCATIONS' as table_name, COUNT(*) as record_count FROM locations
UNION ALL
SELECT 'TREATMENTS', COUNT(*) FROM treatments
UNION ALL
SELECT 'TREATMENT_CATEGORIES', COUNT(*) FROM treatment_categories
UNION ALL
SELECT 'APPOINTMENTS', COUNT(*) FROM appointments
UNION ALL
SELECT 'CLIENT_PROFILES', COUNT(*) FROM client_profiles
UNION ALL
SELECT 'USER_PROFILES', COUNT(*) FROM user_profiles
ORDER BY table_name;

-- ============================================================================
-- 3. PACKAGE SYSTEM ANALYSIS
-- ============================================================================
SELECT 
    'PACKAGE SYSTEM' as section,
    '============================================' as divider;

SELECT 'PACKAGES' as table_name, COUNT(*) as record_count FROM packages
UNION ALL
SELECT 'PACKAGE_SESSIONS', COUNT(*) FROM package_sessions
UNION ALL
SELECT 'CLIENT_PACKAGES', COUNT(*) FROM client_packages
UNION ALL
SELECT 'PACKAGE_TREATMENTS', COUNT(*) FROM package_treatments
UNION ALL
SELECT 'PACKAGE_LOCATIONS', COUNT(*) FROM package_locations
ORDER BY table_name;

-- ============================================================================
-- 4. ROOM & EQUIPMENT SYSTEM
-- ============================================================================
SELECT 
    'ROOM & EQUIPMENT SYSTEM' as section,
    '============================================' as divider;

SELECT 'ROOMS' as table_name, COUNT(*) as record_count FROM rooms
UNION ALL
SELECT 'ROOM_TYPES', COUNT(*) FROM room_types
UNION ALL
SELECT 'ROOM_BOOKINGS', COUNT(*) FROM room_bookings
UNION ALL
SELECT 'EQUIPMENT', COUNT(*) FROM equipment
UNION ALL
SELECT 'EQUIPMENT_BOOKINGS', COUNT(*) FROM equipment_bookings
UNION ALL
SELECT 'ROOM_EQUIPMENT', COUNT(*) FROM room_equipment
ORDER BY table_name;

-- ============================================================================
-- 5. STAFF SCHEDULING SYSTEM
-- ============================================================================
SELECT 
    'STAFF SCHEDULING' as section,
    '============================================' as divider;

SELECT 'STAFF_SCHEDULES' as table_name, COUNT(*) as record_count FROM staff_schedules
UNION ALL
SELECT 'STAFF_ROOM_SCHEDULES', COUNT(*) FROM staff_room_schedules
UNION ALL
SELECT 'USER_LOCATION_ASSIGNMENTS', COUNT(*) FROM user_location_assignments
ORDER BY table_name;

-- ============================================================================
-- 6. PRODUCT & INVENTORY SYSTEM
-- ============================================================================
SELECT 
    'PRODUCT & INVENTORY' as section,
    '============================================' as divider;

SELECT 'PRODUCTS' as table_name, COUNT(*) as record_count FROM products
UNION ALL
SELECT 'PRODUCT_CATEGORIES', COUNT(*) FROM product_categories
UNION ALL
SELECT 'PRODUCT_INVENTORY', COUNT(*) FROM product_inventory
UNION ALL
SELECT 'LOCATION_PRODUCT_INVENTORY', COUNT(*) FROM location_product_inventory
UNION ALL
SELECT 'PRODUCT_TRANSACTIONS', COUNT(*) FROM product_transactions
UNION ALL
SELECT 'STOCK_ADJUSTMENTS', COUNT(*) FROM stock_adjustments
ORDER BY table_name;

-- ============================================================================
-- 7. DETAILED TABLE STRUCTURES
-- ============================================================================
SELECT 
    'DETAILED TABLE STRUCTURES' as section,
    '============================================' as divider;

-- Locations table structure
SELECT 
    'LOCATIONS TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Treatments table structure
SELECT 
    'TREATMENTS TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'treatments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Appointments table structure
SELECT 
    'APPOINTMENTS TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'appointments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Client profiles table structure
SELECT 
    'CLIENT_PROFILES TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'client_profiles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- ============================================================================
-- 8. FOREIGN KEY RELATIONSHIPS
-- ============================================================================
SELECT 
    'FOREIGN KEY RELATIONSHIPS' as section,
    '============================================' as divider;

SELECT 
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
ORDER BY tc.table_name, kcu.column_name;

-- ============================================================================
-- 9. SAMPLE DATA FROM KEY TABLES
-- ============================================================================
SELECT 
    'SAMPLE DATA' as section,
    '============================================' as divider;

-- Sample locations
SELECT 'SAMPLE LOCATIONS' as info;
SELECT id, name, address, city, state, phone FROM locations LIMIT 3;

-- Sample treatments
SELECT 'SAMPLE TREATMENTS' as info;
SELECT id, name, description, base_price FROM treatments LIMIT 5;

-- Sample appointments (if any)
SELECT 'SAMPLE APPOINTMENTS' as info;
SELECT id, client_id, location_id, appointment_date, status FROM appointments LIMIT 3;

-- Sample packages (if any)
SELECT 'SAMPLE PACKAGES' as info;
SELECT id, name, description, base_price FROM packages LIMIT 3;

-- ============================================================================
-- 10. SYSTEM HEALTH CHECK
-- ============================================================================
SELECT 
    'SYSTEM HEALTH CHECK' as section,
    '============================================' as divider;

-- Check for empty critical tables
SELECT 
    'Empty Critical Tables' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM locations) = 0 THEN 'LOCATIONS table is empty - need sample data'
        ELSE 'LOCATIONS table has data ✓'
    END as locations_status,
    CASE 
        WHEN (SELECT COUNT(*) FROM treatments) = 0 THEN 'TREATMENTS table is empty - need sample data'
        ELSE 'TREATMENTS table has data ✓'
    END as treatments_status,
    CASE 
        WHEN (SELECT COUNT(*) FROM treatment_categories) = 0 THEN 'TREATMENT_CATEGORIES table is empty - need sample data'
        ELSE 'TREATMENT_CATEGORIES table has data ✓'
    END as categories_status;

-- Check for missing relationships
SELECT 
    'Missing Relationships Check' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM location_treatments) = 0 THEN 'No treatments assigned to locations'
        ELSE 'Treatments are assigned to locations ✓'
    END as location_treatments_status,
    CASE 
        WHEN (SELECT COUNT(*) FROM rooms) = 0 THEN 'No rooms created'
        ELSE 'Rooms exist ✓'
    END as rooms_status;

-- ============================================================================
-- 11. RECOMMENDATIONS
-- ============================================================================
SELECT 
    'RECOMMENDATIONS' as section,
    '============================================' as divider;

SELECT 
    'Based on your schema analysis:' as recommendation,
    '1. You have a comprehensive spa management system' as point1,
    '2. Focus on populating core tables with sample data' as point2,
    '3. Set up location-specific treatments and pricing' as point3,
    '4. Configure rooms and equipment for each location' as point4,
    '5. Create staff schedules and assignments' as point5,
    '6. Test the complete booking workflow' as point6;
