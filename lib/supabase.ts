import { createBrowserClient } from "@supabase/ssr"

export type Database = {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          first_name: string | null
          last_name: string | null
          role: string
          is_active: boolean
          view_all_locations: boolean
          current_location_id: string | null
          created_at: string
          updated_at: string
          deactivated_at: string | null
          deactivated_by: string | null
          reactivated_at: string | null
          reactivated_by: string | null
        }
        Insert: {
          id?: string
          email: string
          full_name: string
          first_name?: string | null
          last_name?: string | null
          role?: string
          is_active?: boolean
          view_all_locations?: boolean
          current_location_id?: string | null
          created_at?: string
          updated_at?: string
          deactivated_at?: string | null
          deactivated_by?: string | null
          reactivated_at?: string | null
          reactivated_by?: string | null
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          first_name?: string | null
          last_name?: string | null
          role?: string
          is_active?: boolean
          view_all_locations?: boolean
          current_location_id?: string | null
          created_at?: string
          updated_at?: string
          deactivated_at?: string | null
          deactivated_by?: string | null
          reactivated_at?: string | null
          reactivated_by?: string | null
        }
      }
      client_profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          phone: string | null
          date_of_birth: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          full_name: string
          phone?: string | null
          date_of_birth?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          phone?: string | null
          date_of_birth?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_context: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string | null
          role: string | null
          current_location_id: string | null
          view_all_locations: boolean
          locations: Array<{ location_id: string; role: string }>
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Environment validation
export function validateEnvironment() {
  const requiredVars = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }

  const missing = Object.entries(requiredVars)
    .filter(([_, value]) => !value)
    .map(([key]) => key)

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`)
  }

  return requiredVars as Record<keyof typeof requiredVars, string>
}

// Client-side Supabase client
export function createClient() {
  const env = validateEnvironment()

  return createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

// Get Supabase client (alias for createClient)
export function getSupabaseClient() {
  return createClient()
}

// Default export for compatibility
export const supabase = createClient()

// Test database connection
export async function testDatabaseConnection() {
  try {
    const client = createClient()
    const { data, error } = await client.from("user_profiles").select("count").limit(1)

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Service role client (for admin operations)
export function createServiceRoleClient() {
  const env = validateEnvironment()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for service role client")
  }

  return createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey)
}
