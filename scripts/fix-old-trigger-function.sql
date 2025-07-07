-- Fix the old trigger function that references the removed is_available column

-- Drop the old trigger first, then the function
DROP TRIGGER IF EXISTS trigger_auto_associate_treatment_addons ON location_treatments;
DROP TRIGGER IF EXISTS auto_associate_treatment_addons_trigger ON location_treatments;

-- Now drop the function (no dependencies left)
DROP FUNCTION IF EXISTS auto_associate_treatment_addons();

-- Create a new simplified version that works with our refined system
CREATE OR REPLACE FUNCTION auto_associate_treatment_addons()
RETURNS TRIGGER AS $$
BEGIN
    -- Only auto-associate when a treatment is activated (is_active = true)
    IF NEW.is_active = true AND (OLD IS NULL OR OLD.is_active = false) THEN
        -- Get all addons for this treatment and create associations
        INSERT INTO treatment_addon_associations (treatment_id, addon_id, location_id, is_active)
        SELECT 
            NEW.treatment_id,
            ta.addon_id,
            NEW.location_id,
            false  -- Start as inactive, let user activate manually
        FROM treatment_addons ta
        WHERE ta.treatment_id = NEW.treatment_id
        AND NOT EXISTS (
            -- Don't create duplicates
            SELECT 1 FROM treatment_addon_associations taa
            WHERE taa.treatment_id = NEW.treatment_id
            AND taa.addon_id = ta.addon_id
            AND taa.location_id = NEW.location_id
        );
        
        RAISE NOTICE 'Auto-associated addons for treatment % at location %', NEW.treatment_id, NEW.location_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
CREATE TRIGGER auto_associate_treatment_addons_trigger
    AFTER INSERT OR UPDATE ON location_treatments
    FOR EACH ROW
    EXECUTE FUNCTION auto_associate_treatment_addons();

-- Verify the fix worked
SELECT 
    'Trigger Fix Status' as status,
    COUNT(*) as trigger_count
FROM information_schema.triggers 
WHERE event_object_table = 'location_treatments'
AND trigger_name = 'auto_associate_treatment_addons_trigger';
