-- Create sample locations for testing
INSERT INTO locations (name, slug, address, city, state, zip_code, phone, email, is_active) VALUES
('Downtown Spa', 'downtown-spa', '123 Main Street', 'New York', 'NY', '10001', '(555) 123-4567', 'downtown@jsospa.com', true),
('Uptown Wellness', 'uptown-wellness', '456 Park Avenue', 'New York', 'NY', '10021', '(555) 234-5678', 'uptown@jsospa.com', true),
('Brooklyn Heights', 'brooklyn-heights', '789 Heights Blvd', 'Brooklyn', 'NY', '11201', '(555) 345-6789', 'brooklyn@jsospa.com', true),
('Queens Center', 'queens-center', '321 Queens Plaza', 'Queens', 'NY', '11101', '(555) 456-7890', 'queens@jsospa.com', true)
ON CONFLICT (slug) DO NOTHING;
