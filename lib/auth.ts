import { createClient } from "./supabase"
import type { User } from "@supabase/supabase-js"

export interface UserProfile {
  id: string
  email: string
  full_name: string
  first_name: string | null
  last_name: string | null
  role: string
  is_active: boolean
  view_all_locations: boolean
  current_location_id: string | null
  created_at: string
  updated_at: string
}

export interface AuthResult {
  success: boolean
  user?: UserProfile
  error?: string
}

export interface SessionAndRole {
  user: User | null
  role: string | null
  locations: Array<{ location_id: string; role: string }>
}

// Sign in function with proper email validation
export async function signIn(credentials: { email: string; password: string }): Promise<AuthResult> {
  try {
    const supabase = createClient()

    // Safely extract and validate email
    const emailValue = typeof credentials.email === "string" ? credentials.email.trim() : ""
    const passwordValue = typeof credentials.password === "string" ? credentials.password : ""

    if (!emailValue) {
      return {
        success: false,
        error: "Email is required",
      }
    }

    if (!passwordValue) {
      return {
        success: false,
        error: "Password is required",
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailValue)) {
      return {
        success: false,
        error: "Please enter a valid email address",
      }
    }

    const normalizedEmail = emailValue.toLowerCase()

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: passwordValue,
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
      .eq("is_active", true)
      .single()

    if (profileError || !profile) {
      return {
        success: false,
        error: "User profile not found or inactive",
      }
    }

    return {
      success: true,
      user: profile,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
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
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Get current user
export async function getCurrentUser(): Promise<{
  user: User | null
  profile: UserProfile | null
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
      console.warn("Profile fetch error:", profileError.message)
    }

    return {
      user,
      profile: profile || null,
    }
  } catch (error) {
    console.error("Get current user error:", error)
    return { user: null, profile: null }
  }
}

// Get session and role
export async function getSessionAndRole(): Promise<{
  user: User | null
  role: string | null
  locations: Array<{ location_id: string; role: string }>
}> {
  const { user, profile } = await getCurrentUser()

  return {
    user,
    role: profile?.role || null,
    locations: [], // TODO: Implement location-based access
  }
}

// Require authentication
export async function requireAuth(): Promise<{
  user: User
  role: string | null
}> {
  const { user, profile } = await getCurrentUser()

  if (!user || !profile) {
    throw new Error("Authentication required")
  }

  return { user, role: profile.role }
}

// Require specific role
export async function requireRole(allowedRoles: string[]): Promise<{
  user: User
  role: string
}> {
  const { user, role } = await requireAuth()

  if (!role || !allowedRoles.includes(role)) {
    throw new Error("Insufficient permissions")
  }

  return { user, role }
}
