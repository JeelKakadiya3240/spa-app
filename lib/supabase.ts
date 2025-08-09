import { createBrowserClient } from "@supabase/ssr"

export type Database = {
  public: {
    Tables: {
      client_profiles: {
        Row: {
          id: string
          email: string
          phone: string | null
          first_name: string
          last_name: string
          full_name: string
          membership_number: string | null
          qr_code: string | null
          date_of_birth: string | null
          preferred_location_id: string | null
          created_at: string
          updated_at: string
          last_visit: string | null
          total_visits: number
          is_active: boolean
        }
        Insert: {
          id?: string
          email: string
          phone?: string | null
          first_name: string
          last_name: string
          full_name: string
          membership_number?: string | null
          qr_code?: string | null
          date_of_birth?: string | null
          preferred_location_id?: string | null
          created_at?: string
          updated_at?: string
          last_visit?: string | null
          total_visits?: number
          is_active?: boolean
        }
        Update: {
          id?: string
          email?: string
          phone?: string | null
          first_name?: string
          last_name?: string
          full_name?: string
          membership_number?: string | null
          qr_code?: string | null
          date_of_birth?: string | null
          preferred_location_id?: string | null
          created_at?: string
          updated_at?: string
          last_visit?: string | null
          total_visits?: number
          is_active?: boolean
        }
      }
      user_profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          role: string
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          full_name: string
          role?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          role?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

// Create a single supabase client for interacting with your database
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

// Legacy exports for compatibility
export const supabase = createClient()
export const getSupabaseClient = createClient

// Environment validation
export function validateEnvironment() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error("Missing Supabase environment variables")
  }

  return { url, key }
}

// Test database connection
export async function testDatabaseConnection() {
  try {
    const client = createClient()
    const { data, error } = await client.from("user_profiles").select("count").limit(1)

    if (error) {
      throw error
    }

    return { success: true, data }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Service role client (client-side version - limited functionality)
export function createServiceRoleClient() {
  // Note: This is a client-side implementation with limited functionality
  // For full service role functionality, use the server-side version
  return createClient()
}
