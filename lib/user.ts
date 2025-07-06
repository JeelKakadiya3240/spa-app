import { supabase } from "./supabase"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  role: UserRole
  first_name: string
  last_name: string
  full_name: string
  is_active: boolean
  location_id: string | null
  view_all_locations: boolean
  created_at: string
  updated_at: string
}

export interface CreateUserData {
  email: string
  first_name: string
  last_name: string
  role: UserRole
  password: string
  location_ids?: string[]
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: UserRole
  is_active?: boolean
  location_ids?: string[]
  current_location_id?: string
}

export interface UserWithLocationContext {
  user: any
  profile: UserProfile
  currentLocation: {
    id: string
    name: string
    city?: string
    state?: string
    isAllLocations?: boolean
  } | null
  availableLocations: Array<{
    id: string
    name: string
    city: string
    state: string
  }>
  needsLocationSelection: boolean
}

// Get current user with profile and location context
export async function getCurrentUserWithProfile(): Promise<UserWithLocationContext | null> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      console.log("No authenticated user found:", authError?.message)
      return null
    }

    console.log("Getting profile for user:", user.id, user.email)

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("Profile error:", profileError)
      return null
    }

    if (!profile) {
      console.error("No profile found for user:", user.id)
      return null
    }

    console.log("Profile found:", profile.role, profile.email)

    // Get available locations based on role
    let availableLocations = []
    let currentLocation = null
    let needsLocationSelection = false

    if (profile.role === "admin" || profile.role === "office" || profile.view_all_locations) {
      // Admin and office users can see all locations
      const { data: locations } = await supabase
        .from("locations")
        .select("id, name, city, state")
        .eq("is_active", true)
        .order("name")

      availableLocations = locations || []

      // Add "All Locations" option for admin/office
      availableLocations.unshift({
        id: "all",
        name: "All Locations",
        city: "System-wide",
        state: "",
      })

      // Default to "All Locations" for admin/office users
      currentLocation = {
        id: "all",
        name: "All Locations",
        isAllLocations: true,
      }
    } else if (profile.role === "aesthetician" || profile.role === "consultant") {
      // Location staff - get their assigned locations
      if (profile.location_id) {
        // Single location assignment (legacy)
        const { data: location } = await supabase
          .from("locations")
          .select("id, name, city, state")
          .eq("id", profile.location_id)
          .eq("is_active", true)
          .single()

        if (location) {
          availableLocations = [location]
          currentLocation = {
            id: location.id,
            name: location.name,
            city: location.city,
            state: location.state,
          }
        }
      } else {
        // Check for multi-location assignments
        const { data: assignments } = await supabase
          .from("user_location_assignments")
          .select(`
            locations (
              id,
              name,
              city,
              state
            )
          `)
          .eq("user_id", user.id)

        const locations = assignments?.map((a) => a.locations).filter(Boolean) || []

        if (locations.length > 0) {
          availableLocations = locations
          currentLocation = {
            id: locations[0].id,
            name: locations[0].name,
            city: locations[0].city,
            state: locations[0].state,
          }
        } else {
          needsLocationSelection = true
        }
      }
    }

    return {
      user,
      profile: {
        ...profile,
        full_name: `${profile.first_name || ""} ${profile.last_name || ""}`.trim(),
      },
      currentLocation,
      availableLocations,
      needsLocationSelection,
    }
  } catch (error) {
    console.error("Error getting user with profile:", error)
    return null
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
      ...data,
      full_name: `${data.first_name || ""} ${data.last_name || ""}`.trim(),
    }
  } catch (error) {
    console.error("Error in getUserProfile:", error)
    return null
  }
}

// Create new user
export async function createUser(
  userData: CreateUserData,
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    console.log("🔄 Creating user:", userData.email)

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (authError) {
      console.error("❌ Auth creation error:", authError)
      return { success: false, error: authError.message }
    }

    if (!authData.user) {
      return { success: false, error: "Failed to create auth user" }
    }

    // Create user profile
    const { data: profileData, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        id: authData.user.id,
        email: userData.email,
        first_name: userData.first_name,
        last_name: userData.last_name,
        role: userData.role,
        is_active: true,
        location_id: userData.location_ids && userData.location_ids.length > 0 ? userData.location_ids[0] : null,
        view_all_locations: userData.role === "admin" || userData.role === "office",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (profileError) {
      console.error("❌ Profile creation error:", profileError)
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    // Create location assignments if provided
    if (userData.location_ids && userData.location_ids.length > 0) {
      const assignments = userData.location_ids.map((locationId) => ({
        user_id: authData.user.id,
        location_id: locationId,
        assigned_at: new Date().toISOString(),
      }))

      const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

      if (assignmentError) {
        console.error("❌ Assignment creation error:", assignmentError)
        // Continue anyway, assignments can be added later
      }
    }

    const userProfile: UserProfile = {
      ...profileData,
      full_name: `${profileData.first_name} ${profileData.last_name}`,
    }

    console.log("✅ User created successfully:", userProfile)
    return { success: true, user: userProfile }
  } catch (error) {
    console.error("❌ Unexpected error creating user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
    }
  }
}

// Update user
export async function updateUser(
  userId: string,
  updates: UpdateUserData,
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    console.log("🔄 Updating user:", userId, updates)

    const updateData: any = {
      ...updates,
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    if (error) {
      console.error("❌ User update error:", error)
      return { success: false, error: error.message }
    }

    // Update location assignments if provided
    if (updates.location_ids !== undefined) {
      // Remove existing assignments
      await supabase.from("user_location_assignments").delete().eq("user_id", userId)

      // Add new assignments
      if (updates.location_ids.length > 0) {
        const assignments = updates.location_ids.map((locationId) => ({
          user_id: userId,
          location_id: locationId,
          assigned_at: new Date().toISOString(),
        }))

        const { error: assignmentError } = await supabase.from("user_location_assignments").insert(assignments)

        if (assignmentError) {
          console.error("❌ Assignment update error:", assignmentError)
          // Continue anyway
        }
      }
    }

    const userProfile: UserProfile = {
      ...data,
      full_name: `${data.first_name} ${data.last_name}`,
    }

    console.log("✅ User updated successfully:", userProfile)
    return { success: true, user: userProfile }
  } catch (error) {
    console.error("❌ Unexpected error updating user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
    }
  }
}

// Set current location for user
export async function setCurrentLocation(locationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Not authenticated" }
    }

    // Update the user's current location
    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)

    if (error) {
      console.error("Error setting current location:", error)
      return { success: false, error: error.message }
    }

    console.log("Current location set successfully")
    return { success: true }
  } catch (error) {
    console.error("Exception in setCurrentLocation:", error)
    return { success: false, error: "Failed to set current location" }
  }
}

// Get all users (admin only)
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").order("first_name")

    if (error) {
      console.error("Error fetching all users:", error)
      return []
    }

    return (
      data?.map((user) => ({
        ...user,
        full_name: `${user.first_name} ${user.last_name}`,
      })) || []
    )
  } catch (error) {
    console.error("Error in getAllUsers:", error)
    return []
  }
}

// Delete user (soft delete)
export async function deleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("user_profiles").update({ is_active: false }).eq("id", userId)

    if (error) {
      console.error("Error deleting user:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in deleteUser:", error)
    return { success: false, error: "Failed to delete user" }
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
      data?.map((user) => ({
        ...user,
        full_name: `${user.first_name} ${user.last_name}`,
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
      data?.map((user) => ({
        ...user,
        full_name: `${user.first_name} ${user.last_name}`,
      })) || []
    )
  } catch (error) {
    console.error("Error in getUsersByRole:", error)
    return []
  }
}

// Get users by location
export async function getUsersByLocation(locationId: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        user_profiles (*)
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error fetching users by location:", error)
      return []
    }

    return (
      data
        ?.map((assignment) => ({
          ...assignment.user_profiles,
          full_name: `${assignment.user_profiles.first_name} ${assignment.user_profiles.last_name}`,
        }))
        .filter(Boolean) || []
    )
  } catch (error) {
    console.error("Error in getUsersByLocation:", error)
    return []
  }
}
