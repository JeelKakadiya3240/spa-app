-- Comprehensive fix script for user_location_assignments table
-- This ensures the table has proper structure, indexes, and constraints

-- Step 1: Create user_location_assignments table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_location_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    location_id UUID NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    assigned_until TIMESTAMP WITH TIME ZONE,
    assigned_by UUID,
    CONSTRAINT user_location_assignments_user_location_unique 
        UNIQUE (user_id, location_id)
);

-- Step 2: Add foreign key constraints if they don't exist
DO $$
BEGIN
    -- Foreign key to user_profiles
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_location_assignments_user_id_fkey'
        AND table_name = 'user_location_assignments'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD CONSTRAINT user_location_assignments_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added foreign key constraint for user_id';
    END IF;

    -- Foreign key to locations
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_location_assignments_location_id_fkey'
        AND table_name = 'user_location_assignments'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD CONSTRAINT user_location_assignments_location_id_fkey 
        FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added foreign key constraint for location_id';
    END IF;

    -- Foreign key to user_profiles for assigned_by
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_location_assignments_assigned_by_fkey'
        AND table_name = 'user_location_assignments'
    ) THEN
        ALTER TABLE user_location_assignments 
        ADD CONSTRAINT user_location_assignments_assigned_by_fkey 
        FOREIGN KEY (assigned_by) REFERENCES user_profiles(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added foreign key constraint for assigned_by';
    END IF;
END $$;

-- Step 3: Create indexes for better performance
DO $$
BEGIN
    -- Index on user_id
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_user_id'
    ) THEN
        CREATE INDEX idx_user_location_assignments_user_id 
        ON user_location_assignments (user_id);
        RAISE NOTICE 'Created index on user_id';
    END IF;

    -- Index on location_id
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_location_id'
    ) THEN
        CREATE INDEX idx_user_location_assignments_location_id 
        ON user_location_assignments (location_id);
        RAISE NOTICE 'Created index on location_id';
    END IF;

    -- Index on is_active
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_is_active'
    ) THEN
        CREATE INDEX idx_user_location_assignments_is_active 
        ON user_location_assignments (is_active);
        RAISE NOTICE 'Created index on is_active';
    END IF;

    -- Composite index on user_id and is_active
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_user_active'
    ) THEN
        CREATE INDEX idx_user_location_assignments_user_active 
        ON user_location_assignments (user_id, is_active) 
        WHERE is_active = true;
        RAISE NOTICE 'Created composite index on user_id and is_active';
    END IF;

    -- Composite index on location_id and is_active
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_location_active'
    ) THEN
        CREATE INDEX idx_user_location_assignments_location_active 
        ON user_location_assignments (location_id, is_active);
        RAISE NOTICE 'Created composite index on location_id and is_active';
    END IF;

    -- Index on assigned_at for audit purposes
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_assigned_at'
    ) THEN
        CREATE INDEX idx_user_location_assignments_assigned_at 
        ON user_location_assignments (assigned_at);
        RAISE NOTICE 'Created index on assigned_at';
    END IF;

    -- Index on assigned_until for tracking expired assignments
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_assigned_until'
    ) THEN
        CREATE INDEX idx_user_location_assignments_assigned_until 
        ON user_location_assignments (assigned_until);
        RAISE NOTICE 'Created index on assigned_until';
    END IF;

    -- Composite index for audit queries
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_audit'
    ) THEN
        CREATE INDEX idx_user_location_assignments_audit 
        ON user_location_assignments (assigned_until, is_active);
        RAISE NOTICE 'Created audit index on assigned_until and is_active';
    END IF;

    -- Composite index for active assignments
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_active'
    ) THEN
        CREATE INDEX idx_user_location_assignments_active 
        ON user_location_assignments (user_id, is_active, assigned_at);
        RAISE NOTICE 'Created active assignments index';
    END IF;

    -- Composite index for efficient lookups
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'public' 
        AND tablename = 'user_location_assignments' 
        AND indexname = 'idx_user_location_assignments_composite'
    ) THEN
        CREATE INDEX idx_user_location_assignments_composite 
        ON user_location_assignments (user_id, location_id);
        RAISE NOTICE 'Created composite index on user_id and location_id';
    END IF;
END $$;

-- Step 4: Clean up any duplicate assignments (fixed UUID handling)
WITH duplicates AS (
    SELECT 
        user_id, 
        location_id,
        array_agg(id ORDER BY assigned_at ASC) as all_ids,
        COUNT(*) as duplicate_count
    FROM user_location_assignments
    WHERE is_active = true
    GROUP BY user_id, location_id
    HAVING COUNT(*) > 1
)
UPDATE user_location_assignments 
SET is_active = false, 
    assigned_until = now()
WHERE id IN (
    SELECT unnest(all_ids[2:]) -- Keep the first (oldest) assignment, deactivate the rest
    FROM duplicates
);

-- Step 5: Verify the final state
SELECT 
    'Final verification' as step,
    COUNT(*) as total_assignments,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_assignments,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_assignments,
    COUNT(DISTINCT user_id) as users_with_assignments,
    COUNT(DISTINCT location_id) as locations_with_assignments
FROM user_location_assignments;

-- Step 6: Show table structure
SELECT 
    'Table structure' as step,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'user_location_assignments'
ORDER BY ordinal_position;

-- Step 7: Show constraints
SELECT 
    'Table constraints' as step,
    constraint_name,
    constraint_type
FROM information_schema.table_constraints 
WHERE table_schema = 'public' 
AND table_name = 'user_location_assignments'
ORDER BY constraint_name;

-- Step 8: Show indexes
SELECT 
    'Table indexes' as step,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename = 'user_location_assignments'
ORDER BY indexname;
