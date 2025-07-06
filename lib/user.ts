import { supabase } from "./supabase"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: UserRole
  is_active: boolean
  current_location_id: string | null
  view_all_locations: boolean
  location_ids: string[]
  created_at: string
  updated_at: string
}

export interface CreateUserData {
  email: string
  password: string
  first_name: string
  last_name: string
  role: UserRole
  location_ids?: string[]
  current_location_id?: string
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: UserRole
  is_active?: boolean
  current_location_id?: string
  view_all_locations?: boolean
  location_ids?: string[]
}

// Get current user with profile
export async function getCurrentUserWithProfile(): Promise<{
  user: any
  profile: UserProfile | null
  error?: string
}> {
  try {
    console.log("🔍 Getting current user...")

    // Get the current authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      console.error("❌ Auth error:", userError)
      return { user: null, profile: null, error: userError.message }
    }

    if (!user) {
      console.log("❌ No authenticated user found")
      return { user: null, profile: null, error: "No authenticated user" }
    }

    console.log("✅ Found authenticated user:", user.id)

    // Get the user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("❌ Profile error:", profileError)
      return { user, profile: null, error: profileError.message }
    }

    if (!profile) {
      console.log("❌ No profile found for user")
      return { user, profile: null, error: "No profile found" }
    }

    console.log("✅ Found user profile:", profile)

    // Ensure all required fields are present with defaults
    const fullProfile: UserProfile = {
      id: profile.id,
      email: profile.email || user.email || "",
      first_name: profile.first_name || "",
      last_name: profile.last_name || "",
      full_name: profile.full_name || `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
      role: profile.role || "consultant",
      is_active: profile.is_active !== false,
      current_location_id: profile.current_location_id || null,
      view_all_locations: profile.view_all_locations || false,
      location_ids: Array.isArray(profile.location_ids) ? profile.location_ids : [],
      created_at: profile.created_at || new Date().toISOString(),
      updated_at: profile.updated_at || new Date().toISOString(),
    }

    return { user, profile: fullProfile }
  } catch (error) {
    console.error("❌ Error in getCurrentUserWithProfile:", error)
    return {
      user: null,
      profile: null,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get user profile by ID
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    if (error) {
      console.error("Error fetching user profile:", error)
      return null
    }

    return {
      id: data.id,
      email: data.email || "",
      first_name: data.first_name || "",
      last_name: data.last_name || "",
      full_name: data.full_name || `${data.first_name || ""} ${data.last_name || ""}`.trim() || "User",
      role: data.role || "consultant",
      is_active: data.is_active !== false,
      current_location_id: data.current_location_id || null,
      view_all_locations: data.view_all_locations || false,
      location_ids: Array.isArray(data.location_ids) ? data.location_ids : [],
      created_at: data.created_at || new Date().toISOString(),
      updated_at: data.updated_at || new Date().toISOString(),
    }
  } catch (error) {
    console.error("Error in getUserProfile:", error)
    return null
  }
}

// Get all user profiles
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").order("first_name")

    if (error) {
      console.error("Error fetching user profiles:", error)
      return []
    }

    return (
      data?.map((profile) => ({
        id: profile.id,
        email: profile.email || "",
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        full_name: profile.full_name || `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
        role: profile.role || "consultant",
        is_active: profile.is_active !== false,
        current_location_id: profile.current_location_id || null,
        view_all_locations: profile.view_all_locations || false,
        location_ids: Array.isArray(profile.location_ids) ? profile.location_ids : [],
        created_at: profile.created_at || new Date().toISOString(),
        updated_at: profile.updated_at || new Date().toISOString(),
      })) || []
    )
  } catch (error) {
    console.error("Error in getAllUsers:", error)
    return []
  }
}

// Create user
export async function createUser(userData: CreateUserData): Promise<{
  success: boolean
  user?: any
  profile?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 Creating user:", userData.email)

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
    })

    if (authError) {
      console.error("❌ Auth creation error:", authError)
      return { success: false, error: authError.message }
    }

    if (!authData.user) {
      return { success: false, error: "Failed to create user" }
    }

    console.log("✅ Created auth user:", authData.user.id)

    // Create user profile
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      full_name: `${userData.first_name} ${userData.last_name}`,
      role: userData.role,
      is_active: true,
      current_location_id: userData.current_location_id || null,
      view_all_locations: userData.role === "admin",
      location_ids: userData.location_ids || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    if (profileError) {
      console.error("❌ Profile creation error:", profileError)
      // Try to clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    console.log("✅ Created user profile:", profile)

    return {
      success: true,
      user: authData.user,
      profile: profile,
    }
  } catch (error) {
    console.error("❌ Error in createUser:", error)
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
  profile?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 Updating user:", userId, "with updates:", updates)

    // Prepare the update data
    const updateData: any = {
      ...updates,
      updated_at: new Date().toISOString(),
    }

    // If first_name or last_name is updated, update full_name too
    if (updates.first_name || updates.last_name) {
      const { data: currentProfile } = await supabase
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", userId)
        .single()

      if (currentProfile) {
        const firstName = updates.first_name || currentProfile.first_name
        const lastName = updates.last_name || currentProfile.last_name
        updateData.full_name = `${firstName} ${lastName}`.trim()
      }
    }

    // Ensure location_ids is properly formatted
    if (updates.location_ids !== undefined) {
      updateData.location_ids = Array.isArray(updates.location_ids) ? updates.location_ids : []
      console.log("📍 Setting location_ids to:", updateData.location_ids)
    }

    // If view_all_locations is true, clear location_ids
    if (updates.view_all_locations === true) {
      updateData.location_ids = []
      updateData.current_location_id = null
      console.log("🌐 Admin access enabled, clearing specific location assignments")
    }

    // Validate current_location_id is in location_ids (if both are provided)
    if (updateData.location_ids && updateData.location_ids.length > 0 && updateData.current_location_id) {
      if (!updateData.location_ids.includes(updateData.current_location_id)) {
        updateData.current_location_id = updateData.location_ids[0]
        console.log("🔄 Adjusted current_location_id to:", updateData.current_location_id)
      }
    }

    console.log("💾 Final update data:", updateData)

    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    if (error) {
      console.error("❌ User update error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Updated user profile:", data)

    // Return the updated profile in the expected format
    const updatedProfile: UserProfile = {
      id: data.id,
      email: data.email || "",
      first_name: data.first_name || "",
      last_name: data.last_name || "",
      full_name: data.full_name || `${data.first_name || ""} ${data.last_name || ""}`.trim() || "User",
      role: data.role || "consultant",
      is_active: data.is_active !== false,
      current_location_id: data.current_location_id || null,
      view_all_locations: data.view_all_locations || false,
      location_ids: Array.isArray(data.location_ids) ? data.location_ids : [],
      created_at: data.created_at || new Date().toISOString(),
      updated_at: data.updated_at || new Date().toISOString(),
    }

    return {
      success: true,
      profile: updatedProfile,
    }
  } catch (error) {
    console.error("❌ Error in updateUser:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Set current location for user
export async function setCurrentLocation(locationId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Not authenticated" }
    }

    console.log("🔍 Setting current location:", user.id, locationId)

    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)

    if (error) {
      console.error("❌ Set location error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Set current location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ Error in setCurrentLocation:", error)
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
    console.log("🔍 Deleting user:", userId)

    const { error } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("❌ User deletion error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ User deleted successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ Error in deleteUser:", error)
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
  user?: any
  profile?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 Signing in user:", email)

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      console.error("❌ Sign in error:", error)
      return { success: false, error: error.message }
    }

    if (!data.user) {
      return { success: false, error: "No user returned" }
    }

    console.log("✅ User signed in:", data.user.id)

    // Get user profile
    const { profile } = await getCurrentUserWithProfile()

    return {
      success: true,
      user: data.user,
      profile,
    }
  } catch (error) {
    console.error("❌ Error in signInUser:", error)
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
    console.log("🔍 Signing out user")

    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("❌ Sign out error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ User signed out")
    return { success: true }
  } catch (error) {
    console.error("❌ Error in signOutUser:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Check if user has access to location
export async function userHasLocationAccess(userId: string, locationId: string): Promise<boolean> {
  try {
    const profile = await getUserProfile(userId)
    if (!profile) return false

    // Admin users have access to all locations
    if (profile.view_all_locations) return true

    // Check if user is assigned to this location
    return profile.location_ids.includes(locationId)
  } catch (error) {
    console.error("Error checking location access:", error)
    return false
  }
}

// Get users by location
export async function getUsersByLocation(locationId: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .contains("location_ids", [locationId])
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error fetching users by location:", error)
      return []
    }

    return (
      data?.map((profile) => ({
        id: profile.id,
        email: profile.email || "",
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        full_name: profile.full_name || `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
        role: profile.role || "consultant",
        is_active: profile.is_active !== false,
        current_location_id: profile.current_location_id || null,
        view_all_locations: profile.view_all_locations || false,
        location_ids: Array.isArray(profile.location_ids) ? profile.location_ids : [],
        created_at: profile.created_at || new Date().toISOString(),
        updated_at: profile.updated_at || new Date().toISOString(),
      })) || []
    )
  } catch (error) {
    console.error("Error in getUsersByLocation:", error)
    return []
  }
}

// Search users
export async function searchUsers(query: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%`)
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error searching users:", error)
      return []
    }

    return (
      data?.map((profile) => ({
        id: profile.id,
        email: profile.email || "",
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        full_name: profile.full_name || `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
        role: profile.role || "consultant",
        is_active: profile.is_active !== false,
        current_location_id: profile.current_location_id || null,
        view_all_locations: profile.view_all_locations || false,
        location_ids: Array.isArray(profile.location_ids) ? profile.location_ids : [],
        created_at: profile.created_at || new Date().toISOString(),
        updated_at: profile.updated_at || new Date().toISOString(),
      })) || []
    )
  } catch (error) {
    console.error("Error in searchUsers:", error)
    return []
  }
}

// Get users by role
export async function getUsersByRole(role: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("role", role)
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error fetching users by role:", error)
      return []
    }

    return (
      data?.map((profile) => ({
        id: profile.id,
        email: profile.email || "",
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        full_name: profile.full_name || `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
        role: profile.role || "consultant",
        is_active: profile.is_active !== false,
        current_location_id: profile.current_location_id || null,
        view_all_locations: profile.view_all_locations || false,
        location_ids: Array.isArray(profile.location_ids) ? profile.location_ids : [],
        created_at: profile.created_at || new Date().toISOString(),
        updated_at: profile.updated_at || new Date().toISOString(),
      })) || []
    )
  } catch (error) {
    console.error("Error in getUsersByRole:", error)
    return []
  }
}
