import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Create a Supabase client for client-side operations
export function createClient() {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}

// Create a Supabase client with service role for server-side operations
export function createServiceRoleClient() {
  if (!supabaseServiceRoleKey) {
    console.warn('⚠️ SUPABASE_SERVICE_ROLE_KEY not found, using anon key')
    return createSupabaseClient(supabaseUrl, supabaseAnonKey)
  }
  return createSupabaseClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Default client instance for backward compatibility
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey)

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

// Get current user (for client-side)
export async function getCurrentUser() {
  try {
    const client = createClient()
    const { data: { user }, error } = await client.auth.getUser()
    
    if (error) {
      console.error('❌ Error getting current user:', error)
      return null
    }
    
    return user
  } catch (error) {
    console.error('❌ Error in getCurrentUser:', error)
    return null
  }
}

// Sign in with email and password
export async function signInWithEmail(email: string, password: string) {
  try {
    const client = createClient()
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    })
    
    if (error) {
      console.error('❌ Sign in error:', error)
      return { success: false, error: error.message }
    }
    
    console.log('✅ Sign in successful')
    return { success: true, user: data.user }
  } catch (error) {
    console.error('❌ Sign in error:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

// Sign out
export async function signOut() {
  try {
    const client = createClient()
    const { error } = await client.auth.signOut()
    
    if (error) {
      console.error('❌ Sign out error:', error)
      return { success: false, error: error.message }
    }
    
    console.log('✅ Sign out successful')
    return { success: true }
  } catch (error) {
    console.error('❌ Sign out error:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

// Create a new user account
export async function signUpWithEmail(email: string, password: string, userData?: any) {
  try {
    const client = createClient()
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: userData
      }
    })
    
    if (error) {
      console.error('❌ Sign up error:', error)
      return { success: false, error: error.message }
    }
    
    console.log('✅ Sign up successful')
    return { success: true, user: data.user }
  } catch (error) {
    console.error('❌ Sign up error:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

// Reset password
export async function resetPassword(email: string) {
  try {
    const client = createClient()
    const { error } = await client.auth.resetPasswordForEmail(email)
    
    if (error) {
      console.error('❌ Password reset error:', error)
      return { success: false, error: error.message }
    }
    
    console.log('✅ Password reset email sent')
    return { success: true }
  } catch (error) {
    console.error('❌ Password reset error:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

// Update user password
export async function updatePassword(newPassword: string) {
  try {
    const client = createClient()
    const { error } = await client.auth.updateUser({
      password: newPassword
    })
    
    if (error) {
      console.error('❌ Password update error:', error)
      return { success: false, error: error.message }
    }
    
    console.log('✅ Password updated successfully')
    return { success: true }
  } catch (error) {
    console.error('❌ Password update error:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

// Get session
export async function getSession() {
  try {
    const client = createClient()
    const { data: { session }, error } = await client.auth.getSession()
    
    if (error) {
      console.error('❌ Get session error:', error)
      return null
    }
    
    return session
  } catch (error) {
    console.error('❌ Get session error:', error)
    return null
  }
}

// Listen to auth state changes
export function onAuthStateChange(callback: (event: string, session: any) => void) {
  try {
    const client = createClient()
    const { data: { subscription } } = client.auth.onAuthStateChange(callback)
    
    return subscription
  } catch (error) {
    console.error('❌ Auth state change listener error:', error)
    return null
  }
}

// Default export
export default createClient
