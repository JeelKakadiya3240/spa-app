import { createClient } from "./supabase"
import type { Database } from "./supabase"

export type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"]

export interface SignInCredentials {
  email: string
  password: string
}

export interface SignInResult {
  success: boolean
  error?: string
  user?: any
  profile?: UserProfile
}

export async function signIn({ email, password }: SignInCredentials): Promise<SignInResult> {
  try {
    console.log("🔐 Starting sign in process for:", email)

    const supabase = createClient()

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password,
    })

    if (authError) {
      console.error("❌ Auth error:", authError)
      return {
        success: false,
        error: authError.message,
      }
    }

    if (!authData.user) {
      console.error("❌ No user returned from authentication")
      return {
        success: false,
        error: "No user returned from authentication",
      }
    }

    console.log("✅ Authentication successful for user:", authData.user.id)

    // Try to get user profile (optional - user might not have a profile yet)
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .eq("is_active", true)
      .single()

    if (profileError) {
      console.warn("⚠️ Profile not found or error:", profileError.message)
      // Don't fail login if profile doesn't exist
    }

    console.log("✅ Sign in completed successfully")

    return {
      success: true,
      user: authData.user,
      profile: profile || undefined,
    }
  } catch (error) {
    console.error("❌ Unexpected sign in error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
    }
  }
}

export async function signOut() {
  try {
    console.log("🔐 Starting sign out process")

    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("❌ Sign out error:", error)
      throw error
    }

    console.log("✅ Sign out successful")
    return { success: true }
  } catch (error) {
    console.error("❌ Sign out error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
    }
  }
}

export async function getCurrentUser() {
  try {
    const supabase = createClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error) {
      console.error("❌ Get user error:", error)
      throw error
    }

    if (!user) {
      return { user: null, profile: null }
    }

    // Get user profile (optional)
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .eq("is_active", true)
      .single()

    if (profileError) {
      console.warn("⚠️ Profile fetch error:", profileError.message)
    }

    return {
      user,
      profile: profile || null,
    }
  } catch (error) {
    console.error("❌ Get current user error:", error)
    return { user: null, profile: null }
  }
}

export async function getSession() {
  try {
    const supabase = createClient()
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error) {
      console.error("❌ Get session error:", error)
      throw error
    }

    return { session, error: null }
  } catch (error) {
    console.error("❌ Get session error:", error)
    return {
      session: null,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
    }
  }
}

export function onAuthStateChange(callback: (event: string, session: any) => void) {
  const supabase = createClient()
  return supabase.auth.onAuthStateChange(callback)
}

// Placeholder functions for server-side auth (will be implemented in server components)
export async function requireAuth(): Promise<UserProfile> {
  throw new Error("requireAuth should only be used in server components")
}

export async function requireRole(allowedRoles: UserProfile["role"][]): Promise<UserProfile> {
  throw new Error("requireRole should only be used in server components")
}

export async function requireAdmin(): Promise<UserProfile> {
  throw new Error("requireAdmin should only be used in server components")
}

export async function requireStaff(): Promise<UserProfile> {
  throw new Error("requireStaff should only be used in server components")
}
