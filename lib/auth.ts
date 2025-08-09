import { createClient } from "@/lib/supabase"

export interface User {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
}

export interface AuthResult {
  success: boolean
  user?: User
  error?: string
}

export interface SessionAndRole {
  user: User | null
  role: string | null
  session: any
}

// Sign in function
export async function signIn(email: string, password: string): Promise<AuthResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    if (!data.user) {
      return {
        success: false,
        error: "No user returned from authentication",
      }
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", data.user.id)
      .single()

    if (profileError || !profile) {
      return {
        success: false,
        error: "User profile not found",
      }
    }

    return {
      success: true,
      user: profile,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Sign out function
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get current user
export async function getCurrentUser(): Promise<User | null> {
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
    console.error("Error getting current user:", error)
    return null
  }
}

// Get session and role
export async function getSessionAndRole(): Promise<SessionAndRole> {
  try {
    const supabase = createClient()

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session) {
      return {
        user: null,
        role: null,
        session: null,
      }
    }

    const user = await getCurrentUser()

    return {
      user,
      role: user?.role || null,
      session,
    }
  } catch (error) {
    console.error("Error getting session and role:", error)
    return {
      user: null,
      role: null,
      session: null,
    }
  }
}

// Require authentication
export async function requireAuth(): Promise<User> {
  const user = await getCurrentUser()

  if (!user) {
    throw new Error("Authentication required")
  }

  return user
}

// Require specific role
export async function requireRole(requiredRoles: string[]): Promise<{ user: User; role: string }> {
  const user = await requireAuth()

  if (!requiredRoles.includes(user.role)) {
    throw new Error(`One of roles [${requiredRoles.join(", ")}] required`)
  }

  return { user, role: user.role }
}
