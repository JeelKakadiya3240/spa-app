import { createClient as createSupabaseClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Validate environment variables
if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment variable")
}

if (!supabaseAnonKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable")
}

console.log("🔍 [DEBUG] Supabase URL:", supabaseUrl)
console.log("🔍 [DEBUG] Anon Key:", supabaseAnonKey ? "✅ Set" : "❌ Missing")

// Client-side Supabase client (uses anon key)
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
    storageKey: "jso-spa-auth",
    flowType: "pkce",
  },
  global: {
    fetch: (url, options = {}) => {
      return fetch(url, {
        ...options,
        // Add timeout and retry logic
        signal: AbortSignal.timeout(30000), // 30 second timeout
      }).catch((error) => {
        console.error("Supabase fetch error:", error)
        // If it's a network error, try to handle gracefully
        if (error.name === 'AbortError' || error.message.includes('Failed to fetch')) {
          console.warn("Network error detected, will retry on next request")
        }
        throw error
      })
    },
  },
})

// Export createClient function for client-side usage (uses anon key)
export function createClient() {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      storageKey: "jso-spa-auth",
      flowType: "pkce",
    },
    global: {
      fetch: (url, options = {}) => {
        return fetch(url, {
          ...options,
          // Add timeout and retry logic
          signal: AbortSignal.timeout(30000), // 30 second timeout
        }).catch((error) => {
          console.error("Supabase fetch error:", error)
          // If it's a network error, try to handle gracefully
          if (error.name === 'AbortError' || error.message.includes('Failed to fetch')) {
            console.warn("Network error detected, will retry on next request")
          }
          throw error
        })
      },
    },
  })
}

// Server-side client for API routes (uses service role key)
export function createServerClient() {
  console.log("🔍 [DEBUG] createServerClient called")
  console.log("🔍 [DEBUG] SUPABASE_URL:", process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ Set" : "❌ Missing")
  console.log("🔍 [DEBUG] SERVICE_ROLE_KEY:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "✅ Set" : "❌ Missing")

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error("❌ [DEBUG] SUPABASE_SERVICE_ROLE_KEY is missing!")
    throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is required")
  }

  return createSupabaseClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Set up auth cookies for middleware with better error handling
if (typeof window !== "undefined") {
  let isSettingCookies = false

  supabase.auth.onAuthStateChange(async (event, session) => {
    // Prevent concurrent cookie setting
    if (isSettingCookies) return

    console.log("Auth state change:", event, session?.user?.id)

    // Handle auth errors gracefully
    if (event === "TOKEN_REFRESHED" && !session) {
      console.warn("Token refresh failed, clearing auth state")
      try {
        await supabase.auth.signOut()
      } catch (error) {
        console.error("Error during signout after failed refresh:", error)
      }
      return
    }

    if (event === "SIGNED_IN" && session?.user) {
      isSettingCookies = true

      try {
        const expires = new Date()
        expires.setTime(expires.getTime() + 7 * 24 * 60 * 60 * 1000) // 7 days

        // Set auth cookies
        document.cookie = `jso-auth=true; expires=${expires.toUTCString()}; path=/; SameSite=Lax`
        document.cookie = `jso-user-id=${session.user.id}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`

        console.log("Auth cookies set successfully")
      } catch (error) {
        console.error("Error setting auth cookies:", error)
      } finally {
        isSettingCookies = false
      }
    }

    if (event === "SIGNED_OUT") {
      isSettingCookies = true

      try {
        // Clear auth cookies
        document.cookie = "jso-auth=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax"
        document.cookie = "jso-user-id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax"

        console.log("Auth cookies cleared successfully")
      } catch (error) {
        console.error("Error clearing auth cookies:", error)
      } finally {
        isSettingCookies = false
      }
    }
  })
}

// Utility function to handle auth errors gracefully
export async function handleAuthError(error: any) {
  console.error("Authentication error:", error)

  // If it's a network error or token refresh failure, clear auth state
  if (
    error?.message?.includes('Failed to fetch') ||
    error?.message?.includes('refresh') ||
    error?.name === 'AbortError'
  ) {
    console.warn("Clearing auth state due to network/refresh error")
    try {
      // Clear local storage auth data
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("jso-spa-auth")
        // Clear auth cookies
        document.cookie = "jso-auth=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax"
        document.cookie = "jso-user-id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax"
      }

      // Redirect to login if we're not already there
      if (typeof window !== "undefined" && !window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    } catch (clearError) {
      console.error("Error clearing auth state:", clearError)
    }
  }
}

// Enhanced auth session getter with error handling
export async function getAuthSession() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession()

    if (error) {
      await handleAuthError(error)
      return null
    }

    return session
  } catch (error) {
    await handleAuthError(error)
    return null
  }
}

export default supabase

// TypeScript types for the database
export type Database = {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          role: "admin" | "office" | "aesthetician" | "consultant"
          location_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          role?: "admin" | "office" | "aesthetician" | "consultant"
          location_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          role?: "admin" | "office" | "aesthetician" | "consultant"
          location_id?: string | null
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
      treatment_categories: {
        Row: {
          id: string
          name: string
          description: string | null
          color: string
          icon: string | null
          is_active: boolean
          display_order: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          color?: string
          icon?: string | null
          is_active?: boolean
          display_order?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          color?: string
          icon?: string | null
          is_active?: boolean
          display_order?: number | null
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
          price: number
          treatment_categories: string | null
          location_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          duration: number
          price: number
          treatment_categories?: string | null
          location_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          duration?: number
          price?: number
          treatment_categories?: string | null
          location_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      treatment_addons: {
        Row: {
          id: string
          name: string
          description: string | null
          duration: number
          price: number
          treatment_categories: string | null
          location_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          duration: number
          price: number
          treatment_categories?: string | null
          location_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          duration?: number
          price?: number
          treatment_categories?: string | null
          location_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
