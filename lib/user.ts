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
  current_location_id: string | null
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

export interface UserWithLocationAccess extends UserProfile {
  effective_locations: Array<{
    id: string
    name: string
    city: string
    state: string
  }>
  has_all_location_access: boolean
}

// Get current user with profile
export async function getCurrentUserWithProfile(): Promise<UserWithLocationAccess | null> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      console.error("Auth error:", authError)
      return null
    }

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

    // Get user's accessible locations
    let effectiveLocations = []
    let hasAllLocationAccess = false

    if (profile.role === "admin" || profile.role === "office" || profile.view_all_locations) {
      // Admin and office users can see all locations
      const { data: locations } = await supabase
        .from("locations")
        .select("id, name, city, state")
        .eq("is_active", true)
        .order("name")

      effectiveLocations = locations || []
      hasAllLocationAccess = true
    } else {
      // Get locations from assignments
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

      effectiveLocations = assignments?.map((a) => a.locations).filter(Boolean) || []
    }

    return {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      first_name: profile.first_name,
      last_name: profile.last_name,
      full_name: `${profile.first_name} ${profile.last_name}`,
      is_active: profile.is_active,
      current_location_id: profile.current_location_id,
      view_all_locations: profile.view_all_locations,
      created_at: profile.created_at,
      updated_at: profile.updated_at,
      effective_locations: effectiveLocations,
      has_all_location_access: hasAllLocationAccess,
    }
  } catch (error) {
    console.error("Error getting current user with profile:", error)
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
      full_name: `${data.first_name} ${data.last_name}`,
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
        current_location_id:
          userData.location_ids && userData.location_ids.length > 0 ? userData.location_ids[0] : null,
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

    // Verify user has access to this location
    const userProfile = await getCurrentUserWithProfile()
    if (!userProfile) {
      return { success: false, error: "User profile not found" }
    }

    const hasAccess =
      userProfile.has_all_location_access || userProfile.effective_locations.some((loc) => loc.id === locationId)

    if (!hasAccess) {
      return { success: false, error: "User does not have access to this location" }
    }

    // Update the user's current location
    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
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

// Update user profile
export async function updateUserProfile(
  userId: string,
  updates: Partial<Omit<UserProfile, "id" | "created_at" | "updated_at" | "full_name">>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("Error updating user profile:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateUserProfile:", error)
    return { success: false, error: "Failed to update profile" }
  }
}

// Switch user's current location
export async function switchCurrentLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    // Update current location
    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("Error switching location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in switchCurrentLocation:", error)
    return { success: false, error: "Failed to switch location" }
  }
}

// Get user's accessible locations
export async function getUserAccessibleLocations(userId: string): Promise<
  Array<{
    id: string
    name: string
    city: string
    state: string
  }>
> {
  try {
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
      .eq("user_id", userId)

    return assignments?.map((a) => a.locations).filter(Boolean) || []
  } catch (error) {
    console.error("Error in getUserAccessibleLocations:", error)
    return []
  }
}

// Check if user has access to location
export async function userHasLocationAccess(userId: string, locationId: string): Promise<boolean> {
  try {
    const { data: assignment } = await supabase
      .from("user_location_assignments")
      .select("id")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    return !!assignment
  } catch (error) {
    console.error("Error in userHasLocationAccess:", error)
    return false
  }
}

// Sign out user
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("Error signing out:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in signOut:", error)
    return { success: false, error: "Failed to sign out" }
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

// Create user profile (admin only)
export async function createUserProfile(
  userData: Omit<UserProfile, "id" | "created_at" | "updated_at" | "full_name">,
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .insert({
        ...userData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating user profile:", error)
      return { success: false, error: error.message }
    }

    return {
      success: true,
      user: {
        ...data,
        full_name: `${data.first_name} ${data.last_name}`,
      },
    }
  } catch (error) {
    console.error("Error in createUserProfile:", error)
    return { success: false, error: "Failed to create user profile" }
  }
}
