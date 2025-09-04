import { createClient, createServiceRoleClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import type { Database } from "@/types/database"

export interface ServerUser {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
  location_id?: string
}

export async function getServerUser(): Promise<ServerUser | null> {
  try {
    const supabase = await createClient()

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

export async function requireAuth(): Promise<ServerUser> {
  const user = await getServerUser()

  if (!user) {
    redirect("/login")
  }

  return user
}

export async function requireRole(allowedRoles: string[]): Promise<ServerUser> {
  const user = await requireAuth()

  if (!allowedRoles.includes(user.role)) {
    // Redirect based on user role to appropriate dashboard
    switch (user.role) {
      case "admin":
        redirect("/admin/dashboard")
      case "manager":
        redirect("/dashboard/manager")
      case "staff":
      case "office":
      case "aesthetician":
      case "consultant":
        redirect("/dashboard/staff")
      default:
        redirect("/dashboard")
    }
  }

  return user
}

export async function requireAdmin(): Promise<ServerUser> {
  return requireRole(["admin"])
}

export async function requireManagerOrAdmin(): Promise<ServerUser> {
  return requireRole(["admin", "manager"])
}

export async function getServerSession() {
  try {
    const supabase = await createClient()
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error) {
      return { session: null, error: error.message }
    }

    return { session, error: null }
  } catch (error) {
    return {
      session: null,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Admin functions using service role client
export async function getAllUsersAsAdmin() {
  try {
    const supabase = createServiceRoleClient() as any

    const { data, error } = await supabase.from("user_profiles").select("*").order("full_name")

    if (error) {
      return { success: false, error: error.message, users: [] }
    }

    return { success: true, users: data || [], error: null }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      users: [],
    }
  }
}

export async function createUserAsAdmin(userData: {
  email: string
  password: string
  full_name: string
  role: string
  location_id?: string
}) {
  try {
    const supabase = createServiceRoleClient() as any

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (authError || !authData.user) {
      return { success: false, error: authError?.message || "Failed to create user" }
    }

    // Create user profile
    const { data: profileData, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        id: authData.user.id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role,
        current_location_id: userData.location_id || null,
        is_active: true,
      })
      .select()
      .single()

    if (profileError) {
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    return { success: true, user: profileData }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function updateUserAsAdmin(
  userId: string,
  updates: {
    full_name?: string
    role?: string
    current_location_id?: string
    is_active?: boolean
  },
) {
  try {
    const supabase = createServiceRoleClient() as any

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
      return { success: false, error: error.message }
    }

    return { success: true, user: data }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function deleteUserAsAdmin(userId: string) {
  try {
    const supabase = createServiceRoleClient() as any

    // Soft delete user profile
    const { error: profileError } = await supabase
      .from("user_profiles")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("id", userId)

    if (profileError) {
      return { success: false, error: profileError.message }
    }

    // Delete auth user
    const { error: authError } = await supabase.auth.admin.deleteUser(userId)

    if (authError) {
      return { success: false, error: authError.message }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
