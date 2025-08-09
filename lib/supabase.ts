import { createBrowserClient } from "@supabase/ssr"

export type Database = {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          phone: string | null
          role: string
          is_active: boolean
          current_location_id: string | null
          view_all_locations: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          phone?: string | null
          role?: string
          is_active?: boolean
          current_location_id?: string | null
          view_all_locations?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          phone?: string | null
          role?: string
          is_active?: boolean
          current_location_id?: string | null
          view_all_locations?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      locations: {
        Row: {
          id: string
          name: string
          slug: string
          address: string | null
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
          address?: string | null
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
          address?: string | null
          phone?: string | null
          email?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      client_profiles: {
        Row: {
          id: string
          full_name: string
          email: string
          phone: string | null
          date_of_birth: string | null
          membership_type: string | null
          membership_number: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          medical_conditions: string | null
          allergies: string | null
          marketing_consent: boolean
          total_visits: number
          last_visit: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          full_name: string
          email: string
          phone?: string | null
          date_of_birth?: string | null
          membership_type?: string | null
          membership_number?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          medical_conditions?: string | null
          allergies?: string | null
          marketing_consent?: boolean
          total_visits?: number
          last_visit?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          email?: string
          phone?: string | null
          date_of_birth?: string | null
          membership_type?: string | null
          membership_number?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          medical_conditions?: string | null
          allergies?: string | null
          marketing_consent?: boolean
          total_visits?: number
          last_visit?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      client_packages: {
        Row: {
          id: string
          client_id: string
          package_id: string
          purchase_date: string
          expiry_date: string | null
          sessions_total: number
          sessions_used: number
          sessions_remaining: number
          amount_paid: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          client_id: string
          package_id: string
          purchase_date: string
          expiry_date?: string | null
          sessions_total: number
          sessions_used?: number
          sessions_remaining?: number
          amount_paid: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          package_id?: string
          purchase_date?: string
          expiry_date?: string | null
          sessions_total?: number
          sessions_used?: number
          sessions_remaining?: number
          amount_paid?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      treatments: {
        Row: {
          id: string
          name: string
          description: string | null
          duration: number
          base_price: number
          category_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          duration: number
          base_price: number
          category_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          duration?: number
          base_price?: number
          category_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      appointments: {
        Row: {
          id: string
          client_id: string | null
          location_id: string | null
          treatment_id: string | null
          staff_id: string | null
          appointment_date: string
          start_time: string
          end_time: string
          status: string
          notes: string | null
          total_amount: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          client_id?: string | null
          location_id?: string | null
          treatment_id?: string | null
          staff_id?: string | null
          appointment_date: string
          start_time: string
          end_time: string
          status?: string
          notes?: string | null
          total_amount?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          client_id?: string | null
          location_id?: string | null
          treatment_id?: string | null
          staff_id?: string | null
          appointment_date?: string
          start_time?: string
          end_time?: string
          status?: string
          notes?: string | null
          total_amount?: number | null
          created_at?: string
          updated_at?: string
        }
      }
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
  }
}

// Environment validation
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment variable")
}

if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable")
}

// Client-side Supabase client (browser only)
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

// Legacy exports for compatibility
export const getSupabaseClient = createClient
export const supabase = createClient()

// Environment validation function
export function validateEnvironment() {
  const requiredVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]

  const missing = requiredVars.filter((varName) => !process.env[varName])

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`)
  }

  return true
}

// Test database connection (client-side)
export async function testDatabaseConnection() {
  try {
    const client = createClient()
    const { data, error } = await client.from("user_profiles").select("count").limit(1)

    if (error) {
      throw error
    }

    return { success: true, message: "Database connection successful" }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Service role client - ONLY for migrations, seeds, and admin scripts
// DO NOT use in runtime API routes or components
export function createServiceRoleClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY environment variable")
  }

  console.warn("⚠️ Service role client should only be used in migrations, seeds, or admin scripts")

  return createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}
