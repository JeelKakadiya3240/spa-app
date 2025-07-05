-- Fix the relationship conflicts in user activity tracking

-- First, let's check the current foreign key constraints
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name IN ('user_profiles', 'user_location_assignments', 'user_activity');

-- Drop and recreate the user_activity table with cleaner relationships
DROP TABLE IF EXISTS public.user_activity CASCADE;

-- Create user activity tracking table with single clear relationships
CREATE TABLE public.user_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    activity_type VARCHAR(100) NOT NULL,
    activity_description TEXT NOT NULL,
    metadata JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_user_activity_user_id ON public.user_activity(user_id);
CREATE INDEX idx_user_activity_location_id ON public.user_activity(location_id);
CREATE INDEX idx_user_activity_type ON public.user_activity(activity_type);
CREATE INDEX idx_user_activity_created_at ON public.user_activity(created_at);
CREATE INDEX idx_user_activity_user_location ON public.user_activity(user_id, location_id);

-- Enable RLS
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own activity" ON public.user_activity
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all activity" ON public.user_activity
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create function to automatically log login activity
CREATE OR REPLACE FUNCTION public.log_user_login()
RETURNS TRIGGER AS $$
BEGIN
    -- Log login activity when current_location_id is updated (indicating location selection)
    IF OLD.current_location_id IS DISTINCT FROM NEW.current_location_id AND NEW.current_location_id IS NOT NULL THEN
        INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description)
        VALUES (NEW.id, NEW.current_location_id, 'location_selected', 'User selected working location');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic login logging
DROP TRIGGER IF EXISTS trigger_log_user_login ON public.user_profiles;
CREATE TRIGGER trigger_log_user_login
    AFTER UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.log_user_login();

-- Insert some sample activity data for existing users
INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description, metadata)
SELECT 
    up.id,
    up.current_location_id,
    'user_login',
    'User logged into system',
    jsonb_build_object('timestamp', NOW(), 'method', 'password', 'initial_data', true)
FROM public.user_profiles up
WHERE up.current_location_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- Add some varied activity types for demonstration
INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description, created_at)
SELECT 
    up.id,
    up.current_location_id,
    CASE 
        WHEN random() < 0.3 THEN 'appointment_created'
        WHEN random() < 0.6 THEN 'client_updated'
        ELSE 'report_viewed'
    END,
    CASE 
        WHEN random() < 0.3 THEN 'Created new appointment for client'
        WHEN random() < 0.6 THEN 'Updated client information'
        ELSE 'Viewed monthly reports'
    END,
    NOW() - (random() * interval '30 days')
FROM public.user_profiles up
CROSS JOIN generate_series(1, 3) -- Generate 3 activities per user
WHERE up.current_location_id IS NOT NULL;

-- Verification
SELECT 'User Activity Table Fixed' as status;
SELECT COUNT(*) as activity_count FROM public.user_activity;
SELECT DISTINCT activity_type FROM public.user_activity;
