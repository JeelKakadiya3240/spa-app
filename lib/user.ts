import { supabase } from "@/lib/supabase"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
  full_name?: string | null
  role: UserRole
  location_ids?: string[] | null // Keep for backward compatibility, but will be computed
  primary_location_id?: string | null
  current_location_id?: string | null
  view_all_locations?: boolean
  is_active: boolean
  phone?: string | null
  created_at: string
  updated_at?: string | null
}

export interface CreateUserData {
  email: string
  password: string
  first_name: string
  last_name: string
  role: UserRole
  location_ids: string[]
  current_location_id: string | null
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: UserRole
  is_active?: boolean
  current_location_id?: string | null
  view_all_locations?: boolean
  location_ids?: string[]
}

export interface UserWithLocations extends UserProfile {
  locations: {
    id: string
    name: string
    city: string
    state: string
    assigned_at: string
    assigned_by?: string
  }[]
}

export interface LocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
}

// Get current user with profile and location context
export async function getCurrentUserWithProfile(): Promise<{
  success: boolean
  user?: UserProfile
  profile?: UserProfile
  availableLocations?: any[]
  needsLocationSelection?: boolean
  error?: string
} | null> {
  try {
    console.log("🔍 [DEBUG] getCurrentUserWithProfile called")

    // Get the current authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    console.log("📡 [DEBUG] Auth user response:", { user: user?.id, error: userError })

    if (userError) {
      console.error("❌ [DEBUG] Auth error:", userError)
      return { success: false, error: "Authentication error" }
    }

    if (!user) {
      console.log("ℹ️ [DEBUG] No authenticated user")
      return { success: false, error: "Not authenticated" }
    }

    // Get the user profile with computed location_ids
    const profile = await getUserProfileWithLocations(user.id)

    if (!profile) {
      console.log("❌ [DEBUG] No profile found")
      return { success: false, error: "Profile not found" }
    }

    // Get available locations using the new function
    const { data: locationData, error: locationError } = await supabase.rpc("get_user_effective_locations", {
      target_user_id: user.id,
    })

    let availableLocations: any[] = []
    if (locationError) {
      console.error("❌ [DEBUG] Error fetching locations:", locationError)
    } else {
      availableLocations = locationData || []
    }

    console.log("📍 [DEBUG] Available locations:", availableLocations.length)

    const result = {
      success: true,
      user: profile,
      profile,
      availableLocations,
      needsLocationSelection: false,
    }

    console.log("✅ [DEBUG] getCurrentUserWithProfile completed successfully")
    return result
  } catch (error) {
    console.error("❌ [DEBUG] getCurrentUserWithProfile error:", error)
    return { success: false, error: "Unknown error" }
  }
}

// Get user profile with computed location_ids from assignments
async function getUserProfileWithLocations(userId: string): Promise<UserProfile | null> {
  try {
    console.log("🔍 [DEBUG] getUserProfileWithLocations called with:", userId)

    // Get base profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .single()

    if (profileError || !profile) {
      console.error("❌ [DEBUG] Error fetching profile:", profileError)
      return null
    }

    // Get location assignments and compute location_ids
    const { data: assignments, error: assignmentError } = await supabase
      .from("user_location_assignments")
      .select("location_id")
      .eq("user_id", userId)

    if (assignmentError) {
      console.error("❌ [DEBUG] Error fetching assignments:", assignmentError)
      // Continue without assignments
    }

    // Compute location_ids for backward compatibility
    const location_ids = assignments?.map((a) => a.location_id) || []

    return {
      ...profile,
      location_ids,
    }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserProfileWithLocations:", error)
    return null
  }
}

// Get all user profiles with computed location_ids
export async function getAllUsers(): Promise<{
  success: boolean
  users?: UserProfile[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllUsers called")

    // Get all profiles
    const { data: profiles, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false })

    if (profileError) {
      console.error("❌ [DEBUG] Error fetching user profiles:", profileError)
      return { success: false, error: profileError.message }
    }

    // Get all location assignments
    const { data: assignments, error: assignmentError } = await supabase
      .from("user_location_assignments")
      .select("user_id, location_id")

    if (assignmentError) {
      console.error("❌ [DEBUG] Error fetching assignments:", assignmentError)
      // Continue without assignments
    }

    // Compute location_ids for each user
    const users: UserProfile[] = (profiles || []).map((profile) => {
      const userAssignments = assignments?.filter((a) => a.user_id === profile.id) || []
      const location_ids = userAssignments.map((a) => a.location_id)

      return {
        ...profile,
        location_ids,
      }
    })

    console.log("📡 [DEBUG] getAllUsers response:", { count: users.length })
    return { success: true, users }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllUsers:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Create user with location assignments
export async function createUser(userData: CreateUserData): Promise<{
  success: boolean
  user?: any
  profile?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] createUser called with:", JSON.stringify(userData, null, 2))

    // Create auth user using admin API
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    console.log("📡 [DEBUG] Auth user creation response:", { user: authData.user?.id, error: authError })

    if (authError || !authData.user) {
      console.error("❌ [DEBUG] Auth user creation error:", authError)
      return { success: false, error: authError?.message || "Failed to create user account" }
    }

    // Create user profile (without location_ids in the profile table)
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      full_name: `${userData.first_name} ${userData.last_name}`,
      role: userData.role,
      current_location_id: userData.current_location_id || null,
      view_all_locations: userData.role === "admin",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log("📝 [DEBUG] Creating profile with data:", JSON.stringify(profileData, null, 2))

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

    // Create location assignments if not admin
    if (userData.role !== "admin" && userData.location_ids.length > 0) {
      const assignments = userData.location_ids.map((locationId) => ({
        user_id: authData.user.id,
        location_id: locationId,
        assigned_at: new Date().toISOString(),
        assigned_by: null, // Could be set to current user ID if available
      }))

      const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

      if (assignmentError) {
        console.error("❌ [DEBUG] Location assignment error:", assignmentError)
        // Don't fail the entire operation, but log the error
      }
    }

    console.log("✅ [DEBUG] User created successfully:", profile.id)

    return {
      success: true,
      user: authData.user,
      profile: {
        ...profile,
        location_ids: userData.location_ids,
      },
    }
  } catch (err) {
    console.error("❌ [DEBUG] createUser error:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    }
  }
}

// Update user with location assignments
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

    // First, verify the user exists and get current data
    const { data: existingUser, error: fetchError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .single()

    if (fetchError || !existingUser) {
      console.error("❌ [DEBUG] Error fetching user before update:", fetchError)
      return { success: false, error: `User not found: ${fetchError?.message}` }
    }

    console.log("✅ [DEBUG] User exists, proceeding with update")

    // Build the profile update object (excluding location_ids)
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Add fields that are being updated
    if (updates.first_name !== undefined) updateData.first_name = updates.first_name
    if (updates.last_name !== undefined) updateData.last_name = updates.last_name
    if (updates.role !== undefined) updateData.role = updates.role
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active
    if (updates.current_location_id !== undefined) updateData.current_location_id = updates.current_location_id
    if (updates.view_all_locations !== undefined) updateData.view_all_locations = updates.view_all_locations

    // Update full_name if first_name or last_name changed
    if (updates.first_name !== undefined || updates.last_name !== undefined) {
      const firstName = updates.first_name ?? existingUser.first_name ?? ""
      const lastName = updates.last_name ?? existingUser.last_name ?? ""
      updateData.full_name = `${firstName} ${lastName}`.trim()
    }

    console.log("📤 [DEBUG] Profile update payload:", JSON.stringify(updateData, null, 2))

    // Update the profile
    const { data: updatedData, error: updateError } = await supabase
      .from("user_profiles")
      .update(updateData)
      .eq("id", userId)
      .select("*")

    if (updateError || !updatedData || updatedData.length === 0) {
      console.error("❌ [DEBUG] Profile update error:", updateError)
      return { success: false, error: `Update failed: ${updateError?.message}` }
    }

    const updatedProfile = updatedData[0]

    // Handle location assignments if provided
    if (updates.location_ids !== undefined) {
      console.log("📍 [DEBUG] Updating location assignments:", updates.location_ids)

      // First, remove all current assignments
      const { error: deleteError } = await supabase.from("user_location_assignments").delete().eq("user_id", userId)

      if (deleteError) {
        console.error("❌ [DEBUG] Error removing old assignments:", deleteError)
      }

      // Then create new assignments
      if (updates.location_ids.length > 0) {
        const assignments = updates.location_ids.map((locationId) => ({
          user_id: userId,
          location_id: locationId,
          assigned_at: new Date().toISOString(),
          assigned_by: null, // Could be set to current user ID
        }))

        const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

        if (assignmentError) {
          console.error("❌ [DEBUG] Location assignment error:", assignmentError)
          return { success: false, error: `Location assignment failed: ${assignmentError.message}` }
        }
      }
    }

    console.log("✅ [DEBUG] User updated successfully:", updatedProfile.id)

    // Return profile with computed location_ids
    const finalProfile = await getUserProfileWithLocations(userId)

    return {
      success: true,
      profile: finalProfile || updatedProfile,
    }
  } catch (error) {
    console.error("❌ [DEBUG] updateUser catch block:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Get users with their location assignments
export async function getUsersWithLocations(): Promise<{
  success: boolean
  users?: UserWithLocations[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getUsersWithLocations called")

    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (
          id,
          location_id,
          assigned_at,
          assigned_by,
          locations (
            id,
            name,
            city,
            state
          )
        )
      `)
      .order("full_name")

    console.log("📡 [DEBUG] getUsersWithLocations response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching users with locations:", error)
      return { success: false, error: error.message }
    }

    const usersWithLocations: UserWithLocations[] = (data || []).map((user) => {
      const assignments = user.user_location_assignments || []

      return {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        full_name: user.full_name,
        role: user.role,
        location_ids: assignments.map((a) => a.location_id),
        primary_location_id: user.primary_location_id,
        current_location_id: user.current_location_id,
        view_all_locations: user.view_all_locations,
        is_active: user.is_active,
        phone: user.phone,
        created_at: user.created_at,
        updated_at: user.updated_at,
        locations: assignments.map((assignment: any) => ({
          id: assignment.locations.id,
          name: assignment.locations.name,
          city: assignment.locations.city,
          state: assignment.locations.state,
          assigned_at: assignment.assigned_at,
          assigned_by: assignment.assigned_by,
        })),
      }
    })

    return { success: true, users: usersWithLocations }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUsersWithLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Helper function to assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
  assignedBy?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] assignUserToLocation called:", { userId, locationId, assignedBy })

    const { data, error } = await supabase.rpc("assign_user_to_location", {
      target_user_id: userId,
      target_location_id: locationId,
      assigned_by_user_id: assignedBy || null,
    })

    if (error) {
      console.error("❌ [DEBUG] Error assigning user to location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in assignUserToLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Helper function to remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] removeUserFromLocation called:", { userId, locationId })

    const { data, error } = await supabase.rpc("remove_user_from_location", {
      target_user_id: userId,
      target_location_id: locationId,
    })

    if (error) {
      console.error("❌ [DEBUG] Error removing user from location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in removeUserFromLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Get user location assignments with audit trail
export async function getUserLocationAssignments(userId: string): Promise<{
  success: boolean
  assignments?: LocationAssignment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getUserLocationAssignments called with:", userId)

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
        locations (name, city, state),
        assigned_by_user:assigned_by (full_name, email)
      `)
      .eq("user_id", userId)
      .order("assigned_at", { ascending: false })

    if (error) {
      console.error("❌ [DEBUG] Error fetching user assignments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, assignments: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserLocationAssignments:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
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

// Set current location for user
export async function setCurrentLocation(locationId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] setCurrentLocation called with:", locationId)

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError) {
      console.error("❌ [DEBUG] Auth error:", authError)
      return { success: false, error: "Authentication error" }
    }

    if (!user) {
      console.log("ℹ️ [DEBUG] No authenticated user")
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

// Get user profile by ID
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    console.log("🔍 [DEBUG] getUserProfile called with:", userId)
    return await getUserProfileWithLocations(userId)
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserProfile:", error)
    return null
  }
}

// Get active users only
export async function getActiveUsers(): Promise<{
  success: boolean
  users?: UserProfile[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getActiveUsers called")

    const { data, error } = await supabase.from("user_profiles").select("*").eq("is_active", true).order("full_name")

    console.log("📡 [DEBUG] getActiveUsers response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching active users:", error)
      return { success: false, error: error.message }
    }

    // Add computed location_ids for each user
    const users: UserProfile[] = []
    for (const profile of data || []) {
      const userWithLocations = await getUserProfileWithLocations(profile.id)
      if (userWithLocations) {
        users.push(userWithLocations)
      }
    }

    return { success: true, users }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getActiveUsers:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get user by ID
export async function getUserById(id: string): Promise<{
  success: boolean
  user?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getUserById called with:", id)

    const user = await getUserProfileWithLocations(id)

    if (!user) {
      return { success: false, error: "User not found" }
    }

    return { success: true, user }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserById:", error)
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
    const result = await getCurrentUserWithProfile()

    return {
      success: true,
      user: data.user,
      profile: result?.profile,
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
    if (profile.role === "admin" || profile.view_all_locations) return true

    // Check if user is assigned to this location
    if (profile.location_ids && Array.isArray(profile.location_ids)) {
      return profile.location_ids.includes(locationId)
    }

    return false
  } catch (error) {
    console.error("❌ [DEBUG] Error in userHasLocationAccess:", error)
    return false
  }
}

// Get users by location
export async function getUsersByLocation(locationId: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUsersByLocation called with:", locationId)

    // Get users assigned to this location or with all-location access
    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments!inner (location_id)
      `)
      .or(`user_location_assignments.location_id.eq.${locationId},view_all_locations.eq.true`)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    console.log("📡 [DEBUG] getUsersByLocation response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching users by location:", error)
      return []
    }

    // Compute location_ids for each user
    const users: UserProfile[] = []
    for (const profile of data || []) {
      const userWithLocations = await getUserProfileWithLocations(profile.id)
      if (userWithLocations) {
        users.push(userWithLocations)
      }
    }

    return users
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUsersByLocation:", error)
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
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,first_name.ilike.%${query}%,last_name.ilike.%${query}%`)
      .eq("is_active", true)
      .order("full_name")

    console.log("📡 [DEBUG] searchUsers response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error searching users:", error)
      return []
    }

    // Compute location_ids for each user
    const users: UserProfile[] = []
    for (const profile of data || []) {
      const userWithLocations = await getUserProfileWithLocations(profile.id)
      if (userWithLocations) {
        users.push(userWithLocations)
      }
    }

    return users
  } catch (error) {
    console.error("❌ [DEBUG] Error in searchUsers:", error)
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
      .order("full_name")

    console.log("📡 [DEBUG] getUsersByRole response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching users by role:", error)
      return []
    }

    // Compute location_ids for each user
    const users: UserProfile[] = []
    for (const profile of data || []) {
      const userWithLocations = await getUserProfileWithLocations(profile.id)
      if (userWithLocations) {
        users.push(userWithLocations)
      }
    }

    return users
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUsersByRole:", error)
    return []
  }
}

// Get user statistics
export async function getUserStats(): Promise<{
  total: number
  active: number
  inactive: number
  byRole: Record<string, number>
}> {
  try {
    console.log("🔍 [DEBUG] getUserStats called")

    const { data, error } = await supabase.from("user_profiles").select("role, is_active")

    if (error) {
      console.error("❌ [DEBUG] Error fetching user stats:", error)
      return { total: 0, active: 0, inactive: 0, byRole: {} }
    }

    const total = data?.length || 0
    const active = data?.filter((user) => user.is_active).length || 0
    const inactive = total - active

    const byRole: Record<string, number> = {}
    data?.forEach((user) => {
      byRole[user.role] = (byRole[user.role] || 0) + 1
    })

    const stats = { total, active, inactive, byRole }
    console.log("✅ [DEBUG] User stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserStats:", error)
    return { total: 0, active: 0, inactive: 0, byRole: {} }
  }
}
