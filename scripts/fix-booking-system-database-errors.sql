-- Fix Booking System Database Errors
-- This script addresses the specific errors shown in the system audit

-- 1. Fix room_bookings table - add missing booking_date column
DO $$
BEGIN
    -- Check if booking_date column exists, if not add it
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'room_bookings' 
        AND column_name = 'booking_date'
    ) THEN
        ALTER TABLE room_bookings ADD COLUMN booking_date DATE;
        
        -- Update existing records to extract date from start_time
        UPDATE room_bookings 
        SET booking_date = start_time::date 
        WHERE booking_date IS NULL AND start_time IS NOT NULL;
        
        -- Make it NOT NULL after updating existing records
        ALTER TABLE room_bookings ALTER COLUMN booking_date SET NOT NULL;
        
        -- Add index for performance
        CREATE INDEX IF NOT EXISTS idx_room_bookings_booking_date ON room_bookings(booking_date);
        
        RAISE NOTICE 'Added booking_date column to room_bookings table';
    ELSE
        RAISE NOTICE 'booking_date column already exists in room_bookings table';
    END IF;
END $$;

-- 2. Fix appointments table - ensure proper relationship with client_profiles
DO $$
BEGIN
    -- Check if the foreign key constraint exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'appointments_client_id_fkey' 
        AND table_name = 'appointments'
    ) THEN
        -- Add the foreign key constraint
        ALTER TABLE appointments 
        ADD CONSTRAINT appointments_client_id_fkey 
        FOREIGN KEY (client_id) REFERENCES client_profiles(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added foreign key constraint between appointments and client_profiles';
    ELSE
        RAISE NOTICE 'Foreign key constraint already exists between appointments and client_profiles';
    END IF;
END $$;

-- 3. Ensure all required columns exist in appointments table
DO $$
BEGIN
    -- Add missing columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'appointment_date') THEN
        ALTER TABLE appointments ADD COLUMN appointment_date DATE NOT NULL DEFAULT CURRENT_DATE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'appointment_time') THEN
        ALTER TABLE appointments ADD COLUMN appointment_time TIME NOT NULL DEFAULT '09:00:00';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'duration') THEN
        ALTER TABLE appointments ADD COLUMN duration INTEGER DEFAULT 60;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'total_amount') THEN
        ALTER TABLE appointments ADD COLUMN total_amount DECIMAL(10,2) DEFAULT 0.00;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'payment_status') THEN
        ALTER TABLE appointments ADD COLUMN payment_status VARCHAR(50) DEFAULT 'pending';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'status') THEN
        ALTER TABLE appointments ADD COLUMN status VARCHAR(50) DEFAULT 'scheduled';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'notes') THEN
        ALTER TABLE appointments ADD COLUMN notes TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'location_id') THEN
        ALTER TABLE appointments ADD COLUMN location_id UUID REFERENCES locations(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'treatment_id') THEN
        ALTER TABLE appointments ADD COLUMN treatment_id UUID REFERENCES treatments(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'staff_id') THEN
        ALTER TABLE appointments ADD COLUMN staff_id UUID REFERENCES user_profiles(id);
    END IF;
END $$;

-- 4. Ensure client_profiles table has all required columns
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'full_name') THEN
        ALTER TABLE client_profiles ADD COLUMN full_name VARCHAR(255);
        -- Update full_name from first_name and last_name
        UPDATE client_profiles SET full_name = CONCAT(first_name, ' ', last_name) WHERE full_name IS NULL;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'membership_number') THEN
        ALTER TABLE client_profiles ADD COLUMN membership_number VARCHAR(50) UNIQUE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'qr_code') THEN
        ALTER TABLE client_profiles ADD COLUMN qr_code VARCHAR(100) UNIQUE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'total_visits') THEN
        ALTER TABLE client_profiles ADD COLUMN total_visits INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_profiles' AND column_name = 'last_visit') THEN
        ALTER TABLE client_profiles ADD COLUMN last_visit TIMESTAMPTZ;
    END IF;
END $$;

-- 5. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_appointments_client_id ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date_time ON appointments(appointment_date, appointment_time);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_room_bookings_room_date ON room_bookings(room_id, booking_date);
CREATE INDEX IF NOT EXISTS idx_room_bookings_status ON room_bookings(status);

-- 6. Update any existing data to ensure consistency
UPDATE appointments SET 
    appointment_date = COALESCE(appointment_date, CURRENT_DATE),
    appointment_time = COALESCE(appointment_time, '09:00:00'),
    status = COALESCE(status, 'scheduled'),
    payment_status = COALESCE(payment_status, 'pending'),
    total_amount = COALESCE(total_amount, 0.00),
    duration = COALESCE(duration, 60)
WHERE appointment_date IS NULL OR appointment_time IS NULL;

-- 7. Refresh the schema cache
NOTIFY pgrst, 'reload schema';

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ Database schema fixes completed successfully!';
    RAISE NOTICE '✅ Fixed room_bookings.booking_date column';
    RAISE NOTICE '✅ Fixed appointments -> client_profiles relationship';
    RAISE NOTICE '✅ Added all required columns and constraints';
    RAISE NOTICE '✅ Created performance indexes';
END $$;
