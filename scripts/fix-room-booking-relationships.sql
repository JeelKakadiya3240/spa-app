-- Fix room booking relationships and table structure
-- This script will recreate the room_bookings table with proper relationships

-- First, let's check what tables exist and their structure
DO $$
DECLARE
    user_table_name text;
    client_table_name text;
    room_table_name text;
BEGIN
    RAISE NOTICE 'Checking existing tables...';
    
    -- Check for user tables (could be users, user_profiles, etc.)
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'users') THEN
        user_table_name := 'users';
        RAISE NOTICE 'Found user table: users';
    ELSIF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        user_table_name := 'user_profiles';
        RAISE NOTICE 'Found user table: user_profiles';
    ELSIF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profiles') THEN
        user_table_name := 'profiles';
        RAISE NOTICE 'Found user table: profiles';
    ELSE
        RAISE NOTICE 'No user table found';
    END IF;
    
    -- Check for client tables
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'client_profiles') THEN
        client_table_name := 'client_profiles';
        RAISE NOTICE 'Found client table: client_profiles';
    ELSIF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'clients') THEN
        client_table_name := 'clients';
        RAISE NOTICE 'Found client table: clients';
    ELSE
        RAISE NOTICE 'No client table found';
    END IF;
    
    -- Check for room tables
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'rooms') THEN
        room_table_name := 'rooms';
        RAISE NOTICE 'Found room table: rooms';
    ELSE
        RAISE NOTICE 'No room table found';
    END IF;
    
    -- Store these in a temporary table for later use
    CREATE TEMP TABLE IF NOT EXISTS table_mappings (
        table_type text,
        table_name text
    );
    
    DELETE FROM table_mappings;
    
    IF user_table_name IS NOT NULL THEN
        INSERT INTO table_mappings VALUES ('user', user_table_name);
    END IF;
    
    IF client_table_name IS NOT NULL THEN
        INSERT INTO table_mappings VALUES ('client', client_table_name);
    END IF;
    
    IF room_table_name IS NOT NULL THEN
        INSERT INTO table_mappings VALUES ('room', room_table_name);
    END IF;
END $$;

-- Show all available tables for reference
SELECT 'Available tables:' as info;
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- Drop existing room_bookings table if it exists
DROP TABLE IF EXISTS room_bookings CASCADE;

-- Create room_bookings table with correct structure
CREATE TABLE room_bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id uuid,
    client_id uuid,
    staff_id uuid,
    title text NOT NULL,
    description text,
    start_time timestamptz NOT NULL,
    end_time timestamptz NOT NULL,
    booking_type text NOT NULL DEFAULT 'appointment',
    status text NOT NULL DEFAULT 'scheduled',
    notes text,
    created_at timestamptz DEFAULT NOW(),
    updated_at timestamptz DEFAULT NOW(),
    created_by uuid,
    
    -- Constraints
    CONSTRAINT room_bookings_start_before_end CHECK (start_time < end_time),
    CONSTRAINT room_bookings_booking_type_check CHECK (booking_type IN ('appointment', 'treatment', 'consultation', 'maintenance', 'blocked')),
    CONSTRAINT room_bookings_status_check CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'))
);

-- Add foreign key constraints based on what tables actually exist
DO $$
DECLARE
    user_table text;
    client_table text;
    room_table text;
BEGIN
    -- Get the actual table names
    SELECT table_name INTO user_table FROM table_mappings WHERE table_type = 'user';
    SELECT table_name INTO client_table FROM table_mappings WHERE table_type = 'client';
    SELECT table_name INTO room_table FROM table_mappings WHERE table_type = 'room';
    
    -- Add room_id foreign key if rooms table exists
    IF room_table IS NOT NULL THEN
        EXECUTE format('ALTER TABLE room_bookings ADD CONSTRAINT fk_room_bookings_room_id FOREIGN KEY (room_id) REFERENCES %I(id) ON DELETE CASCADE', room_table);
        RAISE NOTICE 'Added foreign key constraint for room_id referencing %', room_table;
    ELSE
        RAISE NOTICE 'Skipped room_id foreign key - no room table found';
    END IF;
    
    -- Add client_id foreign key if client table exists
    IF client_table IS NOT NULL THEN
        EXECUTE format('ALTER TABLE room_bookings ADD CONSTRAINT fk_room_bookings_client_id FOREIGN KEY (client_id) REFERENCES %I(id) ON DELETE SET NULL', client_table);
        RAISE NOTICE 'Added foreign key constraint for client_id referencing %', client_table;
    ELSE
        RAISE NOTICE 'Skipped client_id foreign key - no client table found';
    END IF;
    
    -- Add staff_id foreign key if user table exists
    IF user_table IS NOT NULL THEN
        EXECUTE format('ALTER TABLE room_bookings ADD CONSTRAINT fk_room_bookings_staff_id FOREIGN KEY (staff_id) REFERENCES %I(id) ON DELETE SET NULL', user_table);
        RAISE NOTICE 'Added foreign key constraint for staff_id referencing %', user_table;
    ELSE
        RAISE NOTICE 'Skipped staff_id foreign key - no user table found';
    END IF;
    
    -- Add created_by foreign key if user table exists
    IF user_table IS NOT NULL THEN
        EXECUTE format('ALTER TABLE room_bookings ADD CONSTRAINT fk_room_bookings_created_by FOREIGN KEY (created_by) REFERENCES %I(id) ON DELETE SET NULL', user_table);
        RAISE NOTICE 'Added foreign key constraint for created_by referencing %', user_table;
    ELSE
        RAISE NOTICE 'Skipped created_by foreign key - no user table found';
    END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX idx_room_bookings_room_id ON room_bookings(room_id);
CREATE INDEX idx_room_bookings_client_id ON room_bookings(client_id);
CREATE INDEX idx_room_bookings_staff_id ON room_bookings(staff_id);
CREATE INDEX idx_room_bookings_start_time ON room_bookings(start_time);
CREATE INDEX idx_room_bookings_end_time ON room_bookings(end_time);
CREATE INDEX idx_room_bookings_status ON room_bookings(status);
CREATE INDEX idx_room_bookings_booking_type ON room_bookings(booking_type);

-- Create function to check room availability
CREATE OR REPLACE FUNCTION check_room_availability(
    p_room_id uuid,
    p_start_time timestamptz,
    p_end_time timestamptz,
    p_exclude_booking_id uuid DEFAULT NULL
)
RETURNS boolean AS $$
BEGIN
    RETURN NOT EXISTS (
        SELECT 1 FROM room_bookings
        WHERE room_id = p_room_id
        AND status NOT IN ('cancelled', 'no_show')
        AND (
            (start_time <= p_start_time AND end_time > p_start_time) OR
            (start_time < p_end_time AND end_time >= p_end_time) OR
            (start_time >= p_start_time AND end_time <= p_end_time)
        )
        AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
    );
END;
$$ LANGUAGE plpgsql;

-- Create function to get room bookings for a date range
CREATE OR REPLACE FUNCTION get_room_bookings(
    p_room_id uuid DEFAULT NULL,
    p_start_date date DEFAULT CURRENT_DATE,
    p_end_date date DEFAULT CURRENT_DATE + INTERVAL '7 days'
)
RETURNS TABLE (
    id uuid,
    room_id uuid,
    client_id uuid,
    staff_id uuid,
    title text,
    description text,
    start_time timestamptz,
    end_time timestamptz,
    booking_type text,
    status text,
    notes text,
    created_at timestamptz
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        rb.id,
        rb.room_id,
        rb.client_id,
        rb.staff_id,
        rb.title,
        rb.description,
        rb.start_time,
        rb.end_time,
        rb.booking_type,
        rb.status,
        rb.notes,
        rb.created_at
    FROM room_bookings rb
    WHERE (p_room_id IS NULL OR rb.room_id = p_room_id)
    AND rb.start_time >= p_start_date::timestamptz
    AND rb.start_time < (p_end_date + INTERVAL '1 day')::timestamptz
    ORDER BY rb.start_time;
END;
$$ LANGUAGE plpgsql;

-- Insert sample data only if the required tables exist
DO $$
DECLARE
    sample_room_id uuid;
    sample_client_id uuid;
    sample_staff_id uuid;
    user_table text;
    client_table text;
    room_table text;
BEGIN
    -- Get the actual table names
    SELECT table_name INTO user_table FROM table_mappings WHERE table_type = 'user';
    SELECT table_name INTO client_table FROM table_mappings WHERE table_type = 'client';
    SELECT table_name INTO room_table FROM table_mappings WHERE table_type = 'room';
    
    RAISE NOTICE 'Creating sample data with tables: user=%, client=%, room=%', user_table, client_table, room_table;
    
    -- Get or create a sample room
    IF room_table IS NOT NULL THEN
        EXECUTE format('SELECT id FROM %I WHERE is_active = true LIMIT 1', room_table) INTO sample_room_id;
        
        IF sample_room_id IS NULL THEN
            RAISE NOTICE 'No active rooms found, will create sample booking without room reference';
        ELSE
            RAISE NOTICE 'Found sample room: %', sample_room_id;
        END IF;
    END IF;
    
    -- Get or create a sample client
    IF client_table IS NOT NULL THEN
        EXECUTE format('SELECT id FROM %I WHERE is_active = true LIMIT 1', client_table) INTO sample_client_id;
        
        IF sample_client_id IS NULL THEN
            RAISE NOTICE 'No active clients found, creating sample client...';
            
            -- Try to create a sample client with proper full_name
            BEGIN
                EXECUTE format('
                    INSERT INTO %I (
                        id,
                        email, 
                        phone, 
                        first_name, 
                        last_name, 
                        full_name,
                        membership_number,
                        qr_code,
                        is_active,
                        total_visits,
                        marketing_consent,
                        created_at,
                        updated_at
                    )
                    VALUES (
                        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
                    )
                    RETURNING id', client_table)
                USING 
                    'aa0e8400-e29b-41d4-a716-446655440001',
                    'test.client@email.com',
                    '555-0002',
                    'Test',
                    'Client',
                    'Test Client',
                    'SPA-2025-000001',
                    'QR12345678',
                    true,
                    0,
                    false,
                    NOW(),
                    NOW()
                INTO sample_client_id;
                
                RAISE NOTICE 'Created sample client: %', sample_client_id;
            EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE 'Could not create sample client: %', SQLERRM;
            END;
        ELSE
            RAISE NOTICE 'Found sample client: %', sample_client_id;
        END IF;
    END IF;
    
    -- Get sample staff if user table exists
    IF user_table IS NOT NULL THEN
        EXECUTE format('SELECT id FROM %I WHERE is_active = true LIMIT 1', user_table) INTO sample_staff_id;
        
        IF sample_staff_id IS NULL THEN
            RAISE NOTICE 'No active staff found';
        ELSE
            RAISE NOTICE 'Found sample staff: %', sample_staff_id;
        END IF;
    END IF;
    
    -- Insert sample bookings
    BEGIN
        INSERT INTO room_bookings (
            room_id, 
            client_id, 
            staff_id, 
            title, 
            description, 
            start_time, 
            end_time, 
            booking_type, 
            status
        ) VALUES
        (
            sample_room_id,
            sample_client_id,
            sample_staff_id,
            'Facial Treatment',
            'Deep cleansing facial treatment',
            NOW() + INTERVAL '1 hour',
            NOW() + INTERVAL '2 hours',
            'treatment',
            'scheduled'
        ),
        (
            sample_room_id,
            sample_client_id,
            sample_staff_id,
            'Massage Therapy',
            'Relaxing full body massage',
            NOW() + INTERVAL '3 hours',
            NOW() + INTERVAL '4 hours',
            'treatment',
            'confirmed'
        ),
        (
            sample_room_id,
            NULL,
            sample_staff_id,
            'Room Maintenance',
            'Weekly deep cleaning',
            NOW() + INTERVAL '5 hours',
            NOW() + INTERVAL '6 hours',
            'maintenance',
            'scheduled'
        );
        
        RAISE NOTICE 'Sample bookings created successfully!';
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not create sample bookings: %', SQLERRM;
    END;
END $$;

-- Clean up temporary table
DROP TABLE IF EXISTS table_mappings;

-- Display final status
DO $$
DECLARE
    booking_count integer;
BEGIN
    SELECT COUNT(*) INTO booking_count FROM room_bookings;
    
    RAISE NOTICE 'Room booking system setup complete!';
    RAISE NOTICE 'Table created: room_bookings';
    RAISE NOTICE 'Functions created: check_room_availability, get_room_bookings';
    RAISE NOTICE 'Total bookings created: %', booking_count;
END $$;
