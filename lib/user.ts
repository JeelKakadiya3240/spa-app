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
  }[]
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

      // If table doesn't exist or profile doesn't exist, return specific error
      if (
        profileError.code === "PGRST116" ||
        profileError.message.includes('relation "user_profiles" does not exist')
      ) {
        return { success: false, error: "User profiles table not set up. Please run database setup scripts." }
      }

      return { success: false, error: "Profile not found" }
    }

    if (!profile) {
      console.log("❌ [DEBUG] No profile found")
      return { success: false, error: "Profile not found" }
    }

    // Get available locations based on user role
    let availableLocations: any[] = []

    try {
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
        // Regular users: get assigned locations from location_ids
        if (profile.location_ids && Array.isArray(profile.location_ids) && profile.location_ids.length > 0) {
          const { data: assignedLocations, error: locationsError } = await supabase
            .from("locations")
            .select("*")
            .in("id", profile.location_ids)
            .eq("is_active", true)
            .order("name")

          if (locationsError) {
            console.error("❌ [DEBUG] Error fetching assigned locations:", locationsError)
          } else {
            availableLocations = assignedLocations || []
          }
        }
      }
    } catch (locationError) {
      console.error("❌ [DEBUG] Error fetching locations:", locationError)
      // Continue without locations if there's an error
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

// Get all user profiles - FIXED VERSION
export async function getAllUsers(): Promise<{
  success: boolean
  users?: UserProfile[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllUsers called")

    const { data, error } = await supabase.from("user_profiles").select("*").order("created_at", { ascending: false })

    console.log("📡 [DEBUG] getAllUsers response:", { count: data?.length, error })
    if (data && data.length > 0) {
      console.log("📡 [DEBUG] Sample user data:", data[0])
    }

    if (error) {
      console.error("❌ [DEBUG] Error fetching user profiles:", error)

      // If table doesn't exist, return empty array with warning
      if (error.code === "PGRST116" || error.message.includes('relation "user_profiles" does not exist')) {
        console.warn("⚠️ [DEBUG] user_profiles table does not exist")
        return { success: false, error: "User profiles table does not exist" }
      }

      return { success: false, error: error.message }
    }

    return { success: true, users: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllUsers:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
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
      first_name: userData.first_name,
      last_name: userData.last_name,
      full_name: `${userData.first_name} ${userData.last_name}`,
      role: userData.role,
      current_location_id: userData.current_location_id || null,
      location_ids: userData.location_ids || [],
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

// Update user - SIMPLIFIED VERSION since JSONB is now working correctly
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

    if (fetchError) {
      console.error("❌ [DEBUG] Error fetching user before update:", fetchError)
      return { success: false, error: `User not found: ${fetchError.message}` }
    }

    if (!existingUser) {
      console.error("❌ [DEBUG] User not found")
      return { success: false, error: "User not found" }
    }

    console.log("✅ [DEBUG] User exists, proceeding with update")
    console.log("📄 [DEBUG] Existing user data:", JSON.stringify(existingUser, null, 2))

    // Build the update object
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Add fields that are being updated
    if (updates.first_name !== undefined) {
      updateData.first_name = updates.first_name
    }
    if (updates.last_name !== undefined) {
      updateData.last_name = updates.last_name
    }
    if (updates.role !== undefined) {
      updateData.role = updates.role
    }
    if (updates.is_active !== undefined) {
      updateData.is_active = updates.is_active
    }
    if (updates.current_location_id !== undefined) {
      updateData.current_location_id = updates.current_location_id
    }
    if (updates.view_all_locations !== undefined) {
      updateData.view_all_locations = updates.view_all_locations
    }

    // Handle location_ids - now that JSONB is working, pass array directly
    if (updates.location_ids !== undefined) {
      updateData.location_ids = updates.location_ids
      console.log("📍 [DEBUG] Setting location_ids as array:", updates.location_ids)
    }

    // Update full_name if first_name or last_name changed
    if (updates.first_name !== undefined || updates.last_name !== undefined) {
      const firstName = updates.first_name ?? existingUser.first_name ?? ""
      const lastName = updates.last_name ?? existingUser.last_name ?? ""
      updateData.full_name = `${firstName} ${lastName}`.trim()
      console.log("📝 [DEBUG] Updated full_name:", updateData.full_name)
    }

    console.log("📤 [DEBUG] Final update payload:", JSON.stringify(updateData, null, 2))

    // Perform the update and return the updated record
    const { data: updatedData, error: updateError } = await supabase
      .from("user_profiles")
      .update(updateData)
      .eq("id", userId)
      .select("*")
      .single()

    console.log("📡 [DEBUG] Update response:", {
      hasData: !!updatedData,
      error: updateError,
      updatedId: updatedData?.id,
    })

    if (updateError) {
      console.error("❌ [DEBUG] Update error:", updateError)
      return { success: false, error: `Update failed: ${updateError.message}` }
    }

    if (!updatedData) {
      console.error("❌ [DEBUG] No data returned from update")

      // Try to fetch the user again to verify the update worked
      const { data: refetchedUser, error: refetchError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", userId)
        .single()

      if (refetchError) {
        console.error("❌ [DEBUG] Refetch error:", refetchError)
        return { success: false, error: "Update may have succeeded but cannot verify" }
      }

      if (refetchedUser) {
        console.log("✅ [DEBUG] Update succeeded, returning refetched data")
        console.log("📄 [DEBUG] Refetched profile:", JSON.stringify(refetchedUser, null, 2))
        return { success: true, profile: refetchedUser }
      }

      return { success: false, error: "Update succeeded but no data was returned" }
    }

    console.log("✅ [DEBUG] User updated successfully:", updatedData.id)
    console.log("📄 [DEBUG] Updated profile:", JSON.stringify(updatedData, null, 2))

    return {
      success: true,
      profile: updatedData,
    }
  } catch (error) {
    console.error("❌ [DEBUG] updateUser catch block:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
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

    return { success: true, users: data || [] }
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

    const { data, error } = await supabase.from("user_profiles").select("*").eq("id", id).single()

    console.log("📡 [DEBUG] getUserById response:", { user: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching user:", error)
      return { success: false, error: error.message }
    }

    return { success: true, user: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUserById:", error)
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
    console.log("🔍 [DEBUG] getUsersWithLocations called")

    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (
          location_id,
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

    const usersWithLocations: UserWithLocations[] = (data || []).map((user) => ({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      full_name: user.full_name,
      role: user.role,
      location_ids: user.location_ids,
      primary_location_id: user.primary_location_id,
      current_location_id: user.current_location_id,
      view_all_locations: user.view_all_locations,
      is_active: user.is_active,
      phone: user.phone,
      created_at: user.created_at,
      updated_at: user.updated_at,
      locations: (user.user_location_assignments || []).map((assignment: any) => assignment.locations).filter(Boolean),
    }))

    return { success: true, users: usersWithLocations }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUsersWithLocations:", error)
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

    // Get all users who have access to this location
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`location_ids.cs.["${locationId}"],view_all_locations.eq.true`)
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
