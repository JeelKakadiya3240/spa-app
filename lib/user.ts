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

// Helper function to get user's location assignments
async function getUserLocationAssignments(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase.from("user_location_assignments").select("location_id").eq("user_id", userId)

    if (error) {
      console.error("Error fetching user location assignments:", error)
      return []
    }

    return (data || []).map((assignment) => assignment.location_id)
  } catch (error) {
    console.error("Error in getUserLocationAssignments:", error)
    return []
  }
}

// Helper function to update user's location assignments
async function updateUserLocationAssignments(userId: string, locationIds: string[]): Promise<boolean> {
  try {
    // Get current user for assigned_by field
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const assignedBy = user?.id || userId

    console.log("🔄 [DEBUG] Updating location assignments for user:", userId)
    console.log("📍 [DEBUG] New location IDs:", locationIds)

    // First, remove all existing assignments
    const { error: deleteError } = await supabase.from("user_location_assignments").delete().eq("user_id", userId)

    if (deleteError) {
      console.error("❌ [DEBUG] Error deleting existing assignments:", deleteError)
      return false
    }

    // Then, add new assignments if any
    if (locationIds.length > 0) {
      const assignments = locationIds.map((locationId) => ({
        user_id: userId,
        location_id: locationId,
        assigned_by: assignedBy,
        assigned_at: new Date().toISOString(),
      }))

      const { error: insertError } = await supabase.from("user_location_assignments").insert(assignments)

      if (insertError) {
        console.error("❌ [DEBUG] Error inserting new assignments:", insertError)
        return false
      }
    }

    return true
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateUserLocationAssignments:", error)
    return false
  }
}

// Get current user with profile
export async function getCurrentUserWithProfile(): Promise<{
  user: any
  profile: UserProfile | null
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getCurrentUserWithProfile called")

    // Get the current authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    console.log("📡 [DEBUG] Auth user response:", { user: user?.id, error: userError })

    if (userError) {
      return { user: null, profile: null, error: userError.message }
    }

    if (!user) {
      return { user: null, profile: null, error: "No authenticated user" }
    }

    // Get the user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    console.log("📡 [DEBUG] Profile response:", { profile, error: profileError })

    if (profileError) {
      return { user, profile: null, error: profileError.message }
    }

    if (!profile) {
      return { user, profile: null, error: "No profile found" }
    }

    // Get user's location assignments
    const locationIds = await getUserLocationAssignments(user.id)

    // Build complete profile
    const fullProfile: UserProfile = {
      id: profile.id,
      email: profile.email || user.email || "",
      first_name: profile.first_name || "",
      last_name: profile.last_name || "",
      full_name: `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
      role: profile.role || "consultant",
      is_active: profile.is_active !== false,
      current_location_id: profile.current_location_id || null,
      view_all_locations: profile.view_all_locations || false,
      location_ids: locationIds,
      created_at: profile.created_at || new Date().toISOString(),
      updated_at: profile.updated_at || new Date().toISOString(),
    }

    console.log("✅ [DEBUG] Full profile built:", fullProfile)

    return { user, profile: fullProfile }
  } catch (error) {
    console.error("❌ [DEBUG] getCurrentUserWithProfile error:", error)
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
    console.log("🔍 [DEBUG] getUserProfile called with:", userId)

    const { data, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    console.log("📡 [DEBUG] getUserProfile response:", { data, error })

    if (error) {
      console.error("Error fetching user profile:", error)
      return null
    }

    // Get user's location assignments
    const locationIds = await getUserLocationAssignments(userId)

    return {
      id: data.id,
      email: data.email || "",
      first_name: data.first_name || "",
      last_name: data.last_name || "",
      full_name: `${data.first_name || ""} ${data.last_name || ""}`.trim() || "User",
      role: data.role || "consultant",
      is_active: data.is_active !== false,
      current_location_id: data.current_location_id || null,
      view_all_locations: data.view_all_locations || false,
      location_ids: locationIds,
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
    console.log("🔍 [DEBUG] getAllUsers called")

    const { data, error } = await supabase.from("user_profiles").select("*").order("first_name")

    console.log("📡 [DEBUG] getAllUsers response:", { count: data?.length, error })

    if (error) {
      console.error("Error fetching user profiles:", error)
      return []
    }

    // Get location assignments for all users
    const usersWithLocations = await Promise.all(
      (data || []).map(async (profile) => {
        const locationIds = await getUserLocationAssignments(profile.id)

        return {
          id: profile.id,
          email: profile.email || "",
          first_name: profile.first_name || "",
          last_name: profile.last_name || "",
          full_name: `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
          role: profile.role || "consultant",
          is_active: profile.is_active !== false,
          current_location_id: profile.current_location_id || null,
          view_all_locations: profile.view_all_locations || false,
          location_ids: locationIds,
          created_at: profile.created_at || new Date().toISOString(),
          updated_at: profile.updated_at || new Date().toISOString(),
        }
      }),
    )

    return usersWithLocations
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
    console.log("🔍 [DEBUG] createUser called with:", JSON.stringify(userData, null, 2))

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
    })

    console.log("📡 [DEBUG] Auth signup response:", { user: authData.user?.id, error: authError })

    if (authError) {
      return { success: false, error: authError.message }
    }

    if (!authData.user) {
      return { success: false, error: "Failed to create user" }
    }

    // Create user profile
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      role: userData.role,
      is_active: true,
      current_location_id: userData.current_location_id || null,
      view_all_locations: userData.role === "admin",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log("📝 [DEBUG] Creating profile with data:", JSON.stringify(profileData, null, 2))

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    console.log("📡 [DEBUG] Profile creation response:", { profile, error: profileError })

    if (profileError) {
      // Try to clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    // Create location assignments if provided and not admin
    if (userData.location_ids && userData.location_ids.length > 0 && userData.role !== "admin") {
      const success = await updateUserLocationAssignments(authData.user.id, userData.location_ids)
      if (!success) {
        console.warn("⚠️ [DEBUG] Failed to create location assignments, but user was created")
      }
    }

    return {
      success: true,
      user: authData.user,
      profile: profile,
    }
  } catch (error) {
    console.error("❌ [DEBUG] createUser error:", error)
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
    console.log("🔍 [DEBUG] updateUser called")
    console.log("🆔 [DEBUG] User ID:", userId)
    console.log("📝 [DEBUG] Update data:", JSON.stringify(updates, null, 2))

    // First, let's check if the user exists
    console.log("🔍 [DEBUG] Checking if user exists...")
    const { data: existingUser, error: fetchError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .single()

    console.log("📡 [DEBUG] Existing user check:", { existingUser: existingUser?.id, error: fetchError })

    if (fetchError) {
      console.error("❌ [DEBUG] Error fetching existing user:", fetchError)
      return { success: false, error: `User not found: ${fetchError.message}` }
    }

    if (!existingUser) {
      console.error("❌ [DEBUG] User not found in database")
      return { success: false, error: "User not found" }
    }

    console.log("✅ [DEBUG] User exists, proceeding with update...")

    // Prepare the update data for user_profiles table
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Add only the fields that exist in the database
    if (updates.first_name !== undefined) updateData.first_name = updates.first_name
    if (updates.last_name !== undefined) updateData.last_name = updates.last_name
    if (updates.role !== undefined) updateData.role = updates.role
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active
    if (updates.current_location_id !== undefined) updateData.current_location_id = updates.current_location_id
    if (updates.view_all_locations !== undefined) updateData.view_all_locations = updates.view_all_locations

    console.log("📝 [DEBUG] Final update payload:", JSON.stringify(updateData, null, 2))

    // Perform the update
    console.log("🔄 [DEBUG] Executing update query...")
    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    console.log("📡 [DEBUG] Update query response:", { data: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Update error:", error)
      return { success: false, error: error.message }
    }

    // Handle location assignments separately
    if (updates.location_ids !== undefined) {
      console.log("🏢 [DEBUG] Updating location assignments...")
      // If view_all_locations is true, clear location assignments
      const locationIds = updates.view_all_locations === true ? [] : updates.location_ids

      const locationSuccess = await updateUserLocationAssignments(userId, locationIds)
      if (!locationSuccess) {
        console.warn("⚠️ [DEBUG] Failed to update location assignments")
        return { success: false, error: "Failed to update location assignments" }
      }
    }

    // Get the updated profile with location assignments
    const updatedProfile = await getUserProfile(userId)

    if (!updatedProfile) {
      return { success: false, error: "Failed to fetch updated profile" }
    }

    console.log("✅ [DEBUG] User updated successfully:", updatedProfile.id)

    return {
      success: true,
      profile: updatedProfile,
    }
  } catch (error) {
    console.error("❌ [DEBUG] updateUser catch block:", error)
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
    console.log("🔍 [DEBUG] setCurrentLocation called with:", locationId)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Not authenticated" }
    }

    console.log("🔄 [DEBUG] Setting current location for user:", user.id)

    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)

    console.log("📡 [DEBUG] setCurrentLocation response:", { error })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] setCurrentLocation error:", error)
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

    console.log("📡 [DEBUG] deleteUser response:", { error })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] deleteUser error:", error)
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
    console.log("🔍 [DEBUG] signInUser called with email:", email)

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    console.log("📡 [DEBUG] signInUser response:", { user: data.user?.id, error })

    if (error) {
      return { success: false, error: error.message }
    }

    if (!data.user) {
      return { success: false, error: "No user returned" }
    }

    // Get user profile
    const { profile } = await getCurrentUserWithProfile()

    return {
      success: true,
      user: data.user,
      profile,
    }
  } catch (error) {
    console.error("❌ [DEBUG] signInUser error:", error)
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

    console.log("📡 [DEBUG] signOutUser response:", { error })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] signOutUser error:", error)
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
    console.log("🔍 [DEBUG] getUsersByLocation called with:", locationId)

    // Get all user IDs assigned to this location
    const { data: assignments, error: assignmentError } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("location_id", locationId)

    console.log("📡 [DEBUG] Location assignments response:", { count: assignments?.length, error: assignmentError })

    if (assignmentError) {
      console.error("Error fetching location assignments:", assignmentError)
      return []
    }

    if (!assignments || assignments.length === 0) {
      return []
    }

    const userIds = assignments.map((a) => a.user_id)

    // Get user profiles for these users
    const { data: profiles, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .in("id", userIds)
      .eq("is_active", true)
      .order("first_name")

    console.log("📡 [DEBUG] User profiles response:", { count: profiles?.length, error: profileError })

    if (profileError) {
      console.error("Error fetching user profiles:", profileError)
      return []
    }

    // Get location assignments for each user
    const usersWithLocations = await Promise.all(
      (profiles || []).map(async (profile) => {
        const locationIds = await getUserLocationAssignments(profile.id)

        return {
          id: profile.id,
          email: profile.email || "",
          first_name: profile.first_name || "",
          last_name: profile.last_name || "",
          full_name: `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
          role: profile.role || "consultant",
          is_active: profile.is_active !== false,
          current_location_id: profile.current_location_id || null,
          view_all_locations: profile.view_all_locations || false,
          location_ids: locationIds,
          created_at: profile.created_at || new Date().toISOString(),
          updated_at: profile.updated_at || new Date().toISOString(),
        }
      }),
    )

    return usersWithLocations
  } catch (error) {
    console.error("Error in getUsersByLocation:", error)
    return []
  }
}

// Search users
export async function searchUsers(query: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] searchUsers called with:", query)

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%`)
      .eq("is_active", true)
      .order("first_name")

    console.log("📡 [DEBUG] searchUsers response:", { count: data?.length, error })

    if (error) {
      console.error("Error searching users:", error)
      return []
    }

    // Get location assignments for all users
    const usersWithLocations = await Promise.all(
      (data || []).map(async (profile) => {
        const locationIds = await getUserLocationAssignments(profile.id)

        return {
          id: profile.id,
          email: profile.email || "",
          first_name: profile.first_name || "",
          last_name: profile.last_name || "",
          full_name: `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
          role: profile.role || "consultant",
          is_active: profile.is_active !== false,
          current_location_id: profile.current_location_id || null,
          view_all_locations: profile.view_all_locations || false,
          location_ids: locationIds,
          created_at: profile.created_at || new Date().toISOString(),
          updated_at: profile.updated_at || new Date().toISOString(),
        }
      }),
    )

    return usersWithLocations
  } catch (error) {
    console.error("Error in searchUsers:", error)
    return []
  }
}

// Get users by role
export async function getUsersByRole(role: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUsersByRole called with:", role)

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("role", role)
      .eq("is_active", true)
      .order("first_name")

    console.log("📡 [DEBUG] getUsersByRole response:", { count: data?.length, error })

    if (error) {
      console.error("Error fetching users by role:", error)
      return []
    }

    // Get location assignments for all users
    const usersWithLocations = await Promise.all(
      (data || []).map(async (profile) => {
        const locationIds = await getUserLocationAssignments(profile.id)

        return {
          id: profile.id,
          email: profile.email || "",
          first_name: profile.first_name || "",
          last_name: profile.last_name || "",
          full_name: `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "User",
          role: profile.role || "consultant",
          is_active: profile.is_active !== false,
          current_location_id: profile.current_location_id || null,
          view_all_locations: profile.view_all_locations || false,
          location_ids: locationIds,
          created_at: profile.created_at || new Date().toISOString(),
          updated_at: profile.updated_at || new Date().toISOString(),
        }
      }),
    )

    return usersWithLocations
  } catch (error) {
    console.error("Error in getUsersByRole:", error)
    return []
  }
}
