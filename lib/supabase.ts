import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Environment variables - only access client-safe ones on client side
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Server-side only - check if we're on server
const isServer = typeof window === 'undefined'
const supabaseServiceRoleKey = isServer ? supabaseServiceKey : null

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
  return createSupabaseClient(supabaseUrl, supabaseAnonKey)
}

// Create a Supabase client with service role for server-side operations ONLY
export function createServiceRoleClient() {
  if (typeof window !== 'undefined') {
    throw new Error('Service role client should only be used on the server side')
  }
  
  const serviceRoleKey = supabaseServiceKey
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for server-side operations')
  }
  
  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Test database connection - server-side only
export async function testDatabaseConnection(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('count')
      .limit(1)
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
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
    { key: 'SUPABASE_SERVICE_ROLE_KEY', value: isServer ? supabaseServiceRoleKey : 'N/A (client-side)' }
  ]
  
  const missing = required.filter(env => !env.value).map(env => env.key)
  const present = [...required, ...optional].filter(env => env.value && env.value !== 'N/A (client-side)').map(env => env.key)
  
  return {
    isValid: missing.length === 0,
    missing,
    present
  }
}

// Get database info - server-side only
export async function getDatabaseInfo(): Promise<{
  success: boolean
  info?: any
  error?: string
}> {
  if (!isServer) {
    return {
      success: false,
      error: 'Database info can only be accessed on server side'
    }
  }
  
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

// Singleton pattern for client-side usage
let supabaseClient: ReturnType<typeof createSupabaseClient> | null = null

export function getSupabaseClient() {
  if (!supabaseClient) {
    supabaseClient = createClient()
  }
  return supabaseClient
}

// Default export for backward compatibility
const supabase = createClient()
export default supabase

// Named export for components that expect it
export { supabase }
