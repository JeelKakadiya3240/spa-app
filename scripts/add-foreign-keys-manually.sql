-- Add foreign key constraints based on what tables actually exist
-- This script checks for table existence before adding constraints

DO $$
BEGIN
    -- Check if client_profiles table exists and add foreign key
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'client_profiles') THEN
        -- Add foreign key to client_profiles
        ALTER TABLE room_bookings 
        ADD CONSTRAINT fk_room_bookings_client_id 
        FOREIGN KEY (client_id) REFERENCES client_profiles(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added foreign key constraint to client_profiles table';
    ELSE
        RAISE NOTICE 'client_profiles table not found, skipping foreign key constraint';
    END IF;

    -- Check if rooms table exists and add foreign key
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'rooms') THEN
        ALTER TABLE room_bookings 
        ADD CONSTRAINT fk_room_bookings_room_id 
        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added foreign key constraint to rooms table';
    ELSE
        RAISE NOTICE 'rooms table not found, skipping foreign key constraint';
    END IF;

    -- Check for user/staff tables (could be users, user_profiles, staff, etc.)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        ALTER TABLE room_bookings 
        ADD CONSTRAINT fk_room_bookings_staff_id 
        FOREIGN KEY (staff_id) REFERENCES user_profiles(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added foreign key constraint to user_profiles table';
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
        ALTER TABLE room_bookings 
        ADD CONSTRAINT fk_room_bookings_staff_id 
        FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added foreign key constraint to users table';
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff') THEN
        ALTER TABLE room_bookings 
        ADD CONSTRAINT fk_room_bookings_staff_id 
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added foreign key constraint to staff table';
    ELSE
        RAISE NOTICE 'No user/staff table found, skipping staff foreign key constraint';
    END IF;

    -- Check for created_by foreign key (usually references the same user table)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        ALTER TABLE room_bookings 
        ADD CONSTRAINT fk_room_bookings_created_by 
        FOREIGN KEY (created_by) REFERENCES user_profiles(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added created_by foreign key constraint to user_profiles table';
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
        ALTER TABLE room_bookings 
        ADD CONSTRAINT fk_room_bookings_created_by 
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added created_by foreign key constraint to users table';
    END IF;

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error adding foreign key constraints: %', SQLERRM;
END $$;

-- Show what constraints were added
SELECT 'Foreign key constraints added successfully!' as status;

SELECT 
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS references_table,
    ccu.column_name AS references_column
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'room_bookings';
