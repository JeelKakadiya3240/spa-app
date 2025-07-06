import { supabase } from "./supabase"

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: string
  phone?: string
  is_active: boolean
  view_all_locations: boolean
  current_location_id?: string
  created_at: string
  updated_at: string
  location_ids?: string[]
  location_count?: number
  hasAllLocationAccess?: boolean
  locationAccess?: string
  assignedLocations?: Array<{
    id: string
    name: string
    city: string
    state: string
  }>
}

export interface CreateUserData {
  email: string
  first_name: string
  last_name: string
  role: string
  phone?: string
  is_active: boolean
  view_all_locations: boolean
  current_location_id?: string
  location_ids: string[]
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: string
  phone?: string
  is_active?: boolean
  view_all_locations?: boolean
  current_location_id?: string
  location_ids?: string[]
}

// Helper function to build consistent user profile objects
function buildUserProfile(userData: any, locationAssignments: any[] = []): UserProfile {
  console.log("🔧 buildUserProfile: Building profile for user:", userData?.id)
  console.log("🔧 buildUserProfile: User data:", userData)
  console.log("🔧 buildUserProfile: Location assignments:", locationAssignments)

  const locationIds = locationAssignments.map((assignment) => assignment.location_id)
  const assignedLocations = locationAssignments.map((assignment) => ({
    id: assignment.location_id,
    name: assignment.locations?.name || "Unknown Location",
    city: assignment.locations?.city || "",
    state: assignment.locations?.state || "",
  }))

  const profile: UserProfile = {
    id: userData.id,
    email: userData.email,
    first_name: userData.first_name || "",
    last_name: userData.last_name || "",
    full_name: userData.full_name || `${userData.first_name || ""} ${userData.last_name || ""}`.trim(),
    role: userData.role || "staff",
    phone: userData.phone,
    is_active: userData.is_active !== false,
    view_all_locations: userData.view_all_locations || false,
    current_location_id: userData.current_location_id,
    created_at: userData.created_at,
    updated_at: userData.updated_at,
    location_ids: locationIds,
    location_count: locationIds.length,
    hasAllLocationAccess: userData.view_all_locations || false,
    locationAccess: userData.view_all_locations ? "all" : "limited",
    assignedLocations: assignedLocations,
  }

  console.log("✅ buildUserProfile: Built profile:", profile)
  return profile
}

// Get current user with profile
export async function getCurrentUserWithProfile(): Promise<UserProfile | null> {
  try {
    console.log("🔍 getCurrentUserWithProfile: Getting current user...")

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError) {
      console.error("❌ getCurrentUserWithProfile: Auth error:", authError)
      return null
    }

    if (!user) {
      console.log("ℹ️ getCurrentUserWithProfile: No authenticated user")
      return null
    }

    console.log("👤 getCurrentUserWithProfile: Found authenticated user:", user.id)

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("❌ getCurrentUserWithProfile: Profile error:", profileError)
      return null
    }

    // Get location assignments
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select(`
        location_id,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .eq("user_id", user.id)

    if (assignmentsError) {
      console.error("❌ getCurrentUserWithProfile: Assignments error:", assignmentsError)
    }

    const userProfile = buildUserProfile(profile, assignments || [])
    console.log("✅ getCurrentUserWithProfile: Successfully built user profile")
    return userProfile
  } catch (error) {
    console.error("❌ getCurrentUserWithProfile: Exception:", error)
    return null
  }
}

// Set current location for user
export async function setCurrentLocation(locationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 setCurrentLocation: Setting current location to:", locationId)

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      console.error("❌ setCurrentLocation: Authentication error:", authError)
      return { success: false, error: "Not authenticated" }
    }

    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)

    if (error) {
      console.error("❌ setCurrentLocation: Update error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ setCurrentLocation: Successfully set current location")
    return { success: true }
  } catch (error) {
    console.error("❌ setCurrentLocation: Exception:", error)
    return { success: false, error: "Failed to set current location" }
  }
}

// Get all users
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 getAllUsers: Fetching all users...")

    const { data: users, error: usersError } = await supabase.from("user_profiles").select("*").order("first_name")

    if (usersError) {
      console.error("❌ getAllUsers: Error fetching users:", usersError)
      return []
    }

    console.log("📊 getAllUsers: Found", users?.length || 0, "users")

    // Get location assignments for all users
    const { data: assignments, error: assignmentsError } = await supabase.from("user_location_assignments").select(`
        user_id,
        location_id,
        locations (
          id,
          name,
          city,
          state
        )
      `)

    if (assignmentsError) {
      console.error("❌ getAllUsers: Error fetching assignments:", assignmentsError)
    }

    // Group assignments by user_id
    const assignmentsByUser = (assignments || []).reduce(
      (acc, assignment) => {
        if (!acc[assignment.user_id]) {
          acc[assignment.user_id] = []
        }
        acc[assignment.user_id].push(assignment)
        return acc
      },
      {} as Record<string, any[]>,
    )

    // Build user profiles
    const userProfiles = (users || []).map((user) => buildUserProfile(user, assignmentsByUser[user.id] || []))

    console.log("✅ getAllUsers: Successfully built", userProfiles.length, "user profiles")
    return userProfiles
  } catch (error) {
    console.error("❌ getAllUsers: Exception:", error)
    return []
  }
}

// Get users by location
export async function getUsersByLocation(locationId: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 getUsersByLocation: Fetching users for location:", locationId)

    const { data: assignments, error } = await supabase
      .from("user_location_assignments")
      .select(`
        user_id,
        location_id,
        user_profiles (
          *
        ),
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ getUsersByLocation: Error:", error)
      return []
    }

    const userProfiles = (assignments || []).map((assignment) =>
      buildUserProfile(assignment.user_profiles, [assignment]),
    )

    console.log("✅ getUsersByLocation: Found", userProfiles.length, "users for location")
    return userProfiles
  } catch (error) {
    console.error("❌ getUsersByLocation: Exception:", error)
    return []
  }
}

// Get users by role
export async function getUsersByRole(role: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 getUsersByRole: Fetching users with role:", role)

    const { data: users, error } = await supabase.from("user_profiles").select("*").eq("role", role).order("first_name")

    if (error) {
      console.error("❌ getUsersByRole: Error:", error)
      return []
    }

    // Get location assignments for these users
    const userIds = (users || []).map((user) => user.id)
    const { data: assignments } = await supabase
      .from("user_location_assignments")
      .select(`
        user_id,
        location_id,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .in("user_id", userIds)

    // Group assignments by user_id
    const assignmentsByUser = (assignments || []).reduce(
      (acc, assignment) => {
        if (!acc[assignment.user_id]) {
          acc[assignment.user_id] = []
        }
        acc[assignment.user_id].push(assignment)
        return acc
      },
      {} as Record<string, any[]>,
    )

    const userProfiles = (users || []).map((user) => buildUserProfile(user, assignmentsByUser[user.id] || []))

    console.log("✅ getUsersByRole: Found", userProfiles.length, "users with role", role)
    return userProfiles
  } catch (error) {
    console.error("❌ getUsersByRole: Exception:", error)
    return []
  }
}

// Search users
export async function searchUsers(query: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 searchUsers: Searching for:", query)

    const { data: users, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%,full_name.ilike.%${query}%`)
      .order("first_name")

    if (error) {
      console.error("❌ searchUsers: Error:", error)
      return []
    }

    // Get location assignments for these users
    const userIds = (users || []).map((user) => user.id)
    const { data: assignments } = await supabase
      .from("user_location_assignments")
      .select(`
        user_id,
        location_id,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .in("user_id", userIds)

    // Group assignments by user_id
    const assignmentsByUser = (assignments || []).reduce(
      (acc, assignment) => {
        if (!acc[assignment.user_id]) {
          acc[assignment.user_id] = []
        }
        acc[assignment.user_id].push(assignment)
        return acc
      },
      {} as Record<string, any[]>,
    )

    const userProfiles = (users || []).map((user) => buildUserProfile(user, assignmentsByUser[user.id] || []))

    console.log("✅ searchUsers: Found", userProfiles.length, "users matching query")
    return userProfiles
  } catch (error) {
    console.error("❌ searchUsers: Exception:", error)
    return []
  }
}

// Create user
export async function createUser(
  userData: CreateUserData,
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    console.log("🔍 createUser: Creating user with data:", userData)

    // Create user profile
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .insert({
        email: userData.email,
        first_name: userData.first_name,
        last_name: userData.last_name,
        full_name: `${userData.first_name} ${userData.last_name}`.trim(),
        role: userData.role,
        phone: userData.phone,
        is_active: userData.is_active,
        view_all_locations: userData.view_all_locations,
        current_location_id: userData.current_location_id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (userError) {
      console.error("❌ createUser: Error creating user:", userError)
      return { success: false, error: userError.message }
    }

    console.log("✅ createUser: User created successfully:", user.id)

    // Create location assignments if not view_all_locations
    if (!userData.view_all_locations && userData.location_ids.length > 0) {
      console.log("🔍 createUser: Creating location assignments for:", userData.location_ids)

      const assignments = userData.location_ids.map((locationId) => ({
        user_id: user.id,
        location_id: locationId,
        assigned_at: new Date().toISOString(),
      }))

      const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

      if (assignmentError) {
        console.error("❌ createUser: Error creating location assignments:", assignmentError)
        // Don't fail the entire operation, but log the error
      } else {
        console.log("✅ createUser: Location assignments created successfully")
      }
    }

    // Get the complete user profile with assignments
    const { data: assignments } = await supabase
      .from("user_location_assignments")
      .select(`
        location_id,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .eq("user_id", user.id)

    const userProfile = buildUserProfile(user, assignments || [])
    console.log("✅ createUser: Successfully created user profile")
    return { success: true, user: userProfile }
  } catch (error) {
    console.error("❌ createUser: Exception:", error)
    return { success: false, error: "Failed to create user" }
  }
}

// Update user
export async function updateUser(
  userId: string,
  updates: UpdateUserData,
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    console.log("🔍 updateUser: Updating user", userId, "with data:", updates)

    // Prepare user profile updates
    const profileUpdates: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.first_name !== undefined) profileUpdates.first_name = updates.first_name
    if (updates.last_name !== undefined) profileUpdates.last_name = updates.last_name
    if (updates.role !== undefined) profileUpdates.role = updates.role
    if (updates.phone !== undefined) profileUpdates.phone = updates.phone
    if (updates.is_active !== undefined) profileUpdates.is_active = updates.is_active
    if (updates.view_all_locations !== undefined) profileUpdates.view_all_locations = updates.view_all_locations
    if (updates.current_location_id !== undefined) profileUpdates.current_location_id = updates.current_location_id

    // Update full_name if first_name or last_name changed
    if (updates.first_name !== undefined || updates.last_name !== undefined) {
      const firstName = updates.first_name !== undefined ? updates.first_name : ""
      const lastName = updates.last_name !== undefined ? updates.last_name : ""
      profileUpdates.full_name = `${firstName} ${lastName}`.trim()
    }

    console.log("🔧 updateUser: Profile updates to apply:", profileUpdates)

    // Update user profile
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .update(profileUpdates)
      .eq("id", userId)
      .select()
      .single()

    if (userError) {
      console.error("❌ updateUser: Error updating user profile:", userError)
      return { success: false, error: userError.message }
    }

    console.log("✅ updateUser: User profile updated successfully")

    // Handle location assignments if provided
    if (updates.location_ids !== undefined) {
      console.log("🔍 updateUser: Updating location assignments to:", updates.location_ids)

      // Delete existing assignments
      const { error: deleteError } = await supabase.from("user_location_assignments").delete().eq("user_id", userId)

      if (deleteError) {
        console.error("❌ updateUser: Error deleting existing assignments:", deleteError)
      } else {
        console.log("✅ updateUser: Existing assignments deleted")
      }

      // Create new assignments if not view_all_locations
      if (!user.view_all_locations && updates.location_ids.length > 0) {
        const assignments = updates.location_ids.map((locationId) => ({
          user_id: userId,
          location_id: locationId,
          assigned_at: new Date().toISOString(),
        }))

        const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

        if (assignmentError) {
          console.error("❌ updateUser: Error creating new assignments:", assignmentError)
        } else {
          console.log("✅ updateUser: New assignments created successfully")
        }
      }
    }

    // Get the complete updated user profile with assignments
    const { data: assignments } = await supabase
      .from("user_location_assignments")
      .select(`
        location_id,
        locations (
          id,
          name,
          city,
          state
        )
      `)
      .eq("user_id", userId)

    const userProfile = buildUserProfile(user, assignments || [])
    console.log("✅ updateUser: Successfully updated user profile")
    return { success: true, user: userProfile }
  } catch (error) {
    console.error("❌ updateUser: Exception:", error)
    return { success: false, error: "Failed to update user" }
  }
}

// Delete user
export async function deleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 deleteUser: Deleting user:", userId)

    // Delete location assignments first
    const { error: assignmentError } = await supabase.from("user_location_assignments").delete().eq("user_id", userId)

    if (assignmentError) {
      console.error("❌ deleteUser: Error deleting assignments:", assignmentError)
    } else {
      console.log("✅ deleteUser: User assignments deleted")
    }

    // Delete user profile
    const { error: userError } = await supabase.from("user_profiles").delete().eq("id", userId)

    if (userError) {
      console.error("❌ deleteUser: Error deleting user:", userError)
      return { success: false, error: userError.message }
    }

    console.log("✅ deleteUser: User deleted successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ deleteUser: Exception:", error)
    return { success: false, error: "Failed to delete user" }
  }
}

// Get user location assignments
export async function getUserLocationAssignments(userId: string): Promise<string[]> {
  try {
    console.log("🔍 getUserLocationAssignments: Getting assignments for user:", userId)

    const { data: assignments, error } = await supabase
      .from("user_location_assignments")
      .select("location_id")
      .eq("user_id", userId)

    if (error) {
      console.error("❌ getUserLocationAssignments: Error:", error)
      return []
    }

    const locationIds = (assignments || []).map((assignment) => assignment.location_id)
    console.log("✅ getUserLocationAssignments: Found", locationIds.length, "location assignments")
    return locationIds
  } catch (error) {
    console.error("❌ getUserLocationAssignments: Exception:", error)
    return []
  }
}

// Update user location assignments
export async function updateUserLocationAssignments(
  userId: string,
  locationIds: string[],
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(
      "🔍 updateUserLocationAssignments: Updating assignments for user:",
      userId,
      "to locations:",
      locationIds,
    )

    // Delete existing assignments
    const { error: deleteError } = await supabase.from("user_location_assignments").delete().eq("user_id", userId)

    if (deleteError) {
      console.error("❌ updateUserLocationAssignments: Error deleting existing assignments:", deleteError)
      return { success: false, error: deleteError.message }
    }

    // Create new assignments
    if (locationIds.length > 0) {
      const assignments = locationIds.map((locationId) => ({
        user_id: userId,
        location_id: locationId,
        assigned_at: new Date().toISOString(),
      }))

      const { error: insertError } = await supabase.from("user_location_assignments").insert(assignments)

      if (insertError) {
        console.error("❌ updateUserLocationAssignments: Error creating new assignments:", insertError)
        return { success: false, error: insertError.message }
      }
    }

    console.log("✅ updateUserLocationAssignments: Successfully updated location assignments")
    return { success: true }
  } catch (error) {
    console.error("❌ updateUserLocationAssignments: Exception:", error)
    return { success: false, error: "Failed to update location assignments" }
  }
}
