-- Room Booking System Tables (Fixed - Handles Existing Triggers)
-- This creates the complete booking system with conflict detection

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_room_bookings_updated_at ON room_bookings;
DROP TRIGGER IF EXISTS update_equipment_bookings_updated_at ON equipment_bookings;
DROP TRIGGER IF EXISTS update_booking_conflicts_updated_at ON booking_conflicts;

-- Room Bookings Table
CREATE TABLE IF NOT EXISTS room_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    client_id UUID REFERENCES client_profiles(id) ON DELETE CASCADE,
    staff_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Booking Details
    booking_type VARCHAR(50) NOT NULL DEFAULT 'appointment', -- 'appointment', 'maintenance', 'blocked'
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Time Slots
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'cancelled', 'completed', 'no_show'
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Constraints
    CONSTRAINT valid_time_range CHECK (end_time > start_time),
    CONSTRAINT valid_booking_type CHECK (booking_type IN ('appointment', 'maintenance', 'blocked')),
    CONSTRAINT valid_status CHECK (status IN ('confirmed', 'cancelled', 'completed', 'no_show'))
);

-- Equipment Bookings Table (for portable equipment)
CREATE TABLE IF NOT EXISTS equipment_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    room_booking_id UUID NOT NULL REFERENCES room_bookings(id) ON DELETE CASCADE,
    
    -- Booking Details
    quantity_reserved INTEGER NOT NULL DEFAULT 1,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'reserved', -- 'reserved', 'in_use', 'returned', 'cancelled'
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_quantity CHECK (quantity_reserved > 0),
    CONSTRAINT valid_equipment_status CHECK (status IN ('reserved', 'in_use', 'returned', 'cancelled')),
    CONSTRAINT valid_equipment_time_range CHECK (end_time > start_time)
);

-- Treatment Room Requirements (which treatments need which room types)
CREATE TABLE IF NOT EXISTS treatment_room_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treatment_id UUID NOT NULL REFERENCES treatments(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
    
    -- Requirement Details
    is_required BOOLEAN NOT NULL DEFAULT true,
    is_preferred BOOLEAN NOT NULL DEFAULT false,
    priority INTEGER NOT NULL DEFAULT 1, -- 1 = highest priority
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    UNIQUE(treatment_id, room_type_id),
    CONSTRAINT valid_priority CHECK (priority > 0)
);

-- Booking Conflicts Log (for tracking and resolving conflicts)
CREATE TABLE IF NOT EXISTS booking_conflicts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Conflict Details
    conflict_type VARCHAR(100) NOT NULL, -- 'room_double_booking', 'equipment_shortage', 'staff_unavailable'
    severity VARCHAR(50) NOT NULL DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
    
    -- Related Records
    room_booking_id UUID REFERENCES room_bookings(id) ON DELETE CASCADE,
    conflicting_booking_id UUID REFERENCES room_bookings(id) ON DELETE CASCADE,
    equipment_id UUID REFERENCES equipment(id) ON DELETE CASCADE,
    
    -- Conflict Description
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Resolution
    status VARCHAR(50) NOT NULL DEFAULT 'unresolved', -- 'unresolved', 'resolved', 'ignored'
    resolution_notes TEXT,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_conflict_type CHECK (conflict_type IN ('room_double_booking', 'equipment_shortage', 'staff_unavailable', 'maintenance_conflict')),
    CONSTRAINT valid_severity CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    CONSTRAINT valid_conflict_status CHECK (status IN ('unresolved', 'resolved', 'ignored'))
);

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_room_bookings_room_time ON room_bookings(room_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_room_bookings_status ON room_bookings(status);
CREATE INDEX IF NOT EXISTS idx_room_bookings_appointment ON room_bookings(appointment_id);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_equipment_time ON equipment_bookings(equipment_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_equipment_bookings_status ON equipment_bookings(status);
CREATE INDEX IF NOT EXISTS idx_booking_conflicts_status ON booking_conflicts(status);
CREATE INDEX IF NOT EXISTS idx_booking_conflicts_severity ON booking_conflicts(severity);

-- Functions for Conflict Detection
CREATE OR REPLACE FUNCTION check_room_availability(
    p_room_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    conflict_count INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO conflict_count
    FROM room_bookings
    WHERE room_id = p_room_id
      AND status NOT IN ('cancelled')
      AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
      AND (
          (start_time <= p_start_time AND end_time > p_start_time) OR
          (start_time < p_end_time AND end_time >= p_end_time) OR
          (start_time >= p_start_time AND end_time <= p_end_time)
      );
    
    RETURN conflict_count = 0;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION check_equipment_availability(
    p_equipment_id UUID,
    p_quantity_needed INTEGER,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    total_quantity INTEGER;
    reserved_quantity INTEGER;
    available_quantity INTEGER;
BEGIN
    -- Get total quantity of equipment (from room_equipment table)
    SELECT COALESCE(SUM(quantity), 0)
    INTO total_quantity
    FROM room_equipment
    WHERE equipment_id = p_equipment_id
      AND is_active = true;
    
    -- If equipment is built-in (not portable), it's always available with its room
    SELECT COUNT(*)
    INTO reserved_quantity
    FROM equipment e
    WHERE e.id = p_equipment_id
      AND e.is_portable = false;
    
    IF reserved_quantity > 0 THEN
        RETURN true; -- Built-in equipment is always available with room
    END IF;
    
    -- For portable equipment, check reservations
    SELECT COALESCE(SUM(quantity_reserved), 0)
    INTO reserved_quantity
    FROM equipment_bookings eb
    JOIN room_bookings rb ON eb.room_booking_id = rb.id
    WHERE eb.equipment_id = p_equipment_id
      AND eb.status NOT IN ('cancelled', 'returned')
      AND rb.status NOT IN ('cancelled')
      AND (p_exclude_booking_id IS NULL OR rb.id != p_exclude_booking_id)
      AND (
          (eb.start_time <= p_start_time AND eb.end_time > p_start_time) OR
          (eb.start_time < p_end_time AND eb.end_time >= p_end_time) OR
          (eb.start_time >= p_start_time AND eb.end_time <= p_end_time)
      );
    
    available_quantity := total_quantity - reserved_quantity;
    
    RETURN available_quantity >= p_quantity_needed;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers (after dropping existing ones)
CREATE TRIGGER update_room_bookings_updated_at
    BEFORE UPDATE ON room_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_equipment_bookings_updated_at
    BEFORE UPDATE ON equipment_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_booking_conflicts_updated_at
    BEFORE UPDATE ON booking_conflicts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Sample Data for Testing
INSERT INTO treatment_room_requirements (treatment_id, room_type_id, is_required, is_preferred, priority)
SELECT 
    t.id as treatment_id,
    rt.id as room_type_id,
    true as is_required,
    true as is_preferred,
    1 as priority
FROM treatments t
CROSS JOIN room_types rt
WHERE t.name LIKE '%Massage%' AND rt.name = 'Massage Room'
   OR t.name LIKE '%Facial%' AND rt.name = 'Facial Room'
   OR t.name LIKE '%Peel%' AND rt.name = 'Facial Room'
ON CONFLICT (treatment_id, room_type_id) DO NOTHING;

COMMENT ON TABLE room_bookings IS 'Tracks all room reservations including appointments, maintenance, and blocked time';
COMMENT ON TABLE equipment_bookings IS 'Tracks portable equipment reservations linked to room bookings';
COMMENT ON TABLE treatment_room_requirements IS 'Defines which room types are required/preferred for each treatment';
COMMENT ON TABLE booking_conflicts IS 'Logs and tracks booking conflicts for resolution';
