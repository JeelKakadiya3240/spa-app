-- Create a PostgreSQL function to handle user profile updates with proper JSONB handling
-- This function will be called via Supabase RPC to avoid type casting issues

CREATE OR REPLACE FUNCTION update_user_profile(
    user_id uuid,
    update_data jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result_record user_profiles%ROWTYPE;
    sql_query text;
    key text;
    value jsonb;
BEGIN
    -- Start building the UPDATE query
    sql_query := 'UPDATE user_profiles SET ';
    
    -- Add each field from update_data to the query
    FOR key, value IN SELECT * FROM jsonb_each(update_data)
    LOOP
        -- Handle different data types appropriately
        CASE key
            WHEN 'location_ids' THEN
                -- Handle location_ids as JSONB array
                sql_query := sql_query || key || ' = $1.' || key || '::jsonb, ';
            WHEN 'updated_at' THEN
                -- Handle timestamp
                sql_query := sql_query || key || ' = ($1.' || key || ')::timestamp, ';
            WHEN 'is_active', 'view_all_locations' THEN
                -- Handle boolean fields
                sql_query := sql_query || key || ' = ($1.' || key || ')::boolean, ';
            ELSE
                -- Handle text fields
                sql_query := sql_query || key || ' = $1.' || key || '::text, ';
        END CASE;
    END LOOP;
    
    -- Remove the trailing comma and space
    sql_query := rtrim(sql_query, ', ');
    
    -- Add the WHERE clause
    sql_query := sql_query || ' WHERE id = $2 RETURNING *';
    
    -- Execute the dynamic query
    EXECUTE sql_query USING update_data, user_id INTO result_record;
    
    -- Return the updated record as JSONB
    RETURN row_to_json(result_record)::jsonb;
    
EXCEPTION
    WHEN OTHERS THEN
        -- Log the error and re-raise
        RAISE EXCEPTION 'Error updating user profile: %', SQLERRM;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_user_profile(uuid, jsonb) TO authenticated;

-- Test the function with the problematic user
DO $$
DECLARE
    test_data jsonb := '{
        "first_name": "test",
        "last_name": "User", 
        "role": "office",
        "is_active": true,
        "view_all_locations": false,
        "location_ids": ["eef8dc30-5e34-4c12-9c98-771ee37290b7", "550e8400-e29b-41d4-a716-446655440002"],
        "current_location_id": "550e8400-e29b-41d4-a716-446655440002",
        "updated_at": "2025-01-07T00:00:00.000Z"
    }';
    result jsonb;
BEGIN
    -- Test the function
    SELECT update_user_profile('2678b8b5-c92f-47d7-b8ec-8b7ce18029a7'::uuid, test_data) INTO result;
    
    RAISE NOTICE 'Function test successful. Result: %', result;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Function test failed: %', SQLERRM;
END;
$$;
