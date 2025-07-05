-- Quick script to assign the Location Staff user to a location
-- This will help you get started with the new multi-location system

-- First, let's see what locations are available
SELECT 'Available Locations:' as info;
SELECT id, name, city, is_active FROM public.locations WHERE is_active = true ORDER BY name;

-- Show the unassigned user
SELECT 'Unassigned User:' as info;
SELECT id, first_name, last_name, email, role 
FROM public.user_profiles 
WHERE email = 'location@jsospa.com';

-- Assign the Location Staff user to the first active location
-- You can change this to assign to a specific location by replacing the subquery
INSERT INTO public.user_location_assignments (user_id, location_id, assigned_at)
SELECT 
    up.id as user_id,
    (SELECT id FROM public.locations WHERE is_active = true ORDER BY name LIMIT 1) as location_id,
    NOW() as assigned_at
FROM public.user_profiles up
WHERE up.email = 'location@jsospa.com'
  AND up.role = 'aesthetician'
ON CONFLICT (user_id, location_id) DO NOTHING;

-- Set their current location so they can log in
UPDATE public.user_profiles 
SET current_location_id = (
    SELECT location_id 
    FROM public.user_location_assignments 
    WHERE user_id = (SELECT id FROM public.user_profiles WHERE email = 'location@jsospa.com')
    LIMIT 1
)
WHERE email = 'location@jsospa.com';

-- Verify the assignment
SELECT 'Assignment Results:' as info;
SELECT 
    up.first_name,
    up.last_name,
    up.email,
    up.role,
    l.name as assigned_location,
    cl.name as current_location
FROM public.user_profiles up
LEFT JOIN public.user_location_assignments ula ON up.id = ula.user_id
LEFT JOIN public.locations l ON ula.location_id = l.id
LEFT JOIN public.locations cl ON up.current_location_id = cl.id
WHERE up.email = 'location@jsospa.com';
