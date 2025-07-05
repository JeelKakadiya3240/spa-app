import { createClient as createSupabaseClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Client-side Supabase client
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false, // Disable URL detection to prevent conflicts
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
    storageKey: "jso-spa-auth",
    flowType: "pkce",
  },
})

// Export createClient function for compatibility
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
  })
}

// Server-side client for API routes (no cookies dependency)
export function createServerClient() {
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
