-- Seed data for Room and Equipment Management System
-- Phase 1: Initial room types and equipment

-- Insert Room Types
INSERT INTO room_types (name, description, color, icon, allows_multiple_rooms) VALUES
('Facial Room', 'Multi-purpose rooms with built-in facial equipment for facials, red light therapy, microneedling, and chemical peels', '#10B981', 'sparkles', true),
('Wellness Room', 'Shared wellness space containing sauna and red light bed equipment (exclusive booking)', '#8B5CF6', 'heart', false),
('Laser Room', 'Dedicated room for all laser treatments (facial and body) with variable durations', '#EF4444', 'zap', false)
ON CONFLICT (name) DO NOTHING;

-- Insert Equipment Types
INSERT INTO equipment (name, description, is_portable) VALUES
-- Built-in Facial Room Equipment
('Red Light Therapy Equipment', 'Built-in red light therapy equipment for facial treatments', false),
('Microneedling Equipment', 'Professional microneedling equipment built into facial rooms', false),
('Chemical Peel Equipment', 'Chemical peel application equipment and supplies', false),
('Basic Facial Equipment', 'Standard facial treatment equipment (steamers, extractors, etc.)', false),

-- Wellness Room Equipment
('Sauna Equipment', 'Infrared sauna equipment in wellness room', false),
('Red Light Bed', 'Full-body red light therapy bed in wellness room', false),

-- Laser Room Equipment
('Laser Machine', 'Professional laser equipment for facial and body treatments', false)
ON CONFLICT (name) DO NOTHING;
