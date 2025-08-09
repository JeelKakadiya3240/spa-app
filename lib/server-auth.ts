import { createClient, createServiceRoleClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import type { User } from "@supabase/supabase-js"

export interface ServerUser {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
}

export interface ServerAuthResult {
  success: boolean
  user?: ServerUser
  error?: string
}

export interface SessionAndRole {
  user: User | null
  role: string | null
  locations: Array<{ location_id: string; role: string }>
  supabase: ReturnType<typeof createClient>
}

// Server-side authentication functions
export async function getServerUser(): Promise<ServerUser | null> {
  try {
    const supabase = createClient()

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return null
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return null
    }

    return profile
  } catch (error) {
    console.error("Error getting server user:", error)
    return null
  }
}

export async function requireServerAuth(): Promise<ServerUser> {
  const user = await getServerUser()

  if (!user) {
    throw new Error("Authentication required")
  }

  return user
}

export async function requireServerRole(requiredRole: string): Promise<ServerUser> {
  const user = await requireServerAuth()

  if (user.role !== requiredRole) {
    throw new Error(`Role '${requiredRole}' required`)
  }

  return user
}

// Server-side get current user
export async function getCurrentUser(): Promise<{
  user: User | null
  profile: ServerUser | null
}> {
  try {
    const supabase = createClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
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
      return { user, profile: null }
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

// Get session and role (server-side)
export async function getSessionAndRole(): Promise<SessionAndRole> {
  try {
    const supabase = createClient()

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

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .eq("is_active", true)
      .single()

    if (profileError) {
      console.error("Error fetching user profile:", profileError)
      return {
        user,
        role: null,
        locations: [],
        supabase,
      }
    }

    return {
      user,
      role: profile?.role || null,
      locations: [], // TODO: Implement location-based access
      supabase,
    }
  } catch (error) {
    console.error("Error in getSessionAndRole:", error)
    return {
      user: null,
      role: null,
      locations: [],
      supabase: createClient(),
    }
  }
}

// Require authentication (server-side)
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

// Require specific role (server-side)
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

// Service role functions for admin operations
export async function adminGetAllUsers() {
  try {
    const supabase = createServiceRoleClient()

    const { data, error } = await supabase.from("user_profiles").select("*").order("created_at", { ascending: false })

    if (error) {
      throw error
    }

    return { success: true, users: data }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function adminCreateUser(userData: {
  email: string
  password: string
  full_name: string
  role: string
}) {
  try {
    const supabase = createServiceRoleClient()

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (authError || !authData.user) {
      throw authError || new Error("Failed to create auth user")
    }

    // Create user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert([
        {
          id: authData.user.id,
          email: userData.email,
          full_name: userData.full_name,
          role: userData.role,
          is_active: true,
        },
      ])
      .select()
      .single()

    if (profileError) {
      // Cleanup auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      throw profileError
    }

    return { success: true, user: profile }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
