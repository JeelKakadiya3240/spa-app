import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Environment variables with validation
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// Validate environment variables
function validateEnvironmentVariables() {
  const missing = []
  
  if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL')
  if (!supabaseAnonKey) missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  
  if (missing.length > 0) {
    console.error('❌ [SUPABASE] Missing environment variables:', missing)
    return { isValid: false, missing }
  }
  
  // Validate URL format
  try {
    new URL(supabaseUrl)
  } catch (error) {
    console.error('❌ [SUPABASE] Invalid SUPABASE_URL format:', supabaseUrl)
    return { isValid: false, missing: ['NEXT_PUBLIC_SUPABASE_URL (invalid format)'] }
  }
  
  return { isValid: true, missing: [] }
}

// Create a Supabase client for client-side operations
export function createClient() {
  const validation = validateEnvironmentVariables()
  
  if (!validation.isValid) {
    throw new Error(`Missing Supabase environment variables: ${validation.missing.join(', ')}`)
  }
  
  return createSupabaseClient(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}

// Create a Supabase client with service role for server-side operations
export function createServiceRoleClient() {
  const validation = validateEnvironmentVariables()
  
  if (!validation.isValid) {
    throw new Error(`Missing Supabase environment variables: ${validation.missing.join(', ')}`)
  }
  
  // Use service role key if available, otherwise fall back to anon key
  const key = supabaseServiceRoleKey || supabaseAnonKey!
  
  if (!supabaseServiceRoleKey) {
    console.warn('⚠️ [SUPABASE] Using anon key instead of service role key')
  }
  
  return createSupabaseClient(supabaseUrl!, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Export supabase as named export for compatibility
export const supabase = createClient()

// Test database connection with improved error handling
export async function testDatabaseConnection(): Promise<{
  success: boolean
  error?: string
  details?: any
}> {
  try {
    console.log('🔍 [SUPABASE] Testing database connection...')
    
    // First validate environment variables
    const validation = validateEnvironmentVariables()
    if (!validation.isValid) {
      return {
        success: false,
        error: `Missing environment variables: ${validation.missing.join(', ')}`,
        details: { missing: validation.missing }
      }
    }
    
    const client = createServiceRoleClient()
    
    // Try a simple query to test connection
    const { data, error, count } = await client
      .from('treatments')
      .select('id', { count: 'exact' })
      .limit(1)
    
    if (error) {
      console.error('❌ [SUPABASE] Database connection failed:', error)
      
      // Handle specific error types
      if (error.code === 'PGRST106' || error.message.includes('relation') || error.message.includes('does not exist')) {
        return {
          success: false,
          error: 'Database tables not found - database may not be set up',
          details: {
            code: error.code,
            hint: error.hint,
            details: error.details,
            message: error.message,
            suggestion: 'Run the database setup scripts to create required tables'
          }
        }
      }
      
      // Handle authentication errors
      if (error.code === '401' || error.message.includes('JWT')) {
        return {
          success: false,
          error: 'Authentication failed - check your API keys',
          details: {
            code: error.code,
            message: error.message,
            suggestion: 'Verify NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY'
          }
        }
      }
      
      return {
        success: false,
        error: error.message,
        details: {
          code: error.code,
          hint: error.hint,
          details: error.details
        }
      }
    }
    
    console.log('✅ [SUPABASE] Database connection successful')
    return {
      success: true,
      details: { 
        recordCount: data?.length || 0,
        totalCount: count || 0,
        url: supabaseUrl!.replace(/\/.*/, '/***') // Hide sensitive parts
      }
    }
    
  } catch (error) {
    console.error('❌ [SUPABASE] Connection test error:', error)
    
    // Handle different types of errors
    if (error instanceof SyntaxError && error.message.includes('JSON')) {
      return {
        success: false,
        error: 'Invalid JSON response from Supabase - check URL and credentials',
        details: {
          originalError: error.message,
          type: 'JSON_PARSE_ERROR',
          suggestion: 'Verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are correct'
        }
      }
    }
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        success: false,
        error: 'Network error connecting to Supabase',
        details: {
          originalError: error.message,
          type: 'NETWORK_ERROR',
          suggestion: 'Check internet connection and Supabase URL'
        }
      }
    }
    
    if (error instanceof Error && error.message.includes('Missing Supabase environment variables')) {
      return {
        success: false,
        error: error.message,
        details: {
          type: 'ENVIRONMENT_ERROR',
          suggestion: 'Set up your .env.local file with correct Supabase credentials'
        }
      }
    }
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown connection error',
      details: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        stack: error instanceof Error ? error.stack : undefined
      }
    }
  }
}

// Validate environment configuration
export function validateEnvironment(): {
  isValid: boolean
  missing: string[]
  present: string[]
} {
  const required = [
    { key: 'NEXT_PUBLIC_SUPABASE_URL', value: supabaseUrl },
    { key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', value: supabaseAnonKey }
  ]
  
  const optional = [
    { key: 'SUPABASE_SERVICE_ROLE_KEY', value: supabaseServiceRoleKey }
  ]
  
  const missing = required.filter(env => !env.value).map(env => env.key)
  const present = [...required, ...optional].filter(env => env.value).map(env => env.key)
  
  return {
    isValid: missing.length === 0,
    missing,
    present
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

// Default export
export default createClient
