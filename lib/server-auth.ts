import { createClient, createServiceRoleClient } from "@/lib/supabase/server"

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
