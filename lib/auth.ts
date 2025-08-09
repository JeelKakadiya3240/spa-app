import { createClient } from "./supabase"
import { createClient as createServerClient } from "./supabase/server"
import { redirect } from "next/navigation"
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
    const supabase = createClient()

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError) {
      return {
        success: false,
        error: authError.message,
      }
    }

    if (!authData.user) {
      return {
        success: false,
        error: "No user returned from authentication",
      }
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single()

    if (profileError) {
      console.error("Error fetching user profile:", profileError)
      // Still return success if auth worked, profile might not exist yet
    }

    return {
      success: true,
      user: authData.user,
      profile: profile || undefined,
    }
  } catch (error) {
    console.error("Sign in error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
    }
  }
}

export async function signOut() {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      throw error
    }

    return { success: true }
  } catch (error) {
    console.error("Sign out error:", error)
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
      .single()

    if (profileError) {
      console.error("Error fetching user profile:", profileError)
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

export async function getServerUser(): Promise<UserProfile | null> {
  try {
    const supabase = createServerClient()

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
    console.error("Get server user error:", error)
    return null
  }
}

export async function requireAuth(): Promise<UserProfile> {
  const user = await getServerUser()

  if (!user) {
    redirect("/login")
  }

  return user
}

export async function requireRole(allowedRoles: UserProfile["role"][]): Promise<UserProfile> {
  const user = await requireAuth()

  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard")
  }

  return user
}

export async function requireAdmin(): Promise<UserProfile> {
  return requireRole(["admin"])
}

export async function requireStaff(): Promise<UserProfile> {
  return requireRole(["admin", "manager", "staff"])
}

export async function getSession() {
  try {
    const supabase = createClient()
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error) {
      throw error
    }

    return { session, error: null }
  } catch (error) {
    console.error("Get session error:", error)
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
