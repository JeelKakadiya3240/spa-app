-- Create treatments management tables
CREATE TABLE IF NOT EXISTS treatment_categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS treatments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    category_id UUID REFERENCES treatment_categories(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    duration_minutes INTEGER,
    base_price DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    consent_text TEXT,
    medical_requirements JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create add-ons management tables (treatment-specific, leads only)
CREATE TABLE IF NOT EXISTS treatment_addons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    treatment_id UUID REFERENCES treatments(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    duration_minutes INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    consent_text TEXT,
    -- Add-ons are only for leads, not members
    for_leads_only BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create clients table (enhanced from previous)
CREATE TABLE IF NOT EXISTS clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    status VARCHAR(20) DEFAULT 'lead' CHECK (status IN ('lead', 'member')),
    total_visits INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create first visit forms table
CREATE TABLE IF NOT EXISTS first_visit_forms (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    treatment_id UUID REFERENCES treatments(id),
    staff_member_id UUID REFERENCES user_profiles(id),
    
    -- Medical Information (filled by client on iPad)
    is_pregnant BOOLEAN,
    is_nursing BOOLEAN,
    has_allergies BOOLEAN,
    allergies_description TEXT,
    current_medications TEXT,
    skin_conditions TEXT,
    recent_procedures TEXT,
    medical_notes TEXT,
    
    -- Treatment Information (filled by client on iPad)
    treatment_goals TEXT,
    previous_treatments TEXT,
    skin_concerns TEXT,
    
    -- Selected add-ons (only for leads, treatment-specific)
    selected_addons JSONB DEFAULT '[]',
    total_amount DECIMAL(10,2),
    
    -- Consent and Completion (filled by client on iPad)
    consent_signed BOOLEAN DEFAULT false,
    consent_signature TEXT,
    consent_date TIMESTAMP WITH TIME ZONE,
    form_completed_by UUID REFERENCES user_profiles(id),
    
    -- Track if client was lead or member when form was filled
    client_status_at_time VARCHAR(20) DEFAULT 'lead',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create client visits tracking
CREATE TABLE IF NOT EXISTS client_visits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    visit_type VARCHAR(50) DEFAULT 'consultation' CHECK (visit_type IN ('consultation', 'treatment', 'follow_up')),
    treatment_id UUID REFERENCES treatments(id),
    visit_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    staff_member_id UUID REFERENCES user_profiles(id),
    notes TEXT,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create contracts table for members
CREATE TABLE IF NOT EXISTS client_contracts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    contract_type VARCHAR(100),
    treatment_id UUID REFERENCES treatments(id),
    
    -- Package details
    total_sessions INTEGER NOT NULL,
    used_sessions INTEGER DEFAULT 0,
    remaining_sessions INTEGER GENERATED ALWAYS AS (total_sessions - used_sessions) STORED,
    
    -- Pricing and dates
    total_amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    start_date DATE NOT NULL,
    expiration_date DATE,
    
    -- Status
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'completed')),
    
    -- Contract details
    contract_terms TEXT,
    signed_date TIMESTAMP WITH TIME ZONE,
    signed_by UUID REFERENCES user_profiles(id),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default treatment categories
INSERT INTO treatment_categories (name, description, display_order) VALUES
('Facial', 'Facial treatments and skincare services', 1),
('Body', 'Body treatments and wellness services', 2),
('Laser', 'Laser treatments and advanced procedures', 3)
ON CONFLICT DO NOTHING;

-- Insert sample treatments (you can modify these via admin panel)
INSERT INTO treatments (category_id, name, description, duration_minutes, base_price, consent_text) 
SELECT 
    tc.id,
    treatment_data.name,
    treatment_data.description,
    treatment_data.duration_minutes,
    treatment_data.base_price,
    treatment_data.consent_text
FROM treatment_categories tc
CROSS JOIN (
    VALUES 
    ('Facial', 'LED Facial', 'Light therapy facial treatment', 60, 150.00, 'LED light therapy may cause eye sensitivity. Please inform us of any photosensitivity conditions.'),
    ('Facial', 'Microneedling', 'Collagen induction therapy', 90, 250.00, 'Microneedling may cause temporary redness and sensitivity. Avoid sun exposure for 24 hours post-treatment.'),
    ('Facial', 'Chemical Peel', 'Exfoliating chemical treatment', 45, 200.00, 'Chemical peels may cause peeling, redness, and sensitivity. Follow all aftercare instructions carefully.')
) AS treatment_data(category, name, description, duration_minutes, base_price, consent_text)
WHERE tc.name = treatment_data.category
ON CONFLICT DO NOTHING;

-- Insert sample add-ons (treatment-specific, for leads only)
INSERT INTO treatment_addons (treatment_id, name, description, price, duration_minutes, consent_text)
SELECT 
    t.id,
    addon_data.name,
    addon_data.description,
    addon_data.price,
    addon_data.duration_minutes,
    addon_data.consent_text
FROM treatments t
CROSS JOIN (
    VALUES 
    -- LED Facial specific add-ons
    ('LED Facial', 'Hydrating Serum Upgrade', 'Premium hydrating serum application', 25.00, 10, 'Serum may cause temporary tingling sensation.'),
    ('LED Facial', 'Eye Treatment Add-on', 'Specialized LED treatment for eye area', 35.00, 15, 'Avoid looking directly at LED lights during treatment.'),
    ('LED Facial', 'Take-home LED Mask', 'Professional LED mask for home use', 150.00, 0, 'Follow all home use instructions carefully.'),
    
    -- Microneedling specific add-ons
    ('Microneedling', 'PRP Enhancement', 'Platelet-rich plasma application', 200.00, 30, 'PRP requires blood draw and processing. Additional consent required.'),
    ('Microneedling', 'Vitamin C Infusion', 'High-concentration vitamin C serum', 50.00, 10, 'May cause temporary redness or sensitivity.'),
    ('Microneedling', 'Recovery Kit', 'Professional aftercare products', 75.00, 0, 'Follow all aftercare instructions for best results.'),
    
    -- Chemical Peel specific add-ons
    ('Chemical Peel', 'Enzyme Booster', 'Additional enzyme treatment', 40.00, 15, 'May increase peeling and sensitivity.'),
    ('Chemical Peel', 'Calming Mask', 'Soothing post-peel treatment', 30.00, 20, 'Helps reduce post-treatment irritation.'),
    ('Chemical Peel', 'Home Care System', 'Complete post-peel skincare regimen', 120.00, 0, 'Essential for proper healing and results.')
) AS addon_data(treatment_name, name, description, price, duration_minutes, consent_text)
WHERE t.name = addon_data.treatment_name
ON CONFLICT DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients(phone);
CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
CREATE INDEX IF NOT EXISTS idx_first_visit_forms_client_id ON first_visit_forms(client_id);
CREATE INDEX IF NOT EXISTS idx_first_visit_forms_location_id ON first_visit_forms(location_id);
CREATE INDEX IF NOT EXISTS idx_client_visits_client_id ON client_visits(client_id);
CREATE INDEX IF NOT EXISTS idx_client_visits_location_id ON client_visits(location_id);
CREATE INDEX IF NOT EXISTS idx_client_contracts_client_id ON client_contracts(client_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment_id ON treatment_addons(treatment_id);

-- Enable RLS
ALTER TABLE treatment_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE first_visit_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_contracts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (FIXED)
CREATE POLICY "Users can view treatment categories" ON treatment_categories FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can view treatments" ON treatments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can view treatment addons" ON treatment_addons FOR SELECT USING (auth.role() = 'authenticated');

-- Admin policies for treatment management (FIXED)
CREATE POLICY "Admins can manage treatment categories" ON treatment_categories FOR ALL USING (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'office')
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'office')
    )
);

CREATE POLICY "Admins can manage treatments" ON treatments FOR ALL USING (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'office')
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'office')
    )
);

CREATE POLICY "Admins can manage treatment addons" ON treatment_addons FOR ALL USING (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'office')
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'office')
    )
);

-- Client data policies (location-based access) (FIXED)
CREATE POLICY "Users can view clients in their locations" ON clients FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id IN (
                SELECT DISTINCT fvf.location_id 
                FROM first_visit_forms fvf 
                WHERE fvf.client_id = clients.id
            )
        )
    )
);

CREATE POLICY "Users can create clients" ON clients FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'office', 'aesthetician', 'consultant')
    )
);

CREATE POLICY "Users can update clients in their locations" ON clients FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id IN (
                SELECT DISTINCT fvf.location_id 
                FROM first_visit_forms fvf 
                WHERE fvf.client_id = clients.id
            )
        )
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id IN (
                SELECT DISTINCT fvf.location_id 
                FROM first_visit_forms fvf 
                WHERE fvf.client_id = clients.id
            )
        )
    )
);

-- First visit forms policies (FIXED)
CREATE POLICY "Users can view first visit forms in their locations" ON first_visit_forms FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id = first_visit_forms.location_id
        )
    )
);

CREATE POLICY "Users can create first visit forms in their locations" ON first_visit_forms FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id = location_id
        )
    )
);

-- Client visits policies (FIXED)
CREATE POLICY "Users can view client visits in their locations" ON client_visits FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id = client_visits.location_id
        )
    )
);

CREATE POLICY "Users can create client visits in their locations" ON client_visits FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id = location_id
        )
    )
);

-- Client contracts policies (FIXED)
CREATE POLICY "Users can view client contracts in their locations" ON client_contracts FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id = client_contracts.location_id
        )
    )
);

CREATE POLICY "Users can create client contracts in their locations" ON client_contracts FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM user_profiles up
        LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
        WHERE up.id = auth.uid()
        AND (
            up.role IN ('admin', 'office') 
            OR up.view_all_locations = true
            OR ula.location_id = location_id
        )
    )
);

-- Add trigger to update client visit count
CREATE OR REPLACE FUNCTION update_client_visit_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE clients 
    SET total_visits = (
        SELECT COUNT(*) 
        FROM client_visits 
        WHERE client_id = NEW.client_id
    ),
    updated_at = NOW()
    WHERE id = NEW.client_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_client_visit_count
    AFTER INSERT ON client_visits
    FOR EACH ROW
    EXECUTE FUNCTION update_client_visit_count();

-- Add trigger to check for 4th visit notification
CREATE OR REPLACE FUNCTION check_lead_conversion_opportunity()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if this is the 4th visit for a lead
    IF (SELECT status FROM clients WHERE id = NEW.client_id) = 'lead' 
       AND (SELECT total_visits FROM clients WHERE id = NEW.client_id) >= 4 THEN
        
        -- Insert notification for staff (you can implement notification system later)
        INSERT INTO user_activity (
            user_id, 
            location_id, 
            activity_type, 
            activity_description,
            metadata
        ) VALUES (
            NEW.staff_member_id,
            NEW.location_id,
            'conversion_opportunity',
            'Client has reached 4+ visits as lead - conversion opportunity',
            jsonb_build_object(
                'client_id', NEW.client_id,
                'visit_count', (SELECT total_visits FROM clients WHERE id = NEW.client_id)
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_lead_conversion
    AFTER INSERT ON client_visits
    FOR EACH ROW
    EXECUTE FUNCTION check_lead_conversion_opportunity();
