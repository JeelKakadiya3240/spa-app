-- =====================================================
-- SAMPLE DATA QUERIES
-- Run these individually after the main audit
-- =====================================================

-- Check if locations table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') THEN
        RAISE NOTICE 'LOCATIONS table exists';
    ELSE
        RAISE NOTICE 'LOCATIONS table does not exist';
    END IF;
END $$;

-- Check if treatments table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'treatments') THEN
        RAISE NOTICE 'TREATMENTS table exists';
    ELSE
        RAISE NOTICE 'TREATMENTS table does not exist';
    END IF;
END $$;

-- Check if client_profiles table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'client_profiles') THEN
        RAISE NOTICE 'CLIENT_PROFILES table exists';
    ELSE
        RAISE NOTICE 'CLIENT_PROFILES table does not exist';
    END IF;
END $$;

-- Check if appointments table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'appointments') THEN
        RAISE NOTICE 'APPOINTMENTS table exists';
    ELSE
        RAISE NOTICE 'APPOINTMENTS table does not exist';
    END IF;
END $$;

-- Check if packages table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'packages') THEN
        RAISE NOTICE 'PACKAGES table exists';
    ELSE
        RAISE NOTICE 'PACKAGES table does not exist';
    END IF;
END $$;

-- Check if products table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'products') THEN
        RAISE NOTICE 'PRODUCTS table exists';
    ELSE
        RAISE NOTICE 'PRODUCTS table does not exist';
    END IF;
END $$;

-- Check if promotions table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'promotions') THEN
        RAISE NOTICE 'PROMOTIONS table exists';
    ELSE
        RAISE NOTICE 'PROMOTIONS table does not exist';
    END IF;
END $$;

-- Check if users table exists and show sample data
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users') THEN
        RAISE NOTICE 'USERS table exists';
    ELSE
        RAISE NOTICE 'USERS table does not exist';
    END IF;
END $$;

-- Manual queries to run if tables exist:
-- SELECT 'LOCATIONS SAMPLE' as section; SELECT * FROM locations LIMIT 5;
-- SELECT 'TREATMENTS SAMPLE' as section; SELECT * FROM treatments LIMIT 5;
-- SELECT 'CLIENT_PROFILES SAMPLE' as section; SELECT * FROM client_profiles LIMIT 5;
-- SELECT 'APPOINTMENTS SAMPLE' as section; SELECT * FROM appointments LIMIT 5;
-- SELECT 'PACKAGES SAMPLE' as section; SELECT * FROM packages LIMIT 5;
-- SELECT 'PRODUCTS SAMPLE' as section; SELECT * FROM products LIMIT 5;
-- SELECT 'PROMOTIONS SAMPLE' as section; SELECT * FROM promotions LIMIT 5;
-- SELECT 'USERS SAMPLE' as section; SELECT * FROM users LIMIT 5;
