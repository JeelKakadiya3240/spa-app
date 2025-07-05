import { createClient as createSupabaseClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Create client function for use throughout the app
export function createClient() {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      storageKey: "jso-spa-auth",
      flowType: "pkce",
    },
  })
}

// Single Supabase client instance for direct use
export const supabase = createClient()

// Set up auth cookies for middleware
if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" && session) {
      const expires = new Date()
      expires.setTime(expires.getTime() + 7 * 24 * 60 * 60 * 1000) // 7 days

      document.cookie = `jso-auth=true; expires=${expires.toUTCString()}; path=/; SameSite=Lax`
      document.cookie = `jso-user-id=${session.user.id}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`
    }

    if (event === "SIGNED_OUT") {
      document.cookie = "jso-auth=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"
      document.cookie = "jso-user-id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"
    }
  })
}
