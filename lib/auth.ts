import { createClient, createServerSupabase, createServiceRoleClient } from "./supabase"
import { redirect } from "next/navigation"
import type { Database } from "./supabase"

type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"]

export interface AuthResult {
  success: boolean
  user?: UserProfile
  error?: string
  session?: any
}

// Client-side sign in function
export async function signIn(email: string, password: string): Promise<AuthResult> {
  try {
    console.log("🔐 Attempting sign in with Supabase:", { email })

    const supabase = createClient()

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password,
    })

    if (authError || !authData.user) {
      console.error("❌ Supabase auth error:", authError)
      return {
        success: false,
        error: authError?.message || "Authentication failed",
      }
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .eq("is_active", true)
      .single()

    if (profileError || !profile) {
      console.error("❌ Profile fetch error:", profileError)
      return {
        success: false,
        error: "User profile not found or inactive",
      }
    }

    console.log("✅ Sign in successful:", profile.email)
    return {
      success: true,
      user: profile,
      session: authData.session,
    }
  } catch (error) {
    console.error("❌ Sign in error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Client-side sign out function
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔐 Signing out from Supabase")

    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("❌ Sign out error:", error)
      return {
        success: false,
        error: error.message,
      }
    }

    console.log("✅ Sign out successful")
    return { success: true }
  } catch (error) {
    console.error("❌ Sign out error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Client-side get current user
export async function getCurrentUser(): Promise<AuthResult> {
  try {
    console.log("🔐 Getting current user from Supabase")

    const supabase = createClient()

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError || !session?.user) {
      console.log("❌ No active session")
      return {
        success: false,
        error: "No active session",
      }
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", session.user.id)
      .eq("is_active", true)
      .single()

    if (profileError || !profile) {
      console.error("❌ Profile fetch error:", profileError)
      return {
        success: false,
        error: "User profile not found or inactive",
      }
    }

    console.log("✅ Current user found:", profile.email)
    return {
      success: true,
      user: profile,
      session,
    }
  } catch (error) {
    console.error("❌ Get current user error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Server-side get current user
export async function getServerUser(): Promise<UserProfile | null> {
  try {
    const supabase = createServerSupabase()

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return null
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .eq("is_active", true)
      .single()

    if (profileError || !profile) {
      return null
    }

    return profile
  } catch (error) {
    console.error("❌ Get server user error:", error)
    return null
  }
}

// Require authentication
export async function requireAuth(): Promise<UserProfile> {
  const user = await getServerUser()

  if (!user) {
    redirect("/login")
  }

  return user
}

// Require specific role
export async function requireRole(allowedRoles: UserProfile["role"][]): Promise<UserProfile> {
  const user = await requireAuth()

  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard")
  }

  return user
}

// Require admin role
export async function requireAdmin(): Promise<UserProfile> {
  return requireRole(["admin"])
}

// Require staff role (admin, manager, or staff)
export async function requireStaff(): Promise<UserProfile> {
  return requireRole(["admin", "manager", "staff"])
}

// Create user profile
export async function createUserProfile(userData: {
  id: string
  email: string
  full_name: string
  role?: UserProfile["role"]
  phone?: string
  current_location_id?: string
}): Promise<UserProfile> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from("user_profiles")
    .insert({
      id: userData.id,
      email: userData.email,
      full_name: userData.full_name,
      role: userData.role || "staff",
      phone: userData.phone,
      current_location_id: userData.current_location_id,
      is_active: true,
      view_all_locations: userData.role === "admin",
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create user profile: ${error.message}`)
  }

  return data
}

// Update user profile
export async function updateUserProfile(
  userId: string,
  updates: Partial<Database["public"]["Tables"]["user_profiles"]["Update"]>,
): Promise<UserProfile> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from("user_profiles")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update user profile: ${error.message}`)
  }

  return data
}

// Deactivate user
export async function deactivateUser(userId: string): Promise<void> {
  const supabase = createServiceRoleClient()

  const { error } = await supabase
    .from("user_profiles")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)

  if (error) {
    throw new Error(`Failed to deactivate user: ${error.message}`)
  }
}

// Reactivate user
export async function reactivateUser(userId: string): Promise<void> {
  const supabase = createServiceRoleClient()

  const { error } = await supabase
    .from("user_profiles")
    .update({
      is_active: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)

  if (error) {
    throw new Error(`Failed to reactivate user: ${error.message}`)
  }
}

// Utility functions
export async function isAuthenticated(): Promise<boolean> {
  const result = await getCurrentUser()
  return result.success
}

export async function hasRole(requiredRole: "admin" | "manager" | "staff"): Promise<boolean> {
  const result = await getCurrentUser()
  if (!result.success || !result.user) return false

  const roleHierarchy = { staff: 1, manager: 2, admin: 3 }
  const userLevel = roleHierarchy[result.user.role as keyof typeof roleHierarchy] || 0
  const requiredLevel = roleHierarchy[requiredRole]

  return userLevel >= requiredLevel
}
