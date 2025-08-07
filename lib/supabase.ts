import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// Mock client for fallback
const mockClient = {
  from: (table: string) => ({
    select: (columns?: string) => ({
      eq: (column: string, value: any) => ({
        single: () => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } }),
        order: (column: string, options?: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
        limit: (count: number) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
        range: (from: number, to: number) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
        then: (callback: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } })
      }),
      neq: (column: string, value: any) => ({
        order: (column: string, options?: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
        then: (callback: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } })
      }),
      is: (column: string, value: any) => ({
        eq: (column: string, value: any) => ({
          order: (column: string, options?: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
          then: (callback: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } })
        }),
        order: (column: string, options?: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
        then: (callback: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } })
      }),
      not: (column: string, operator: string, value: any) => ({
        order: (column: string, options?: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
        then: (callback: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } })
      }),
      or: (conditions: string) => ({
        order: (column: string, options?: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
        then: (callback: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } })
      }),
      gt: (column: string, value: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
      order: (column: string, options?: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
      limit: (count: number) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
      range: (from: number, to: number) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } }),
      then: (callback: any) => Promise.resolve({ data: [], error: { message: 'Mock client - database unavailable' } })
    }),
    insert: (data: any) => ({
      select: (columns?: string) => ({
        single: () => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } }),
        then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
      }),
      then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
    }),
    update: (data: any) => ({
      eq: (column: string, value: any) => ({
        select: (columns?: string) => ({
          single: () => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } }),
          then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
        }),
        then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
      }),
      then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
    }),
    upsert: (data: any, options?: any) => ({
      select: (columns?: string) => ({
        single: () => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } }),
        then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
      }),
      then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
    }),
    delete: () => ({
      eq: (column: string, value: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } }),
      then: (callback: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
    })
  }),
  auth: {
    getUser: () => Promise.resolve({ data: { user: null }, error: { message: 'Mock client - database unavailable' } }),
    signInWithPassword: (credentials: any) => Promise.resolve({ data: { user: null }, error: { message: 'Mock client - database unavailable' } }),
    signOut: () => Promise.resolve({ error: { message: 'Mock client - database unavailable' } }),
    onAuthStateChange: (callback: any) => ({ data: { subscription: { unsubscribe: () => {} } } })
  },
  storage: {
    from: (bucket: string) => ({
      upload: (path: string, file: any) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } }),
      download: (path: string) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } }),
      remove: (paths: string[]) => Promise.resolve({ data: null, error: { message: 'Mock client - database unavailable' } })
    })
  }
}

// Create browser client (for client-side operations)
export function createBrowserClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('⚠️ Supabase credentials missing, using mock client')
    return mockClient as any
  }

  try {
    return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  } catch (error) {
    console.error('❌ Failed to create Supabase browser client:', error)
    return mockClient as any
  }
}

// Create service role client (for server-side operations)
export function createServiceRoleClient() {
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    console.warn('⚠️ Supabase service role credentials missing, using mock client')
    return mockClient as any
  }

  try {
    return createSupabaseClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  } catch (error) {
    console.error('❌ Failed to create Supabase service role client:', error)
    return mockClient as any
  }
}

// Legacy exports for backward compatibility
export const createClient = createBrowserClient
export const supabase = createBrowserClient()

// Test database connection
export async function testDatabaseConnection(): Promise<{
  success: boolean
  error?: string
  connectionStatus: 'connected' | 'disconnected' | 'error'
}> {
  try {
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return {
        success: false,
        error: 'Missing Supabase credentials',
        connectionStatus: 'disconnected'
      }
    }

    const client = createServiceRoleClient()
    const { data, error } = await client
      .from('locations')
      .select('id')
      .limit(1)

    if (error) {
      console.warn('⚠️ Database connection test failed:', error.message)
      return {
        success: false,
        error: error.message,
        connectionStatus: 'error'
      }
    }

    return {
      success: true,
      connectionStatus: 'connected'
    }
  } catch (error) {
    console.warn('⚠️ Database connection test error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown connection error',
      connectionStatus: 'error'
    }
  }
}

// Get connection status
export async function getConnectionStatus(): Promise<'connected' | 'disconnected' | 'error'> {
  const result = await testDatabaseConnection()
  return result.connectionStatus
}

// Check if database is available
export async function isDatabaseAvailable(): Promise<boolean> {
  const result = await testDatabaseConnection()
  return result.success
}

// Get database info
export async function getDatabaseInfo(): Promise<{
  url?: string
  hasServiceRole: boolean
  hasAnonKey: boolean
  connectionStatus: 'connected' | 'disconnected' | 'error'
}> {
  const connectionTest = await testDatabaseConnection()
  
  return {
    url: supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : undefined,
    hasServiceRole: !!supabaseServiceRoleKey,
    hasAnonKey: !!supabaseAnonKey,
    connectionStatus: connectionTest.connectionStatus
  }
}
