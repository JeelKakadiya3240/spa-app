-- Create user activity tracking table for multi-location insights
CREATE TABLE IF NOT EXISTS public.user_activity (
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
CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON public.user_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_location_id ON public.user_activity(location_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_type ON public.user_activity(activity_type);
CREATE INDEX IF NOT EXISTS idx_user_activity_created_at ON public.user_activity(created_at);

-- Enable RLS
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view their own activity" ON public.user_activity;
DROP POLICY IF EXISTS "Admins can view all activity" ON public.user_activity;

CREATE POLICY "Users can view their own activity" ON public.user_activity
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all activity" ON public.user_activity
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Insert some sample activity data
INSERT INTO public.user_activity (user_id, location_id, activity_type, activity_description, metadata)
SELECT 
    up.id,
    up.current_location_id,
    'login',
    'User logged into system',
    jsonb_build_object('timestamp', NOW(), 'method', 'password')
FROM public.user_profiles up
WHERE up.current_location_id IS NOT NULL
ON CONFLICT DO NOTHING;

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

-- Verification
SELECT 'User Activity Table Created' as status;
SELECT COUNT(*) as activity_count FROM public.user_activity;
