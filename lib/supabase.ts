import { createClient } from '@supabase/supabase-js'

// Environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Create a Supabase client for client-side operations
export const createClient = () => {
  return createClient(supabaseUrl, supabaseAnonKey)
}

// Create a Supabase client with service role for server-side operations
export const createServiceRoleClient = () => {
  if (!supabaseServiceRoleKey) {
    console.warn('⚠️ SUPABASE_SERVICE_ROLE_KEY not found, using anon key')
    return createClient(supabaseUrl, supabaseAnonKey)
  }
  return createClient(supabaseUrl, supabaseServiceRoleKey)
}

// Default client instance for backward compatibility
export const supabase = createClient()

// Test database connection
export async function testDatabaseConnection(): Promise<{
  success: boolean
  error?: string
  details?: any
}> {
  try {
    console.log('🔍 [SUPABASE] Testing database connection...')
    
    const client = createServiceRoleClient()
    
    // Simple query to test connection
    const { data, error } = await client
      .from('treatments')
      .select('id')
      .limit(1)
    
    if (error) {
      console.error('❌ [SUPABASE] Database connection failed:', error)
      return {
        success: false,
        error: error.message,
        details: error
      }
    }
    
    console.log('✅ [SUPABASE] Database connection successful')
    return {
      success: true,
      details: { recordCount: data?.length || 0 }
    }
    
  } catch (error) {
    console.error('❌ [SUPABASE] Connection test error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown connection error',
      details: error
    }
  }
}

// Get database info
export async function getDatabaseInfo(): Promise<{
  success: boolean
  info?: any
  error?: string
}> {
  try {
    const client = createServiceRoleClient()
    
    // Get basic table info
    const { data, error } = await client
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .in('table_name', ['treatments', 'treatment_categories', 'locations'])
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      info: {
        tables: data || [],
        url: supabaseUrl,
        hasServiceRole: !!supabaseServiceRoleKey
      }
    }
    
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
