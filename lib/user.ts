import { supabase } from "@/lib/supabase"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
  full_name?: string | null
  role: UserRole
  location_ids?: string[] | null
  primary_location_id?: string | null
  current_location_id?: string | null
  view_all_locations?: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CreateUserData {
  email: string
  password: string
  first_name: string
  last_name: string
  full_name?: string
  role: UserRole
  location_ids?: string[]
  primary_location_id?: string
  view_all_locations?: boolean
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  full_name?: string
  role?: UserRole
  is_active?: boolean
  location_ids?: string[]
  primary_location_id?: string
  view_all_locations?: boolean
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

    // Get the user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    console.log("📡 [DEBUG] Profile response:", { profile: profile?.id, error: profileError })

    if (profileError) {
      console.error("❌ [DEBUG] Profile error:", profileError)
      return { success: false, error: "Profile not found" }
    }

    if (!profile) {
      console.log("❌ [DEBUG] No profile found")
      return { success: false, error: "Profile not found" }
    }

    // Get available locations based on user role
    let availableLocations: any[] = []

    if (profile.role === "admin" || profile.view_all_locations) {
      // Admin and users with all-location access can see all locations
      const { data: allLocations, error: locationsError } = await supabase
        .from("locations")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        console.error("❌ [DEBUG] Error fetching all locations:", locationsError)
      } else {
        availableLocations = allLocations || []
      }
    } else {
      // Regular users: get assigned locations
      const { data: assignments, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select(`
          location_id,
          locations (
            id,
            name,
            slug,
            address,
            phone,
            email,
            is_active
          )
        `)
        .eq("user_id", user.id)

      if (assignmentsError) {
        console.error("❌ [DEBUG] Error fetching user locations:", assignmentsError)
      } else {
        availableLocations = (assignments || [])
          .map((assignment) => assignment.locations)
          .filter((location) => location && location.is_active)
      }
    }

    console.log("📍 [DEBUG] Available locations:", availableLocations.length)

    // No longer need location selection - users will use the header switcher
    const result = {
      success: true,
      user: profile,
      profile,
      availableLocations,
      needsLocationSelection: false, // Always false now
    }

    console.log("✅ [DEBUG] getCurrentUserWithProfile completed successfully")
    return result
  } catch (error) {
    console.error("❌ [DEBUG] getCurrentUserWithProfile error:", error)
    return { success: false, error: "Unknown error" }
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

    const { data, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    console.log("📡 [DEBUG] getUserProfile response:", { data: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching user profile:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserProfile:", error)
    return null
  }
}

// Get all user profiles
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getAllUsers called")

    const { data, error } = await supabase.from("user_profiles").select("*").order("created_at", { ascending: false })

    console.log("📡 [DEBUG] getAllUsers response:", { count: data?.length, error })
    if (data && data.length > 0) {
      console.log("📡 [DEBUG] Sample user data:", data[0])
    }

    if (error) {
      console.error("❌ [DEBUG] Error fetching user profiles:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllUsers:", error)
    return []
  }
}

// Create user
export async function createUser(
  userData: CreateUserData,
): Promise<{ success: boolean; error?: string; user?: UserProfile }> {
  try {
    console.log("🔍 [DEBUG] createUser called with:", JSON.stringify(userData, null, 2))

    // Create auth user using admin API
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
      user_metadata: {
        first_name: userData.first_name,
        last_name: userData.last_name,
        full_name: userData.full_name || `${userData.first_name} ${userData.last_name}`,
      },
    })

    console.log("📡 [DEBUG] Auth user creation response:", { user: authData.user?.id, error: authError })

    if (authError) {
      console.error("❌ [DEBUG] Auth user creation error:", authError)
      return { success: false, error: authError.message }
    }

    if (!authData.user) {
      console.error("❌ [DEBUG] No user returned from auth creation")
      return { success: false, error: "Failed to create user account" }
    }

    console.log("✅ [DEBUG] Auth user created:", authData.user.email)

    // Create user profile
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      full_name: userData.full_name || `${userData.first_name} ${userData.last_name}`,
      role: userData.role,
      is_active: true,
      location_ids: userData.location_ids || [],
      primary_location_id: userData.primary_location_id,
      view_all_locations: userData.view_all_locations || userData.role === "admin",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    console.log("📡 [DEBUG] Profile creation response:", { profile: profile?.id, error: profileError })

    if (profileError) {
      console.error("❌ [DEBUG] Profile creation error:", profileError)
      // Try to clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    console.log("✅ [DEBUG] Profile created successfully:", profile)
    return { success: true, user: profile }
  } catch (error) {
    console.error("❌ [DEBUG] createUser error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

// Update user
export async function updateUser(
  userId: string,
  userData: UpdateUserData,
): Promise<{ success: boolean; error?: string; user?: UserProfile }> {
  try {
    console.log("🔍 [DEBUG] updateUser called")
    console.log("🆔 [DEBUG] User ID:", userId)
    console.log("📝 [DEBUG] Update data:", JSON.stringify(userData, null, 2))

    // Prepare the update data
    const updateData = {
      ...userData,
      updated_at: new Date().toISOString(),
    }

    // Update full_name if first_name or last_name changed
    if (userData.first_name || userData.last_name) {
      const firstName = userData.first_name || ""
      const lastName = userData.last_name || ""
      updateData.full_name = `${firstName} ${lastName}`.trim()
    }

    const { data: user, error } = await supabase
      .from("user_profiles")
      .update(updateData)
      .eq("id", userId)
      .select()
      .single()

    console.log("📡 [DEBUG] Update query response:", { data: user?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Update error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User updated successfully:", user)
    return { success: true, user }
  } catch (error) {
    console.error("❌ [DEBUG] updateUser catch block:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

// Delete user (soft delete)
export async function deleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] deleteUser called with:", userId)

    // Soft delete - just set is_active to false
    const { error } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    console.log("📡 [DEBUG] deleteUser response:", { error })

    if (error) {
      console.error("❌ [DEBUG] Soft delete error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User soft deleted successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] deleteUser error:", error)
    return { success: false, error: "An unexpected error occurred" }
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

    return !!data
  } catch (error) {
    console.error("❌ [DEBUG] Error in userHasLocationAccess:", error)
    return false
  }
}

// Get users by location
export async function getUsersByLocation(locationId: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUsersByLocation called with:", locationId)

    // Get all users who have access to this location
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`location_ids.cs.{${locationId}},primary_location_id.eq.${locationId},view_all_locations.eq.true`)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    console.log("📡 [DEBUG] getUsersByLocation response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching users by location:", error)
      return []
    }

    return data || []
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

    return data || []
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

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUsersByRole:", error)
    return []
  }
}

// Get current user
export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    console.log("🔄 getCurrentUser: Starting...")

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError) {
      console.error("❌ getCurrentUser: Auth error:", authError)
      return null
    }

    if (!user) {
      console.log("ℹ️ getCurrentUser: No authenticated user")
      return null
    }

    console.log("👤 getCurrentUser: Auth user found:", user.email)

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("❌ getCurrentUser: Profile error:", profileError)
      return null
    }

    console.log("✅ getCurrentUser: Profile found:", profile)
    return profile
  } catch (error) {
    console.error("❌ getCurrentUser: Unexpected error:", error)
    return null
  }
}

// Get user by ID
export async function getUserById(userId: string): Promise<UserProfile | null> {
  try {
    console.log("🔄 getUserById: Starting for user:", userId)

    const { data: user, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    if (error) {
      console.error("❌ getUserById: Database error:", error)
      return null
    }

    console.log("✅ getUserById: User found:", user)
    return user
  } catch (error) {
    console.error("❌ getUserById: Unexpected error:", error)
    return null
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 assignUserToLocation: Assigning user", userId, "to location", locationId)

    // Get current user
    const { data: user, error: getUserError } = await supabase
      .from("user_profiles")
      .select("location_ids")
      .eq("id", userId)
      .single()

    if (getUserError) {
      console.error("❌ assignUserToLocation: Get user error:", getUserError)
      return { success: false, error: getUserError.message }
    }

    // Add location to user's location_ids if not already present
    const currentLocationIds = user.location_ids || []
    if (!currentLocationIds.includes(locationId)) {
      const updatedLocationIds = [...currentLocationIds, locationId]

      const { error: updateError } = await supabase
        .from("user_profiles")
        .update({
          location_ids: updatedLocationIds,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)

      if (updateError) {
        console.error("❌ assignUserToLocation: Update error:", updateError)
        return { success: false, error: updateError.message }
      }
    }

    console.log("✅ assignUserToLocation: User assigned successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ assignUserToLocation: Unexpected error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 removeUserFromLocation: Removing user", userId, "from location", locationId)

    // Get current user
    const { data: user, error: getUserError } = await supabase
      .from("user_profiles")
      .select("location_ids, primary_location_id")
      .eq("id", userId)
      .single()

    if (getUserError) {
      console.error("❌ removeUserFromLocation: Get user error:", getUserError)
      return { success: false, error: getUserError.message }
    }

    // Remove location from user's location_ids
    const currentLocationIds = user.location_ids || []
    const updatedLocationIds = currentLocationIds.filter((id) => id !== locationId)

    const updateData: any = {
      location_ids: updatedLocationIds,
      updated_at: new Date().toISOString(),
    }

    // If removing primary location, clear it
    if (user.primary_location_id === locationId) {
      updateData.primary_location_id = null
    }

    const { error: updateError } = await supabase.from("user_profiles").update(updateData).eq("id", userId)

    if (updateError) {
      console.error("❌ removeUserFromLocation: Update error:", updateError)
      return { success: false, error: updateError.message }
    }

    console.log("✅ removeUserFromLocation: User removed successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ removeUserFromLocation: Unexpected error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

// Check user permissions
export async function checkUserPermissions(userId: string): Promise<{
  canViewAllLocations: boolean
  assignedLocationIds: string[]
  primaryLocationId?: string
  role: string
}> {
  try {
    console.log("🔄 checkUserPermissions: Checking permissions for user:", userId)

    const { data: user, error } = await supabase
      .from("user_profiles")
      .select("role, view_all_locations, location_ids, primary_location_id")
      .eq("id", userId)
      .single()

    if (error) {
      console.error("❌ checkUserPermissions: Database error:", error)
      throw error
    }

    const permissions = {
      canViewAllLocations: user.view_all_locations || user.role === "admin",
      assignedLocationIds: user.location_ids || [],
      primaryLocationId: user.primary_location_id,
      role: user.role,
    }

    console.log("✅ checkUserPermissions: Permissions:", permissions)
    return permissions
  } catch (error) {
    console.error("❌ checkUserPermissions: Unexpected error:", error)
    throw error
  }
}
