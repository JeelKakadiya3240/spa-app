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
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          medical_conditions: string | null
          allergies: string | null
          medications: string | null
          preferred_location_id: string | null
          membership_type: string | null
          membership_start_date: string | null
          membership_end_date: string | null
          total_visits: number
          last_visit_date: string | null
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
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          medical_conditions?: string | null
          allergies?: string | null
          medications?: string | null
          preferred_location_id?: string | null
          membership_type?: string | null
          membership_start_date?: string | null
          membership_end_date?: string | null
          total_visits?: number
          last_visit_date?: string | null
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
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          medical_conditions?: string | null
          allergies?: string | null
          medications?: string | null
          preferred_location_id?: string | null
          membership_type?: string | null
          membership_start_date?: string | null
          membership_end_date?: string | null
          total_visits?: number
          last_visit_date?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      locations: {
        Row: {
          id: string
          name: string
          slug: string
          address: string
          phone: string | null
          email: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          address: string
          phone?: string | null
          email?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          address?: string
          phone?: string | null
          email?: string | null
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
  const requiredEnvVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]

  const missing = requiredEnvVars.filter((envVar) => !process.env[envVar])

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`)
  }

  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  }
}

// Client-side Supabase client
export function createClient() {
  const env = validateEnvironment()

  return createBrowserClient<Database>(env.url, env.anonKey)
}

// Get Supabase client (alias for createClient)
export function getSupabaseClient() {
  return createClient()
}

// Default client instance
export const supabase = createClient()

// Test database connection
export async function testDatabaseConnection() {
  try {
    const client = createClient()

    // Simple query to test connection
    const { data, error } = await client.from("user_profiles").select("count").limit(1)

    if (error) {
      throw error
    }

    return { success: true, message: "Database connection successful", data }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Service role client (client-side version - limited functionality)
export function createServiceRoleClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!serviceRoleKey) {
    console.warn("Service role key not available on client side")
    return createClient()
  }

  const env = validateEnvironment()
  return createBrowserClient<Database>(env.url, serviceRoleKey)
}
