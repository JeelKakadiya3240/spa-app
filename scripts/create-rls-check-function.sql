-- Create a function to check RLS status
CREATE OR REPLACE FUNCTION check_rls_status(table_name text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result json;
BEGIN
    SELECT json_build_object(
        'table_name', table_name,
        'rls_enabled', pg_class.relrowsecurity,
        'rls_forced', pg_class.relforcerowsecurity,
        'owner', pg_user.usename,
        'policies_count', (
            SELECT count(*) 
            FROM pg_policies 
            WHERE tablename = table_name
        )
    )
    INTO result
    FROM pg_class
    JOIN pg_namespace ON pg_class.relnamespace = pg_namespace.oid
    JOIN pg_user ON pg_class.relowner = pg_user.usesysid
    WHERE pg_class.relname = table_name
    AND pg_namespace.nspname = 'public';
    
    RETURN result;
END;
$$;
