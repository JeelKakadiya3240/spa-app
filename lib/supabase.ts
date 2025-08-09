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
          location_id: string | null
          is_active: boolean
          view_all_locations: boolean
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
          location_id?: string | null
          is_active?: boolean
          view_all_locations?: boolean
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
          location_id?: string | null
          is_active?: boolean
          view_all_locations?: boolean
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

let supabaseInstance: ReturnType<typeof createBrowserClient<Database>> | null = null

export function createClient() {
  if (supabaseInstance) {
    return supabaseInstance
  }

  supabaseInstance = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  return supabaseInstance
}

// Named exports for compatibility
export const getSupabaseClient = createClient
export const supabase = createClient()

export function validateEnvironment() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error("Missing Supabase environment variables")
  }

  return { url, key }
}

export async function testDatabaseConnection() {
  try {
    const client = createClient()
    const { data, error } = await client.from("user_profiles").select("count").limit(1)

    if (error) {
      throw error
    }

    return { success: true, data }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Service role client for admin operations (client-side version)
export function createServiceRoleClient() {
  // This is a placeholder for client-side - actual service role operations
  // should be done through API routes
  return createClient()
}
