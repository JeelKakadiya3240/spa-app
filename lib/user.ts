import { createClient } from "@/lib/supabase"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  first_name?: string
  last_name?: string
  full_name: string
  role: string
  view_all_locations: boolean
  is_active: boolean
  created_at: string
  updated_at: string
  location_ids?: string[] // Computed field for backward compatibility
  current_location_id?: string // New field for current location
}

export interface Location {
  id: string
  name: string
  address?: string
  city: string
  state: string
  is_active: boolean
}

export interface UserWithLocations extends UserProfile {
  locations: Location[]
  location_ids: string[]
}

export interface LocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
}

export interface EffectiveLocation {
  location_id: string
  location_name: string
  location_city: string
  location_state: string
  assigned_at: string
  has_all_access: boolean
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// Create user data interface
export interface CreateUserData {
  email: string
  password: string
  first_name: string
  last_name: string
  role: UserRole
  location_ids: string[]
  current_location_id: string | null
}

// Update user data interface
export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: UserRole
  view_all_locations?: boolean
  is_active?: boolean
  location_ids?: string[]
  current_location_id?: string | null
}

// Get current user with profile and location context
export async function getCurrentUserWithProfile(): Promise<{
  success: boolean
  user?: UserProfile
  profile?: UserProfile
  availableLocations?: EffectiveLocation[]
  needsLocationSelection?: boolean
  error?: string
} | null> {
  try {
    console.log("🔍 [DEBUG] getCurrentUserWithProfile called")

    // Get the current authenticated user
    const supabase = createClient()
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

    // Get available locations using manual query instead of database function
    const { data: locationAssignments, error: locationError } = await supabase
      .from("user_location_assignments")
      .select(`
    location_id,
    assigned_at,
    locations!inner (
      id,
      name,
      city,
      state,
      is_active
    )
  `)
      .eq("user_id", user.id)
      .eq("is_active", true)
      .eq("locations.is_active", true)

    let availableLocations: EffectiveLocation[] = []
    if (locationError) {
      console.error("❌ [DEBUG] Error fetching location assignments:", locationError)
    } else {
      // Transform the data to match EffectiveLocation interface
      availableLocations = (locationAssignments || []).map((assignment) => ({
        location_id: assignment.location_id,
        location_name: assignment.locations.name,
        location_city: assignment.locations.city,
        location_state: assignment.locations.state,
        assigned_at: assignment.assigned_at,
        has_all_access: profile.view_all_locations || false,
      }))

      // If user has view_all_locations, add all active locations
      if (profile.view_all_locations) {
        const { data: allLocations, error: allLocationsError } = await supabase
          .from("locations")
          .select("id, name, city, state")
          .eq("is_active", true)

        if (!allLocationsError && allLocations) {
          // Add locations not already in assignments
          const assignedLocationIds = availableLocations.map((loc) => loc.location_id)
          const additionalLocations = allLocations
            .filter((loc) => !assignedLocationIds.includes(loc.id))
            .map((loc) => ({
              location_id: loc.id,
              location_name: loc.name,
              location_city: loc.city,
              location_state: loc.state,
              assigned_at: new Date().toISOString(),
              has_all_access: true,
            }))

          availableLocations = [...availableLocations, ...additionalLocations]
        }
      }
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
async function getUserProfileWithLocations(userId: string): Promise<UserWithLocations | null> {
  try {
    console.log("🔍 [DEBUG] getUserProfileWithLocations called with:", userId)

    const supabase = createClient()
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
      .select("location_id, locations!inner (id, name, address, city, state, is_active)")
      .eq("user_id", userId)
      .eq("locations.is_active", true)

    if (assignmentError) {
      console.error("❌ [DEBUG] Error fetching assignments:", assignmentError)
      // Continue without assignments
    }

    // Compute location_ids for backward compatibility
    const location_ids = assignments?.map((a) => a.location_id) || []
    const locations = assignments?.map((a) => a.locations).filter(Boolean) || []

    return {
      ...profile,
      locations,
      location_ids,
    }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserProfileWithLocations:", error)
    return null
  }
}

// Get all active users
export async function getAllUsers(): Promise<{ success: boolean; users?: UserProfile[]; error?: string }> {
  try {
    const supabase = createClient()

    // Get all users with their location assignments
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)
      .order("full_name")

    if (usersError) throw usersError

    // For each user, get their location assignments
    const usersWithLocations: UserProfile[] = []

    for (const user of users || []) {
      const userWithLocations = await getUserProfileWithLocations(user.id)
      if (userWithLocations) {
        usersWithLocations.push(userWithLocations)
      }
    }

    return { success: true, users: usersWithLocations }
  } catch (error) {
    console.error("Error fetching users:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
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
    const supabase = createClient()
    // First get all users
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)
      .order("full_name")

    if (usersError) throw usersError

    // Then get location assignments for each user
    const usersWithLocations: UserWithLocations[] = []

    for (const user of users || []) {
      const { data: assignments, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select(`
          location_id,
          locations!inner (
            id,
            name,
            address,
            city,
            state,
            is_active
          )
        `)
        .eq("user_id", user.id)
        .eq("locations.is_active", true)

      if (assignmentsError) {
        console.error("Error fetching assignments for user:", user.id, assignmentsError)
        continue
      }

      const locations = assignments?.map((a) => a.locations).filter(Boolean) || []
      const location_ids = locations.map((l) => l.id)

      usersWithLocations.push({
        ...user,
        locations,
        location_ids,
      })
    }

    return { success: true, users: usersWithLocations }
  } catch (error) {
    console.error("Error fetching users with locations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get effective locations for a user (using manual queries instead of database function)
export async function getUserEffectiveLocations(
  userId: string,
): Promise<{ success: boolean; locations?: EffectiveLocation[]; error?: string }> {
  try {
    const supabase = createClient()

    // Get user profile first to check view_all_locations
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("view_all_locations")
      .eq("id", userId)
      .single()

    if (profileError) {
      throw new Error(`Failed to get user profile: ${profileError.message}`)
    }

    // Get location assignments
    const { data: locationAssignments, error: locationError } = await supabase
      .from("user_location_assignments")
      .select(`
        location_id,
        assigned_at,
        locations!inner (
          id,
          name,
          city,
          state,
          is_active
        )
      `)
      .eq("user_id", userId)
      .eq("is_active", true)
      .eq("locations.is_active", true)

    if (locationError) {
      throw new Error(`Failed to get location assignments: ${locationError.message}`)
    }

    // Transform the data to match EffectiveLocation interface
    let availableLocations: EffectiveLocation[] = (locationAssignments || []).map((assignment) => ({
      location_id: assignment.location_id,
      location_name: assignment.locations.name,
      location_city: assignment.locations.city,
      location_state: assignment.locations.state,
      assigned_at: assignment.assigned_at,
      has_all_access: profile.view_all_locations || false,
    }))

    // If user has view_all_locations, add all active locations
    if (profile.view_all_locations) {
      const { data: allLocations, error: allLocationsError } = await supabase
        .from("locations")
        .select("id, name, city, state")
        .eq("is_active", true)

      if (!allLocationsError && allLocations) {
        // Add locations not already in assignments
        const assignedLocationIds = availableLocations.map((loc) => loc.location_id)
        const additionalLocations = allLocations
          .filter((loc) => !assignedLocationIds.includes(loc.id))
          .map((loc) => ({
            location_id: loc.id,
            location_name: loc.name,
            location_city: loc.city,
            location_state: loc.state,
            assigned_at: new Date().toISOString(),
            has_all_access: true,
          }))

        availableLocations = [...availableLocations, ...additionalLocations]
      }
    }

    return { success: true, locations: availableLocations }
  } catch (error) {
    console.error("Error getting effective locations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
  assignerId?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()

    // Check if assignment already exists
    const { data: existing, error: checkError } = await supabase
      .from("user_location_assignments")
      .select("id")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      // PGRST116 is "not found"
      throw checkError
    }

    if (existing) {
      console.log("Assignment already exists")
      return { success: true }
    }

    // Create new assignment
    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignerId,
      assigned_at: new Date().toISOString(),
    })

    if (error) throw error

    return { success: true }
  } catch (error) {
    console.error("Error assigning user to location:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    const { error } = await supabase
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) throw error

    return { success: true }
  } catch (error) {
    console.error("Error removing user from location:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get user location assignments (direct table access)
export async function getUserLocationAssignments(
  userId: string,
): Promise<{ success: boolean; assignments?: LocationAssignment[]; error?: string }> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from("user_location_assignments")
      .select("*")
      .eq("user_id", userId)
      .order("assigned_at", { ascending: false })

    if (error) throw error

    return { success: true, assignments: data || [] }
  } catch (error) {
    console.error("Error getting user assignments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get all locations
export async function getAllLocations(): Promise<{ success: boolean; locations?: Location[]; error?: string }> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) throw error

    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("Error fetching locations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update createUser function signature
export async function createUser(userData: CreateUserData): Promise<{
  success: boolean
  profile?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] createUser called with:", { ...userData, password: "[REDACTED]" })

    const supabase = createClient()

    // Create auth user first
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (authError) {
      console.error("❌ [DEBUG] Auth creation error:", authError)
      throw authError
    }
    if (!authData.user) {
      console.error("❌ [DEBUG] No user created in auth")
      throw new Error("No user created")
    }

    console.log("✅ [DEBUG] Auth user created:", authData.user.id)

    // Create user profile with minimal data first
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      role: userData.role,
      view_all_locations: userData.role === "admin",
      current_location_id: userData.current_location_id,
      is_active: true,
    }

    console.log("📤 [DEBUG] Creating profile with data:", profileData)

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [DEBUG] Profile creation error:", profileError)
      throw profileError
    }

    console.log("✅ [DEBUG] Profile created successfully")

    // Assign locations if not admin
    if (userData.role !== "admin" && userData.location_ids.length > 0) {
      console.log("🔄 [DEBUG] Assigning locations:", userData.location_ids)
      for (const locationId of userData.location_ids) {
        const result = await assignUserToLocation(authData.user.id, locationId)
        if (!result.success) {
          console.error("❌ [DEBUG] Failed to assign location:", locationId, result.error)
          // Don't throw here, just log the error
        }
      }
    }

    return { success: true, profile }
  } catch (error) {
    console.error("❌ [DEBUG] Error creating user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update updateUser function with better error handling and trigger awareness
export async function updateUser(
  userId: string,
  userData: UpdateUserData,
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateUser called with:", { userId, userData })

    const supabase = createClient()

    // First, get the current user to see what fields exist
    const { data: currentUser, error: getCurrentError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .single()

    if (getCurrentError) {
      console.error("❌ [DEBUG] Error getting current user:", getCurrentError)
      throw new Error(`Failed to get current user: ${getCurrentError.message}`)
    }

    console.log("📋 [DEBUG] Current user data:", currentUser)

    // Build update object with only the fields that should be updated
    // Note: We don't set updated_at or full_name manually as triggers handle these
    const updateData: any = {}

    // Only update fields that are provided and different
    if (userData.first_name !== undefined && userData.first_name !== currentUser.first_name) {
      updateData.first_name = userData.first_name
    }
    if (userData.last_name !== undefined && userData.last_name !== currentUser.last_name) {
      updateData.last_name = userData.last_name
    }
    if (userData.role !== undefined && userData.role !== currentUser.role) {
      updateData.role = userData.role
    }
    if (userData.view_all_locations !== undefined && userData.view_all_locations !== currentUser.view_all_locations) {
      updateData.view_all_locations = userData.view_all_locations
    }
    if (userData.is_active !== undefined && userData.is_active !== currentUser.is_active) {
      updateData.is_active = userData.is_active
    }
    if (
      userData.current_location_id !== undefined &&
      userData.current_location_id !== currentUser.current_location_id
    ) {
      updateData.current_location_id = userData.current_location_id
    }

    console.log("📤 [DEBUG] Update data to be applied:", updateData)

    // Only update if there are changes to make
    let updatedUser = currentUser
    if (Object.keys(updateData).length > 0) {
      console.log("🔄 [DEBUG] Applying profile updates...")

      try {
        const { data: user, error: userError } = await supabase
          .from("user_profiles")
          .update(updateData)
          .eq("id", userId)
          .select()
          .single()

        if (userError) {
          console.error("❌ [DEBUG] Profile update error:", userError)
          console.error("❌ [DEBUG] Error details:", {
            message: userError.message,
            details: userError.details,
            hint: userError.hint,
            code: userError.code,
          })

          // Try to provide more specific error messages
          if (userError.code === "23505") {
            throw new Error(`Duplicate entry: ${userError.message}`)
          } else if (userError.code === "23503") {
            throw new Error(`Foreign key constraint: ${userError.message}`)
          } else if (userError.code === "23514") {
            throw new Error(`Check constraint violation: ${userError.message}`)
          } else {
            throw new Error(`Profile update failed: ${userError.message}`)
          }
        }

        updatedUser = user
        console.log("✅ [DEBUG] Profile updated successfully")
      } catch (dbError) {
        console.error("❌ [DEBUG] Database operation failed:", dbError)
        throw dbError
      }
    } else {
      console.log("ℹ️ [DEBUG] No profile changes needed")
    }

    // Handle location assignments if provided and user doesn't have view_all_locations
    if (userData.location_ids !== undefined && !userData.view_all_locations) {
      console.log("🔄 [DEBUG] Updating location assignments:", userData.location_ids)

      try {
        // Remove all existing assignments
        const { error: deleteError } = await supabase.from("user_location_assignments").delete().eq("user_id", userId)

        if (deleteError) {
          console.error("❌ [DEBUG] Error removing existing assignments:", deleteError)
          throw new Error(`Failed to remove existing assignments: ${deleteError.message}`)
        }

        console.log("✅ [DEBUG] Existing assignments removed")

        // Add new assignments
        if (userData.location_ids.length > 0) {
          for (const locationId of userData.location_ids) {
            console.log("➕ [DEBUG] Adding assignment for location:", locationId)
            const result = await assignUserToLocation(userId, locationId)
            if (!result.success) {
              console.error("❌ [DEBUG] Failed to assign location:", locationId, result.error)
              throw new Error(`Failed to assign location ${locationId}: ${result.error}`)
            }
          }
        }

        console.log("✅ [DEBUG] All location assignments completed")
      } catch (locationError) {
        console.error("❌ [DEBUG] Location assignment error:", locationError)
        // Don't throw here, just log the error and continue
        console.warn("⚠️ [DEBUG] Location assignments failed but profile was updated")
      }
    }

    // Get the updated user with location_ids
    const finalUser = await getUserProfileWithLocations(userId)

    return { success: true, user: finalUser || updatedUser }
  } catch (error) {
    console.error("❌ [DEBUG] Error updating user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Delete user (soft delete)
export async function deleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    const { error } = await supabase.from("user_profiles").update({ is_active: false }).eq("id", userId)

    if (error) throw error

    return { success: true }
  } catch (error) {
    console.error("Error deleting user:", error)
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

    const supabase = createClient()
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

    const supabase = createClient()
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

    const supabase = createClient()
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

    const profile = await getUserProfileWithLocations(userId)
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

    const supabase = createClient()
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

    const supabase = createClient()
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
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

    const supabase = createClient()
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

    const supabase = createClient()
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

    const supabase = createClient()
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
