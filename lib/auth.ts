import { createClient } from "@/lib/supabase/server"
import { createClient as createBrowserClient } from "@/lib/supabase"
import { redirect } from "next/navigation"
import type { User } from "@supabase/supabase-js"

export interface UserContext {
  user_id: string | null
  role: string | null
  current_location_id: string | null
  view_all_locations: boolean
  locations: Array<{ location_id: string; role: string }>
}

export interface SessionAndRole {
  user: User | null
  role: string | null
  locations: Array<{ location_id: string; role: string }>
  supabase: ReturnType<typeof createClient>
}

export interface SignInCredentials {
  email: string
  password: string
}

export interface SignInResult {
  success: boolean
  error?: string
  user?: any
  profile?: any
}

/**
 * Get current user session and role information (server-side)
 * This is the centralized function for server-side auth checks
 */
export async function getSessionAndRole(): Promise<SessionAndRole> {
  const supabase = createClient()

  try {
    // Get current user session
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return {
        user: null,
        role: null,
        locations: [],
        supabase,
      }
    }

    // Get user context via RPC
    const { data: context, error: contextError } = await supabase.rpc("current_user_context")

    if (contextError) {
      console.error("Error fetching user context:", contextError)
      return {
        user,
        role: null,
        locations: [],
        supabase,
      }
    }

    const userContext = context as UserContext

    return {
      user,
      role: userContext.role,
      locations: userContext.locations || [],
      supabase,
    }
  } catch (error) {
    console.error("Error in getSessionAndRole:", error)
    return {
      user: null,
      role: null,
      locations: [],
      supabase,
    }
  }
}

/**
 * Client-side sign in function
 */
export async function signIn({ email, password }: SignInCredentials): Promise<SignInResult> {
  try {
    console.log("🔐 Starting sign in process for:", email)

    const supabase = createBrowserClient()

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

    // Try to get user profile (should exist due to trigger)
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .eq("is_active", true)
      .single()

    if (profileError) {
      console.warn("⚠️ Profile not found or error:", profileError.message)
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

/**
 * Client-side sign out function
 */
export async function signOut() {
  try {
    console.log("🔐 Starting sign out process")

    const supabase = createBrowserClient()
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

/**
 * Get current user (client-side)
 */
export async function getCurrentUser() {
  try {
    const supabase = createBrowserClient()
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

    // Get user profile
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

/**
 * Get current session (client-side)
 */
export async function getSession() {
  try {
    const supabase = createBrowserClient()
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

/**
 * Listen to auth state changes (client-side)
 */
export function onAuthStateChange(callback: (event: string, session: any) => void) {
  const supabase = createBrowserClient()
  return supabase.auth.onAuthStateChange(callback)
}

/**
 * Require authentication - redirect to login if not authenticated
 */
export async function requireAuth(): Promise<{
  user: User
  role: string | null
  supabase: ReturnType<typeof createClient>
}> {
  const { user, role, supabase } = await getSessionAndRole()

  if (!user) {
    redirect("/login")
  }

  return { user, role, supabase }
}

/**
 * Require specific role - return 403 if insufficient permissions
 */
export async function requireRole(allowedRoles: string[]): Promise<{
  user: User
  role: string
  supabase: ReturnType<typeof createClient>
}> {
  const { user, role, supabase } = await requireAuth()

  if (!role || !allowedRoles.includes(role)) {
    throw new Error("Insufficient permissions")
  }

  return { user, role, supabase }
}

/**
 * Check if user has admin privileges
 */
export function isAdmin(role: string | null): boolean {
  return role === "admin" || role === "owner"
}

/**
 * Check if user has manager or higher privileges
 */
export function isManagerOrHigher(role: string | null): boolean {
  return role === "admin" || role === "owner" || role === "manager"
}

/**
 * Check if user has staff or higher privileges
 */
export function isStaffOrHigher(role: string | null): boolean {
  return role === "admin" || role === "owner" || role === "manager" || role === "staff"
}
