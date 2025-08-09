import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export type Database = {
  public: {
    Tables: {
      locations: {
        Row: {
          id: string
          name: string
          slug: string
          address: string
          phone: string
          email: string
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          address: string
          phone: string
          email: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          address?: string
          phone?: string
          email?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      user_profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          role: "admin" | "manager" | "staff" | "client"
          phone: string | null
          is_active: boolean
          current_location_id: string | null
          view_all_locations: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name: string
          role?: "admin" | "manager" | "staff" | "client"
          phone?: string | null
          is_active?: boolean
          current_location_id?: string | null
          view_all_locations?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          role?: "admin" | "manager" | "staff" | "client"
          phone?: string | null
          is_active?: boolean
          current_location_id?: string | null
          view_all_locations?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      clients: {
        Row: {
          id: string
          first_name: string
          last_name: string
          email: string
          phone: string
          date_of_birth: string | null
          address: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          medical_conditions: string | null
          allergies: string | null
          preferred_location_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          first_name: string
          last_name: string
          email: string
          phone: string
          date_of_birth?: string | null
          address?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          medical_conditions?: string | null
          allergies?: string | null
          preferred_location_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          first_name?: string
          last_name?: string
          email?: string
          phone?: string
          date_of_birth?: string | null
          address?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          medical_conditions?: string | null
          allergies?: string | null
          preferred_location_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      appointments: {
        Row: {
          id: string
          client_id: string
          location_id: string
          treatment_id: string
          staff_id: string | null
          appointment_date: string
          start_time: string
          end_time: string
          status: "scheduled" | "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show"
          notes: string | null
          total_amount: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          client_id: string
          location_id: string
          treatment_id: string
          staff_id?: string | null
          appointment_date: string
          start_time: string
          end_time: string
          status?: "scheduled" | "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show"
          notes?: string | null
          total_amount?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          location_id?: string
          treatment_id?: string
          staff_id?: string | null
          appointment_date?: string
          start_time?: string
          end_time?: string
          status?: "scheduled" | "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show"
          notes?: string | null
          total_amount?: number | null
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
    }
  }
}

// Client-side Supabase client
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createSupabaseClient<Database>(supabaseUrl, supabaseAnonKey)
}

// Service role client for admin operations
export function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error("Missing Supabase service role environment variables")
  }

  return createSupabaseClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Server-side client (for use in server components and API routes)
export function createServerSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createSupabaseClient<Database>(supabaseUrl, supabaseAnonKey)
}

// Legacy exports for compatibility
export const supabase = createClient()
export const getSupabaseClient = createClient

// Environment validation
export function validateEnvironment() {
  const requiredVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]

  const missing = requiredVars.filter((varName) => !process.env[varName])

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`)
  }

  return true
}

// Test database connection
export async function testDatabaseConnection() {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.from("locations").select("count").limit(1)

    if (error) {
      throw error
    }

    return { success: true, message: "Database connection successful" }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown database error",
    }
  }
}
