-- Create treatment categories table
CREATE TABLE IF NOT EXISTS treatment_categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create treatments table
CREATE TABLE IF NOT EXISTS treatments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    category_id UUID REFERENCES treatment_categories(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    base_price DECIMAL(10,2) DEFAULT 0,
    duration_minutes INTEGER DEFAULT 60,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    consent_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create treatment add-ons table
CREATE TABLE IF NOT EXISTS treatment_addons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    treatment_id UUID REFERENCES treatments(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration_minutes INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    consent_text TEXT,
    for_leads_only BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    date_of_birth DATE,
    address TEXT,
    city VARCHAR(255),
    state VARCHAR(100),
    zip_code VARCHAR(20),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(50),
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
    treatment_id UUID REFERENCES treatments(id) ON DELETE SET NULL,
    staff_member_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Medical Information
    is_pregnant BOOLEAN DEFAULT false,
    is_nursing BOOLEAN DEFAULT false,
    has_allergies BOOLEAN DEFAULT false,
    allergies_description TEXT,
    current_medications TEXT,
    skin_conditions TEXT,
    recent_procedures TEXT,
    medical_notes TEXT,
    
    -- Treatment Information
    treatment_goals TEXT,
    previous_treatments TEXT,
    skin_concerns TEXT,
    
    -- Selected add-ons (JSON array of addon IDs)
    selected_addons JSONB DEFAULT '[]'::jsonb,
    total_amount DECIMAL(10,2) DEFAULT 0,
    
    -- Consent and Completion
    consent_signed BOOLEAN DEFAULT false,
    consent_signature TEXT,
    consent_date TIMESTAMP WITH TIME ZONE,
    form_completed_by TEXT,
    
    -- Track client status at time of form
    client_status_at_time VARCHAR(20) DEFAULT 'lead',
    
    -- Form status
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'cancelled')),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create client visits table for tracking visit history
CREATE TABLE IF NOT EXISTS client_visits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    visit_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    visit_type VARCHAR(50) DEFAULT 'consultation',
    treatment_id UUID REFERENCES treatments(id) ON DELETE SET NULL,
    staff_member_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    notes TEXT,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_treatments_category ON treatments(category_id);
CREATE INDEX IF NOT EXISTS idx_treatment_addons_treatment ON treatment_addons(treatment_id);
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients(phone);
CREATE INDEX IF NOT EXISTS idx_first_visit_forms_client ON first_visit_forms(client_id);
CREATE INDEX IF NOT EXISTS idx_first_visit_forms_location ON first_visit_forms(location_id);
CREATE INDEX IF NOT EXISTS idx_client_visits_client ON client_visits(client_id);
CREATE INDEX IF NOT EXISTS idx_client_visits_location ON client_visits(location_id);

-- Enable RLS on all tables
ALTER TABLE treatment_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE first_visit_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_visits ENABLE ROW LEVEL SECURITY;

-- RLS Policies for treatment categories (readable by all authenticated users)
CREATE POLICY "treatment_categories_select" ON treatment_categories
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "treatment_categories_insert" ON treatment_categories
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office')
        )
    );

CREATE POLICY "treatment_categories_update" ON treatment_categories
    FOR UPDATE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office')
        )
    );

-- RLS Policies for treatments (readable by all authenticated users)
CREATE POLICY "treatments_select" ON treatments
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "treatments_insert" ON treatments
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office')
        )
    );

CREATE POLICY "treatments_update" ON treatments
    FOR UPDATE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office')
        )
    );

-- RLS Policies for treatment add-ons (readable by all authenticated users)
CREATE POLICY "treatment_addons_select" ON treatment_addons
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "treatment_addons_insert" ON treatment_addons
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office')
        )
    );

CREATE POLICY "treatment_addons_update" ON treatment_addons
    FOR UPDATE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office')
        )
    );

-- RLS Policies for clients (location-based access)
CREATE POLICY "clients_select" ON clients
    FOR SELECT TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND (
                up.role IN ('admin', 'office') OR
                (up.role IN ('aesthetician', 'consultant') AND ula.location_id IS NOT NULL)
            )
        )
    );

CREATE POLICY "clients_insert" ON clients
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office', 'aesthetician', 'consultant')
        )
    );

CREATE POLICY "clients_update" ON clients
    FOR UPDATE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'office', 'aesthetician', 'consultant')
        )
    );

-- RLS Policies for first visit forms (location-based access)
CREATE POLICY "first_visit_forms_select" ON first_visit_forms
    FOR SELECT TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND (
                up.role IN ('admin', 'office') OR
                (up.role IN ('aesthetician', 'consultant') AND 
                 (ula.location_id = first_visit_forms.location_id OR up.view_all_locations = true))
            )
        )
    );

CREATE POLICY "first_visit_forms_insert" ON first_visit_forms
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles up
            LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND (
                up.role IN ('admin', 'office') OR
                (up.role IN ('aesthetician', 'consultant') AND 
                 (ula.location_id = first_visit_forms.location_id OR up.view_all_locations = true))
            )
        )
    );

CREATE POLICY "first_visit_forms_update" ON first_visit_forms
    FOR UPDATE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND (
                up.role IN ('admin', 'office') OR
                (up.role IN ('aesthetician', 'consultant') AND 
                 (ula.location_id = first_visit_forms.location_id OR up.view_all_locations = true))
            )
        )
    );

-- RLS Policies for client visits (location-based access)
CREATE POLICY "client_visits_select" ON client_visits
    FOR SELECT TO authenticated USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND (
                up.role IN ('admin', 'office') OR
                (up.role IN ('aesthetician', 'consultant') AND 
                 (ula.location_id = client_visits.location_id OR up.view_all_locations = true))
            )
        )
    );

CREATE POLICY "client_visits_insert" ON client_visits
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles up
            LEFT JOIN user_location_assignments ula ON up.id = ula.user_id
            WHERE up.id = auth.uid()
            AND (
                up.role IN ('admin', 'office') OR
                (up.role IN ('aesthetician', 'consultant') AND 
                 (ula.location_id = client_visits.location_id OR up.view_all_locations = true))
            )
        )
    );

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_treatment_categories_updated_at BEFORE UPDATE ON treatment_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_treatments_updated_at BEFORE UPDATE ON treatments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_treatment_addons_updated_at BEFORE UPDATE ON treatment_addons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_first_visit_forms_updated_at BEFORE UPDATE ON first_visit_forms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_client_visits_updated_at BEFORE UPDATE ON client_visits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to update client visit count
CREATE OR REPLACE FUNCTION update_client_visit_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE clients 
        SET total_visits = total_visits + 1,
            updated_at = NOW()
        WHERE id = NEW.client_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE clients 
        SET total_visits = GREATEST(total_visits - 1, 0),
            updated_at = NOW()
        WHERE id = OLD.client_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_client_visit_count_trigger
    AFTER INSERT OR DELETE ON client_visits
    FOR EACH ROW EXECUTE FUNCTION update_client_visit_count();

-- Create function to auto-update client status based on visits
CREATE OR REPLACE FUNCTION update_client_status()
RETURNS TRIGGER AS $$
BEGIN
    -- If client has 5+ visits, upgrade to member status
    IF NEW.total_visits >= 5 AND NEW.status = 'lead' THEN
        NEW.status = 'member';
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_client_status_trigger
    BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_client_status();

COMMIT;
