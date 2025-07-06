-- Create Sample JSO Spa Locations
-- This script will insert sample location data for testing

-- Insert sample locations only if the table is empty
INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, website, description, is_active)
SELECT * FROM (VALUES
    ('JSO Spa Downtown', 'jso-spa-downtown', '123 Main Street', 'Jacksonville', 'FL', '32202', '(904) 555-0101', 'downtown@jsospa.com', 'https://jsospa.com/downtown', 'Our flagship location in the heart of downtown Jacksonville', true),
    ('JSO Spa Beaches', 'jso-spa-beaches', '456 Ocean Boulevard', 'Jacksonville Beach', 'FL', '32250', '(904) 555-0102', 'beaches@jsospa.com', 'https://jsospa.com/beaches', 'Relaxing spa treatments with ocean views', true),
    ('JSO Spa Southside', 'jso-spa-southside', '789 Southside Drive', 'Jacksonville', 'FL', '32207', '(904) 555-0103', 'southside@jsospa.com', 'https://jsospa.com/southside', 'Modern spa facility in the Southside district', true),
    ('JSO Spa Riverside', 'jso-spa-riverside', '321 Park Street', 'Jacksonville', 'FL', '32204', '(904) 555-0104', 'riverside@jsospa.com', 'https://jsospa.com/riverside', 'Historic charm meets modern wellness', true),
    ('JSO Spa Mandarin', 'jso-spa-mandarin', '654 San Jose Boulevard', 'Jacksonville', 'FL', '32223', '(904) 555-0105', 'mandarin@jsospa.com', 'https://jsospa.com/mandarin', 'Tranquil spa in the Mandarin area', true),
    ('JSO Spa Orange Park', 'jso-spa-orange-park', '987 Kingsley Avenue', 'Orange Park', 'FL', '32073', '(904) 555-0106', 'orangepark@jsospa.com', 'https://jsospa.com/orange-park', 'Serving the Orange Park community', true),
    ('JSO Spa Ponte Vedra', 'jso-spa-ponte-vedra', '147 A1A North', 'Ponte Vedra Beach', 'FL', '32082', '(904) 555-0107', 'pontevedra@jsospa.com', 'https://jsospa.com/ponte-vedra', 'Luxury spa experience in Ponte Vedra', true),
    ('JSO Spa Fleming Island', 'jso-spa-fleming-island', '258 Town Center Parkway', 'Fleming Island', 'FL', '32003', '(904) 555-0108', 'flemingisland@jsospa.com', 'https://jsospa.com/fleming-island', 'Full-service spa in Fleming Island', true)
) AS sample_data(name, slug, address, city, state, zip_code, phone, email, website, description, is_active)
WHERE NOT EXISTS (SELECT 1 FROM locations LIMIT 1);

-- Show results
DO $$
DECLARE
    location_count INTEGER;
    active_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO location_count FROM locations;
    SELECT COUNT(*) INTO active_count FROM locations WHERE is_active = true;
    
    RAISE NOTICE '📊 SAMPLE DATA RESULTS:';
    RAISE NOTICE '   📍 Total locations: %', location_count;
    RAISE NOTICE '   ✅ Active locations: %', active_count;
    
    IF location_count > 0 THEN
        RAISE NOTICE '   ✅ Sample data created successfully!';
        RAISE NOTICE '   🔄 You can now refresh your locations page';
    ELSE
        RAISE NOTICE '   ⚠️  No data was inserted - table may already have data';
    END IF;
END $$;

-- Show the created locations
SELECT 
    'Created Locations:' as info_type,
    name,
    slug,
    city,
    state,
    is_active
FROM locations 
ORDER BY name;
