import { createClient as createSupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Client-side Supabase client
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey)

// Named export for createClient (client-side)
export const createClient = () => {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey)
}

// Server-side Supabase client with service role key
export const createServiceRoleClient = () => {
  return createSupabaseClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Test database connection
export async function testDatabaseConnection(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log('🔍 [SUPABASE] Testing database connection...')
    
    const client = createServiceRoleClient()
    const { data, error } = await client
      .from('locations')
      .select('id')
      .limit(1)
    
    if (error) {
      console.error('❌ [SUPABASE] Database connection failed:', error.message)
      return {
        success: false,
        error: error.message
      }
    }
    
    console.log('✅ [SUPABASE] Database connection successful')
    return {
      success: true
    }
  } catch (error) {
    console.error('❌ [SUPABASE] Database connection error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown connection error'
    }
  }
}

// Get current user session
export async function getCurrentUser() {
  try {
    const client = createClient()
    const { data: { user }, error } = await client.auth.getUser()
    
    if (error) {
      console.error('❌ [SUPABASE] Error getting current user:', error)
      return null
    }
    
    return user
  } catch (error) {
    console.error('❌ [SUPABASE] Error in getCurrentUser:', error)
    return null
  }
}

// Sign in with email and password
export async function signInWithEmail(email: string, password: string) {
  try {
    const client = createClient()
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password
    })
    
    if (error) {
      console.error('❌ [SUPABASE] Sign in error:', error)
      return { success: false, error: error.message }
    }
    
    console.log('✅ [SUPABASE] Sign in successful')
    return { success: true, user: data.user }
  } catch (error) {
    console.error('❌ [SUPABASE] Error in signInWithEmail:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown sign in error' 
    }
  }
}

// Sign out
export async function signOut() {
  try {
    const client = createClient()
    const { error } = await client.auth.signOut()
    
    if (error) {
      console.error('❌ [SUPABASE] Sign out error:', error)
      return { success: false, error: error.message }
    }
    
    console.log('✅ [SUPABASE] Sign out successful')
    return { success: true }
  } catch (error) {
    console.error('❌ [SUPABASE] Error in signOut:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown sign out error' 
    }
  }
}
