-- Add sample treatment addons for testing
-- This script creates realistic add-ons that can be used with your treatments

BEGIN;

-- First, let's see what treatments we have to work with
SELECT 'Available treatments for addon associations:' as info;
SELECT id, name FROM treatments WHERE is_active = true ORDER BY name;

-- Clear any existing sample data (optional - remove this if you want to keep existing addons)
-- DELETE FROM treatment_addons WHERE name LIKE '%Sample%' OR name IN (
--     'Hot Towel Treatment', 'Aromatherapy Enhancement', 'Extended Relaxation', 
--     'Scalp Massage Add-on', 'Cooling Gel Mask'
-- );

-- Insert general add-ons (not tied to specific treatments)
INSERT INTO treatment_addons (
    id, name, description, duration, base_price, treatment_id, is_active, created_at, updated_at
) VALUES 
(
    gen_random_uuid(),
    'Hot Towel Treatment',
    'Relaxing hot towel application to open pores and enhance treatment effectiveness',
    10,
    15.00,
    NULL, -- General addon, not tied to specific treatment
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Aromatherapy Enhancement',
    'Essential oil aromatherapy to enhance relaxation and therapeutic benefits',
    5,
    20.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Extended Relaxation Time',
    'Additional 15 minutes of relaxation time in our quiet room',
    15,
    25.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Scalp Massage Add-on',
    'Therapeutic scalp massage to promote circulation and relaxation',
    10,
    18.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Cooling Gel Mask',
    'Soothing cooling gel mask to reduce inflammation and refresh skin',
    15,
    22.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'LED Light Therapy',
    'Advanced LED light therapy for enhanced skin rejuvenation',
    20,
    35.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Vitamin C Serum Boost',
    'High-potency vitamin C serum application for brightening and antioxidant protection',
    5,
    28.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Collagen Infusion Mask',
    'Premium collagen mask to boost skin elasticity and hydration',
    20,
    40.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Deep Cleansing Boost',
    'Enhanced deep pore cleansing with specialized extraction tools',
    15,
    30.00,
    NULL,
    true,
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    'Hydration Serum Treatment',
    'Intensive hydrating serum application for dry or mature skin',
    10,
    25.00,
    NULL,
    true,
    NOW(),
    NOW()
);

-- Now let's try to associate some addons with specific treatments if they exist
DO $$
DECLARE
    facial_treatment_id UUID;
    massage_treatment_id UUID;
    body_treatment_id UUID;
BEGIN
    -- Try to find some common treatment types and associate relevant addons
    
    -- Look for facial treatments
    SELECT id INTO facial_treatment_id 
    FROM treatments 
    WHERE LOWER(name) LIKE '%facial%' 
       OR LOWER(name) LIKE '%skin%' 
       OR LOWER(name) LIKE '%cleansing%'
    LIMIT 1;
    
    -- Look for massage treatments
    SELECT id INTO massage_treatment_id 
    FROM treatments 
    WHERE LOWER(name) LIKE '%massage%' 
       OR LOWER(name) LIKE '%relaxation%'
    LIMIT 1;
    
    -- Look for body treatments
    SELECT id INTO body_treatment_id 
    FROM treatments 
    WHERE LOWER(name) LIKE '%body%' 
       OR LOWER(name) LIKE '%wrap%'
    LIMIT 1;
    
    -- Associate facial-specific addons
    IF facial_treatment_id IS NOT NULL THEN
        UPDATE treatment_addons 
        SET treatment_id = facial_treatment_id 
        WHERE name IN ('LED Light Therapy', 'Vitamin C Serum Boost', 'Collagen Infusion Mask', 'Deep Cleansing Boost');
        
        RAISE NOTICE 'Associated facial addons with treatment ID: %', facial_treatment_id;
    END IF;
    
    -- Associate massage-specific addons
    IF massage_treatment_id IS NOT NULL THEN
        UPDATE treatment_addons 
        SET treatment_id = massage_treatment_id 
        WHERE name IN ('Hot Towel Treatment', 'Aromatherapy Enhancement', 'Extended Relaxation Time');
        
        RAISE NOTICE 'Associated massage addons with treatment ID: %', massage_treatment_id;
    END IF;
    
    -- Associate body treatment addons
    IF body_treatment_id IS NOT NULL THEN
        UPDATE treatment_addons 
        SET treatment_id = body_treatment_id 
        WHERE name IN ('Hydration Serum Treatment', 'Cooling Gel Mask');
        
        RAISE NOTICE 'Associated body treatment addons with treatment ID: %', body_treatment_id;
    END IF;
    
END $$;

-- Show what we created
SELECT 'Sample addons created:' as info;
SELECT 
    name,
    description,
    duration || ' min' as duration,
    '$' || base_price as price,
    CASE 
        WHEN treatment_id IS NOT NULL THEN 
            (SELECT name FROM treatments WHERE id = treatment_addons.treatment_id)
        ELSE 'General Add-on'
    END as associated_treatment,
    is_active
FROM treatment_addons 
ORDER BY 
    CASE WHEN treatment_id IS NULL THEN 0 ELSE 1 END,
    name;

-- Show summary
SELECT 
    'Summary:' as info,
    COUNT(*) as total_addons,
    COUNT(CASE WHEN treatment_id IS NOT NULL THEN 1 END) as treatment_specific,
    COUNT(CASE WHEN treatment_id IS NULL THEN 1 END) as general_addons,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_addons
FROM treatment_addons;

COMMIT;

SELECT 'Sample treatment addons added successfully!' as result;
