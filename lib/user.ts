import { supabase } from "./supabase"

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
  current_location_id?: string | null
}

export interface CreateUserData {
  email: string
  password: string
  first_name: string
  last_name: string
  role: string
  is_active?: boolean
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: string
  is_active?: boolean
  current_location_id?: string | null
}

export interface UserWithLocation extends UserProfile {
  current_location?: {
    id: string
    name: string
    slug: string
  } | null
  location_assignments?: Array<{
    location_id: string
    location_name: string
    assigned_at: string
  }>
}

// Get current user with profile and location context
export async function getCurrentUserWithProfile(): Promise<{
  success: boolean
  user?: UserWithLocation
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getCurrentUserWithProfile called")

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      console.error("❌ [DEBUG] Auth error or no user:", authError)
      return { success: false, error: "Not authenticated" }
    }

    console.log("👤 [DEBUG] Auth user found:", authUser.id)

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        *,
        current_location:locations!current_location_id (
          id,
          name,
          slug
        ),
        user_location_assignments (
          location_id,
          assigned_at,
          locations (
            id,
            name,
            slug
          )
        )
      `)
      .eq("id", authUser.id)
      .single()

    if (profileError) {
      console.error("❌ [DEBUG] Profile error:", profileError)
      return { success: false, error: "Profile not found" }
    }

    console.log("✅ [DEBUG] User profile found:", profile.email)

    // Transform location assignments
    const location_assignments = (profile.user_location_assignments || []).map((assignment: any) => ({
      location_id: assignment.location_id,
      location_name: assignment.locations?.name || "Unknown Location",
      assigned_at: assignment.assigned_at,
    }))

    const userWithLocation: UserWithLocation = {
      ...profile,
      current_location: profile.current_location,
      location_assignments,
    }

    return { success: true, user: userWithLocation }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getCurrentUserWithProfile:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Set current location for user
export async function setCurrentLocation(
  userId: string,
  locationId: string | null,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] setCurrentLocation called with:", { userId, locationId })

    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("❌ [DEBUG] Error setting current location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Current location set successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in setCurrentLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get user profile by ID
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    console.log("🔍 [DEBUG] getUserProfile called with:", userId)

    const { data, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    if (error) {
      console.error("❌ [DEBUG] Error fetching user profile:", error)
      return null
    }

    console.log("✅ [DEBUG] User profile found:", data.email)
    return data
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserProfile:", error)
    return null
  }
}

// Get all users
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getAllUsers called")

    const { data, error } = await supabase.from("user_profiles").select("*").order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching all users:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "users")
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllUsers:", error)
    return []
  }
}

// Create user
export async function createUser(userData: CreateUserData): Promise<{
  success: boolean
  user?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] createUser called with:", { ...userData, password: "[REDACTED]" })

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
    })

    if (authError || !authData.user) {
      console.error("❌ [DEBUG] Auth creation error:", authError)
      return { success: false, error: authError?.message || "Failed to create auth user" }
    }

    console.log("👤 [DEBUG] Auth user created:", authData.user.id)

    // Create user profile
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      full_name: `${userData.first_name} ${userData.last_name}`,
      role: userData.role,
      is_active: userData.is_active !== false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [DEBUG] Profile creation error:", profileError)
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    console.log("✅ [DEBUG] User created successfully:", profile.email)
    return { success: true, user: profile }
  } catch (error) {
    console.error("❌ [DEBUG] Error in createUser:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update user
export async function updateUser(
  userId: string,
  updates: UpdateUserData,
): Promise<{
  success: boolean
  user?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateUser called with:", userId, updates)

    const updateData = {
      ...updates,
      updated_at: new Date().toISOString(),
    }

    // Update full_name if first_name or last_name changed
    if (updates.first_name || updates.last_name) {
      const currentProfile = await getUserProfile(userId)
      if (currentProfile) {
        const firstName = updates.first_name || currentProfile.first_name
        const lastName = updates.last_name || currentProfile.last_name
        updateData.full_name = `${firstName} ${lastName}`
      }
    }

    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    if (error) {
      console.error("❌ [DEBUG] Error updating user:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User updated successfully:", data.email)
    return { success: true, user: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateUser:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Delete user (soft delete)
export async function deleteUser(userId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] deleteUser called with:", userId)

    const { error } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("❌ [DEBUG] Error deleting user:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User deleted successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in deleteUser:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Sign in user
export async function signInUser(
  email: string,
  password: string,
): Promise<{
  success: boolean
  user?: UserWithLocation
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] signInUser called with email:", email)

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error || !data.user) {
      console.error("❌ [DEBUG] Sign in error:", error)
      return { success: false, error: error?.message || "Sign in failed" }
    }

    console.log("👤 [DEBUG] User signed in:", data.user.id)

    // Get user profile with location context
    const profileResult = await getCurrentUserWithProfile()
    if (!profileResult.success) {
      return { success: false, error: profileResult.error }
    }

    return { success: true, user: profileResult.user }
  } catch (error) {
    console.error("❌ [DEBUG] Error in signInUser:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Sign out user
export async function signOutUser(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] signOutUser called")

    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("❌ [DEBUG] Sign out error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User signed out successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in signOutUser:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Check if user has access to location
export async function userHasLocationAccess(userId: string, locationId: string): Promise<boolean> {
  try {
    console.log("🔍 [DEBUG] userHasLocationAccess called with:", { userId, locationId })

    // Check if user is admin (admins have access to all locations)
    const profile = await getUserProfile(userId)
    if (profile?.role === "admin") {
      console.log("✅ [DEBUG] User is admin, has access to all locations")
      return true
    }

    // Check if user is assigned to this location
    const { data, error } = await supabase
      .from("user_location_assignments")
      .select("location_id")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (error && error.code !== "PGRST116") {
      console.error("❌ [DEBUG] Error checking location access:", error)
      return false
    }

    const hasAccess = !!data
    console.log("📍 [DEBUG] User location access:", hasAccess)
    return hasAccess
  } catch (error) {
    console.error("❌ [DEBUG] Error in userHasLocationAccess:", error)
    return false
  }
}

// Get users by location
export async function getUsersByLocation(locationId: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUsersByLocation called with:", locationId)

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        user_profiles (*)
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ [DEBUG] Error fetching users by location:", error)
      return []
    }

    const users = (data || []).map((assignment: any) => assignment.user_profiles).filter(Boolean)
    console.log("✅ [DEBUG] Found", users.length, "users for location")
    return users
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUsersByLocation:", error)
    return []
  }
}

// Search users
export async function searchUsers(query: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] searchUsers called with query:", query)

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
      .eq("is_active", true)
      .order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error searching users:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "users matching query")
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in searchUsers:", error)
    return []
  }
}

// Get users by role
export async function getUsersByRole(role: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUsersByRole called with role:", role)

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("role", role)
      .eq("is_active", true)
      .order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching users by role:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "users with role:", role)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUsersByRole:", error)
    return []
  }
}
