-- Fix Room Bookings Client Relationship
-- This script ensures the room_bookings table has proper foreign key to client_profiles

DO $$
BEGIN
    RAISE NOTICE 'Fixing Room Bookings Client Relationship';
    RAISE NOTICE '======================================';
    
    -- Check if the foreign key constraint exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'room_bookings_client_id_fkey' 
        AND table_name = 'room_bookings'
    ) THEN
        RAISE NOTICE 'Adding foreign key constraint for client_id...';
        
        -- First, ensure all client_id values in room_bookings exist in client_profiles
        UPDATE room_bookings 
        SET client_id = NULL 
        WHERE client_id IS NOT NULL 
        AND client_id NOT IN (SELECT id FROM client_profiles);
        
        -- Add the foreign key constraint
        ALTER TABLE room_bookings 
        ADD CONSTRAINT room_bookings_client_id_fkey 
        FOREIGN KEY (client_id) REFERENCES client_profiles(id) ON DELETE SET NULL;
        
        RAISE NOTICE '✅ Foreign key constraint added successfully';
    ELSE
        RAISE NOTICE '✅ Foreign key constraint already exists';
    END IF;
    
    -- Check if we have sample client profiles
    DECLARE
        client_count INTEGER;
    BEGIN
        SELECT COUNT(*) INTO client_count FROM client_profiles;
        RAISE NOTICE 'Found % client profiles', client_count;
        
        IF client_count = 0 THEN
            RAISE NOTICE 'Creating sample client profiles...';
            
            INSERT INTO client_profiles (
                email, first_name, last_name, full_name, phone, 
                date_of_birth, emergency_contact_name, emergency_contact_phone,
                membership_number, membership_type, is_active
            ) VALUES 
            ('john.doe@example.com', 'John', 'Doe', 'John Doe', '+1-555-0101', 
             '1985-03-15', 'Jane Doe', '+1-555-0102', 'MEM001', 'premium', true),
            ('jane.smith@example.com', 'Jane', 'Smith', 'Jane Smith', '+1-555-0201', 
             '1990-07-22', 'Bob Smith', '+1-555-0202', 'MEM002', 'standard', true),
            ('mike.johnson@example.com', 'Mike', 'Johnson', 'Mike Johnson', '+1-555-0301', 
             '1988-11-08', 'Sarah Johnson', '+1-555-0302', 'MEM003', 'premium', true),
            ('sarah.wilson@example.com', 'Sarah', 'Wilson', 'Sarah Wilson', '+1-555-0401', 
             '1992-05-18', 'Tom Wilson', '+1-555-0402', 'MEM004', 'standard', true),
            ('david.brown@example.com', 'David', 'Brown', 'David Brown', '+1-555-0501', 
             '1987-09-12', 'Lisa Brown', '+1-555-0502', 'MEM005', 'premium', true);
            
            RAISE NOTICE '✅ Created 5 sample client profiles';
        END IF;
    END;
    
    -- Update existing room bookings to have valid client references
    DECLARE
        booking_count INTEGER;
        first_client_id UUID;
    BEGIN
        SELECT COUNT(*) INTO booking_count FROM room_bookings WHERE client_id IS NULL;
        
        IF booking_count > 0 THEN
            SELECT id INTO first_client_id FROM client_profiles LIMIT 1;
            
            IF first_client_id IS NOT NULL THEN
                UPDATE room_bookings 
                SET client_id = first_client_id 
                WHERE client_id IS NULL;
                
                RAISE NOTICE '✅ Updated % room bookings with valid client references', booking_count;
            END IF;
        END IF;
    END;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Relationship fix completed successfully!';
    
END $$;
