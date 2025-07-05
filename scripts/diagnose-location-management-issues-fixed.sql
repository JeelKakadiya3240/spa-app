-- Fixed diagnostic script for location management issues

SELECT 'Starting Location Management Diagnostics...' as status;

-- 1. Check if tables exist
SELECT 'Checking table existence:' as section;
SELECT 
    table_name,
    CASE WHEN table_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('locations', 'user_location_assignments', 'user_profiles', 'user_activity')
ORDER BY table_name;

-- 2. Check locations table structure
SELECT 'Locations table structure:' as section;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 3. Check user_location_assignments table structure
SELECT 'User Location Assignments table structure:' as section;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_location_assignments' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Check current location data
SELECT 'Current Location Data:' as section;
SELECT 
    id,
    name,
    address,
    city,
    state,
    zip_code,
    phone,
    email,
    timezone,
    is_active,
    created_at,
    updated_at
FROM public.locations
ORDER BY created_at DESC
LIMIT 10;

-- 5. Check for data quality issues
SELECT 'Data Quality Issues:' as section;
SELECT 
    COUNT(*) as total_locations,
    COUNT(*) FILTER (WHERE name IS NULL OR trim(name) = '') as empty_names,
    COUNT(*) FILTER (WHERE email IS NOT NULL AND email != '' AND email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') as invalid_emails,
    COUNT(*) FILTER (WHERE state IS NOT NULL AND state != '' AND char_length(state) != 2) as invalid_states,
    COUNT(*) FILTER (WHERE zip_code IS NOT NULL AND zip_code != '' AND zip_code !~ '^\d{5}(-\d{4})?$') as invalid_zip_codes
FROM public.locations;

-- 6. Check RLS policies
SELECT 'Current RLS Policies:' as section;
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename = 'locations';

-- 7. Check constraints
SELECT 'Current Constraints:' as section;
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    cc.check_clause
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
WHERE tc.table_name = 'locations' AND tc.table_schema = 'public';

-- 8. Check triggers
SELECT 'Current Triggers:' as section;
SELECT 
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'locations';

-- 9. Check user location assignments (with proper column references)
SELECT 'User Location Assignments:' as section;
SELECT 
    ula.id,
    ula.user_id,
    ula.location_id,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_location_assignments' AND column_name = 'assigned_at') 
        THEN ula.assigned_at::text 
        ELSE 'Column missing' 
    END as assigned_at_status,
    l.name as location_name,
    up.email as user_email
FROM public.user_location_assignments ula
LEFT JOIN public.locations l ON ula.location_id = l.id
LEFT JOIN public.user_profiles up ON ula.user_id = up.id
ORDER BY ula.id
LIMIT 10;

-- 10. Check recent user activity related to locations
SELECT 'Recent Location Activity:' as section;
SELECT 
    ua.activity_type,
    ua.activity_description,
    l.name as location_name,
    up.email as user_email,
    ua.created_at
FROM public.user_activity ua
LEFT JOIN public.locations l ON ua.location_id = l.id
LEFT JOIN public.user_profiles up ON ua.user_id = up.id
WHERE ua.activity_type LIKE 'location_%'
ORDER BY ua.created_at DESC
LIMIT 10;

-- 11. Check indexes
SELECT 'Current Indexes:' as section;
SELECT 
    indexname,
    tablename,
    indexdef
FROM pg_indexes 
WHERE tablename IN ('locations', 'user_location_assignments')
  AND schemaname = 'public'
ORDER BY tablename, indexname;

SELECT 'Diagnostics Complete!' as status;
