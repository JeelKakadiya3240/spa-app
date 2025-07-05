-- Migration script for multi-location access implementation
-- This script safely migrates from single location to multi-location system

-- Step 1: Create the junction table for user-location assignments
CREATE TABLE IF NOT EXISTS public.user_location_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
    assigned_at TIMESTAMP DEFAULT NOW(),
    assigned_by UUID REFERENCES public.user_profiles(id),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, location_id)
);

-- Step 2: Add current_location_id to user_profiles for session persistence
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_profiles' AND column_name = 'current_location_id') THEN
        ALTER TABLE public.user_profiles ADD COLUMN current_location_id UUID REFERENCES public.locations(id);
    END IF;
END $$;

-- Step 3: Migrate existing location assignments to the new system
-- Only migrate aesthetician and consultant users (admin/office don't need assignments)
INSERT INTO public.user_location_assignments (user_id, location_id, assigned_at)
SELECT 
    id as user_id,
    location_id,
    NOW() as assigned_at
FROM public.user_profiles 
WHERE location_id IS NOT NULL 
  AND role IN ('aesthetician', 'consultant')
ON CONFLICT (user_id, location_id) DO NOTHING;

-- Step 4: Set current_location_id for users who had a location assigned
UPDATE public.user_profiles 
SET current_location_id = location_id 
WHERE location_id IS NOT NULL 
  AND role IN ('aesthetician', 'consultant');

-- Step 5: Set default current_location_id for admin/office users (first available location)
UPDATE public.user_profiles 
SET current_location_id = (
    SELECT id FROM public.locations 
    WHERE is_active = true 
    ORDER BY created_at ASC 
    LIMIT 1
)
WHERE role IN ('admin', 'office') 
  AND current_location_id IS NULL;

-- Step 6: Enable RLS on the new table
ALTER TABLE public.user_location_assignments ENABLE ROW LEVEL SECURITY;

-- Step 7: Create RLS policies for user_location_assignments
DROP POLICY IF EXISTS "Users can view their own location assignments" ON public.user_location_assignments;
DROP POLICY IF EXISTS "Admins can manage all location assignments" ON public.user_location_assignments;

CREATE POLICY "Users can view their own location assignments" ON public.user_location_assignments
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all location assignments" ON public.user_location_assignments
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Step 8: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_user_id ON public.user_location_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_location_assignments_location_id ON public.user_location_assignments(location_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_current_location ON public.user_profiles(current_location_id);

-- Step 9: Remove the old location_id column (commented out for safety - run manually after testing)
-- ALTER TABLE public.user_profiles DROP COLUMN IF EXISTS location_id;

-- Verification queries (uncomment to check migration results)
-- SELECT 'User Location Assignments' as table_name, COUNT(*) as count FROM public.user_location_assignments;
-- SELECT 'Users with Current Location' as description, COUNT(*) as count FROM public.user_profiles WHERE current_location_id IS NOT NULL;
-- SELECT role, COUNT(*) as count FROM public.user_profiles GROUP BY role;
