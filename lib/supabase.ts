import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Single Supabase client instance
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
    storageKey: "jso-spa-auth",
    flowType: "pkce",
  },
})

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
        document.cookie = `jso-auth=true; expires=${expires.toUTCString()}; path=/; SameSite=Lax; Secure=${location.protocol === "https:"}`
        document.cookie = `jso-user-id=${session.user.id}; expires=${expires.toUTCString()}; path=/; SameSite=Lax; Secure=${location.protocol === "https:"}`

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

    if (event === "TOKEN_REFRESHED" && session) {
      console.log("Token refreshed successfully")
    }
  })
}
