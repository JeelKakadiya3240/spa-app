import { supabase } from "./supabase"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  full_name: string | null
  role: UserRole
  location_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CreateUserData {
  email: string
  password: string
  full_name: string | null
  role: UserRole
  location_id?: string | null
}

export interface UpdateUserData {
  full_name?: string | null
  role?: UserRole
  is_active?: boolean
  location_id?: string | null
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
    let needsLocationSelection = false

    if (profile.role === "admin") {
      // Admin users can access all locations
      const { data: allLocations, error: locationsError } = await supabase
        .from("locations")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        console.error("❌ [DEBUG] Error fetching all locations:", locationsError)
      } else {
        availableLocations = allLocations || []
        needsLocationSelection = !profile.location_id && availableLocations.length > 1
      }
    } else {
      // Non-admin users: get assigned locations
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
        needsLocationSelection = !profile.location_id && availableLocations.length > 1
      }
    }

    console.log("📍 [DEBUG] Available locations:", availableLocations.length)
    console.log("🔄 [DEBUG] Needs location selection:", needsLocationSelection)

    const result = {
      success: true,
      user: profile,
      profile,
      availableLocations,
      needsLocationSelection,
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
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Not authenticated" }
    }

    console.log("🔄 [DEBUG] Setting current location for user:", user.id)

    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_id: locationId,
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

    const { data, error } = await supabase.from("user_profiles").select("*").order("full_name")

    console.log("📡 [DEBUG] getAllUsers response:", { count: data?.length, error })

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

    if (authError) {
      console.error("❌ [DEBUG] Auth user creation error:", authError)
      return { success: false, error: authError.message }
    }

    if (!authData.user) {
      return { success: false, error: "Failed to create user account" }
    }

    // Create user profile
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      full_name: userData.full_name,
      role: userData.role,
      location_id: userData.location_id || null,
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

    console.log("📡 [DEBUG] Profile creation response:", { profile: profile?.id, error: profileError })

    if (profileError) {
      console.error("❌ [DEBUG] Profile creation error:", profileError)
      // Try to clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    console.log("✅ [DEBUG] User created successfully:", profile.id)

    return {
      success: true,
      user: authData.user,
      profile: profile,
    }
  } catch (err) {
    console.error("❌ [DEBUG] createUser error:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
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

    // Prepare the update data
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.full_name !== undefined) updateData.full_name = updates.full_name
    if (updates.role !== undefined) updateData.role = updates.role
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active
    if (updates.location_id !== undefined) updateData.location_id = updates.location_id

    console.log("📝 [DEBUG] Final update payload:", JSON.stringify(updateData, null, 2))

    // Perform the update
    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    console.log("📡 [DEBUG] Update query response:", { data: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Update error:", error)
      return { success: false, error: error.message }
    }

    if (!data) {
      console.error("❌ [DEBUG] No data returned from update")
      return { success: false, error: "Update succeeded but no data returned" }
    }

    console.log("✅ [DEBUG] User updated successfully:", data.id)

    return {
      success: true,
      profile: data,
    }
  } catch (error) {
    console.error("❌ [DEBUG] updateUser catch block:", error)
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
    if (profile.role === "admin") return true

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

    // Get all user IDs assigned to this location
    const { data: assignments, error: assignmentError } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("location_id", locationId)

    console.log("📡 [DEBUG] Location assignments response:", { count: assignments?.length, error: assignmentError })

    if (assignmentError) {
      console.error("❌ [DEBUG] Error fetching location assignments:", assignmentError)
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
      .order("full_name")

    console.log("📡 [DEBUG] User profiles response:", { count: profiles?.length, error: profileError })

    if (profileError) {
      console.error("❌ [DEBUG] Error fetching user profiles:", profileError)
      return []
    }

    return profiles || []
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
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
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
