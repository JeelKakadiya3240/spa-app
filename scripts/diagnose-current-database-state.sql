-- Diagnose current database state for location treatments system

-- 1. Check table structures
SELECT 
    'locations' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'locations'
ORDER BY ordinal_position;

SELECT 
    'user_profiles' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;

SELECT 
    'location_treatments' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'location_treatments'
ORDER BY ordinal_position;

-- 2. Check data counts
SELECT 
    'locations' as table_name,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM locations

UNION ALL

SELECT 
    'treatments' as table_name,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM treatments

UNION ALL

SELECT 
    'location_treatments' as table_name,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM location_treatments

UNION ALL

SELECT 
    'user_profiles' as table_name,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE is_active = true) as active_count
FROM user_profiles;

-- 3. Check user_profiles location_ids structure
SELECT 
    id,
    email,
    full_name,
    role,
    location_ids,
    array_length(location_ids, 1) as location_count,
    is_active
FROM user_profiles
ORDER BY email;

-- 4. Check location_treatments with joins
SELECT 
    lt.id,
    l.name as location_name,
    t.name as treatment_name,
    lt.is_active,
    lt.price_adjustment,
    lt.price,
    lt.duration_minutes
FROM location_treatments lt
JOIN locations l ON l.id = lt.location_id
JOIN treatments t ON t.id = lt.treatment_id
ORDER BY l.name, t.name;

-- 5. Check for any UUID format issues
SELECT 
    'locations' as table_name,
    id,
    name,
    CASE 
        WHEN id::TEXT ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' 
        THEN 'Valid UUID' 
        ELSE 'Invalid UUID' 
    END as uuid_status
FROM locations
WHERE NOT (id::TEXT ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')

UNION ALL

SELECT 
    'treatments' as table_name,
    id::TEXT,
    name,
    CASE 
        WHEN id::TEXT ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' 
        THEN 'Valid UUID' 
        ELSE 'Invalid UUID' 
    END as uuid_status
FROM treatments
WHERE NOT (id::TEXT ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$');

-- 6. Check RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename IN ('locations', 'treatments', 'location_treatments', 'user_profiles')
ORDER BY tablename, policyname;
