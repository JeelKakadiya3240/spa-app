import { createClient } from "@/lib/supabase"
import type { Database } from "@/types/database"
import type { EffectiveLocation } from "@/types/locations"

export interface User {
  id: string
  email: string
  role: "admin" | "staff" | "user"
  first_name: string
  last_name: string
  full_name: string
  phone?: string
  created_at: string
  updated_at: string
  current_location_id?: string
  primary_location_id?: string
  view_all_locations?: boolean
  is_active: boolean
  deactivated_at?: string
  deactivated_by?: string
  location_ids?: string[]
}

export interface UserLocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_until?: string
  is_active: boolean
}

export interface CreateUserData {
  email: string
  password: string
  role: "admin" | "staff" | "user"
  first_name: string
  last_name: string
  phone?: string
  primary_location_id?: string
  location_ids?: string[]
}

export interface UpdateUserData {
  role?: "admin" | "staff" | "user"
  first_name?: string
  last_name?: string
  phone?: string
  primary_location_id?: string
  current_location_id?: string
  view_all_locations?: boolean
  is_active?: boolean
  location_ids?: string[]
}

export type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"]
export type UserWithLocations = UserProfile & {
  location_ids: string[]
  location_names?: string[]
}

export type Location = {
  id: string
  name: string
  address?: string
  city: string
  state: string
  zip_code?: string
  phone?: string
  email?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Helper function to get display name for users (including deactivated)
export function getUserDisplayName(user: UserProfile | UserWithLocations): string {
  if (!user.is_active) {
    return `Former Staff (${user.full_name || user.email.split("@")[0]})`
  }

  return user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email.split("@")[0]
}

// Helper function to get user display name with role context
export function getUserDisplayNameWithRole(user: UserProfile | UserWithLocations): string {
  const baseName = getUserDisplayName(user)

  if (!user.is_active) {
    const roleMap = {
      admin: "Administrator",
      staff: "Staff",
      user: "User",
    }
    const roleName = roleMap[user.role as keyof typeof roleMap] || user.role
    return `Former ${roleName} (${user.full_name || user.email.split("@")[0]})`
  }

  return baseName
}

// Get current user with profile and location context
export async function getCurrentUserWithProfile() {
  console.log("🚀 [DEBUG] getCurrentUserWithProfile called")

  try {
    const supabase = createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError) {
      console.error("❌ [DEBUG] Auth error:", authError)
      return { success: false, error: authError.message }
    }

    if (!user) {
      console.error("❌ [DEBUG] No authenticated user")
      return { success: false, error: "Not authenticated" }
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("❌ [DEBUG] Profile fetch error:", profileError)
      return { success: false, error: profileError.message }
    }

    console.log("✅ [DEBUG] Current user profile fetched:", profile?.email)
    return { success: true, profile: profile, user: profile }
  } catch (error) {
    console.error("❌ [DEBUG] Unexpected error in getCurrentUserWithProfile:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
    }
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

// Get all users including deactivated ones for admin purposes
export async function getAllUsers(): Promise<{ success: boolean; users?: User[]; error?: string }> {
  try {
    const supabase = createClient()

    // Get all users including deactivated ones
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .order("is_active", { ascending: false }) // Active users first
      .order("full_name")

    if (usersError) throw usersError

    // For each user, get their location assignments
    const usersWithLocations: User[] = []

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

// Get authentication headers for API calls
async function getAuthHeaders() {
  const supabase = createClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error || !session?.access_token) {
    throw new Error("Authentication required")
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.access_token}`,
  }
}

// Get users with their location assignments (including deactivated for historical data)
export async function getUsersWithLocations() {
  try {
    console.log("🚀 [CLIENT] Fetching users with locations")

    const headers = await getAuthHeaders()

    const response = await fetch("/api/users", {
      method: "GET",
      headers,
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error("❌ [CLIENT] API error:", errorText)
      return {
        success: false,
        error: `API error: ${response.status} ${response.statusText}`,
      }
    }

    const result = await response.json()
    console.log("📥 [CLIENT] Get users response:", result)

    return result
  } catch (error) {
    console.error("❌ [CLIENT] Get users error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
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

// Assign user to location with proper timestamp tracking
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
      .select("id, is_active")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .maybeSingle()

    if (checkError) {
      throw checkError
    }

    if (existing && existing.is_active) {
      console.log("Active assignment already exists")
      return { success: true }
    }

    if (existing && !existing.is_active) {
      // Reactivate existing assignment
      const { error: updateError } = await supabase
        .from("user_location_assignments")
        .update({
          is_active: true,
          assigned_until: null, // Clear the end date
        })
        .eq("id", existing.id)

      if (updateError) throw updateError
      return { success: true }
    }

    // Create new assignment
    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignerId,
      assigned_at: new Date().toISOString(),
      is_active: true,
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

// Remove user from location with proper timestamp tracking
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()

    // Instead of deleting, mark as inactive and set end date
    const { error } = await supabase
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .eq("is_active", true)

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

// Get user location assignments (direct table access) - shows historical data
export async function getUserLocationAssignments(
  userId: string,
): Promise<{ success: boolean; assignments?: UserLocationAssignment[]; error?: string }> {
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

// Create user - now uses the server API route
export async function createUser(userData: CreateUserData): Promise<User> {
  console.log("🚀 [DEBUG] createUser called with:", { ...userData, password: "[REDACTED]" })

  try {
    const headers = await getAuthHeaders()

    const response = await fetch("/api/users", {
      method: "POST",
      headers,
      body: JSON.stringify(userData),
    })

    const result = await response.json()

    console.log("📡 [DEBUG] API response:", result)

    if (!response.ok) {
      console.error("❌ [DEBUG] API error:", result.error)
      return { success: false, error: result.error || "Failed to create user" }
    }

    return {
      success: true,
      user: result.profile,
      profile: result.profile,
      message: "User created successfully",
    }
  } catch (error) {
    console.error("❌ [DEBUG] Fetch error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
    }
  }
}

// Update user - now uses the server API route
export async function updateUser(userId: string, updateData: UpdateUserData): Promise<User> {
  console.log("🚀 [DEBUG] updateUser called with:", { userId, updateData })

  try {
    const headers = await getAuthHeaders()

    const response = await fetch("/api/users", {
      method: "PUT",
      headers,
      body: JSON.stringify({ userId, updateData }),
    })

    const result = await response.json()

    console.log("📡 [DEBUG] API response:", result)

    if (!response.ok) {
      console.error("❌ [DEBUG] API error:", result.error)
      return { success: false, error: result.error || "Failed to update user" }
    }

    return {
      success: true,
      user: result.profile,
      profile: result.profile,
      message: "User updated successfully",
    }
  } catch (error) {
    console.error("❌ [DEBUG] Fetch error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "An unexpected error occurred",
    }
  }
}

// Delete user (soft delete with proper tracking) - Now uses the new deactivation columns
export async function deleteUser(userId: string, deletedBy?: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🗑️ [DEBUG] deleteUser called with:", { userId, deletedBy })

    const supabase = createClient()

    // Get current user for deletedBy if not provided
    if (!deletedBy) {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      deletedBy = user?.id
    }

    // Build update object with deactivation tracking
    const updateData: any = {
      is_active: false,
      updated_at: new Date().toISOString(),
      deactivated_at: new Date().toISOString(),
    }

    // Add deactivated_by if we have a user ID
    if (deletedBy) {
      updateData.deactivated_by = deletedBy
    }

    console.log("📝 [DEBUG] Update data:", updateData)

    // Soft delete - mark as inactive and record deactivation details
    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    console.log("📡 [DEBUG] User profile update result:", { data, error })

    if (error) {
      console.error("❌ [DEBUG] Error updating user profile:", error)
      throw error
    }

    // Also end all active location assignments with proper timestamp
    const { error: assignmentError } = await supabase
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("is_active", true)

    if (assignmentError) {
      console.error("❌ [DEBUG] Error ending location assignments:", assignmentError)
      // Don't throw - user deactivation succeeded
    } else {
      console.log("✅ [DEBUG] Location assignments ended successfully")
    }

    console.log("✅ [DEBUG] User deactivated successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in deleteUser:", error)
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

    // Deactivated users have no access
    if (!profile.is_active) return false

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

// Get users by location (including historical context)
export async function getUsersByLocation(locationId: string, includeFormer = false): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUsersByLocation called with:", { locationId, includeFormer })

    const supabase = createClient()

    // Build query to get users assigned to this location or with all-location access
    let query = supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments!inner (location_id, is_active)
      `)
      .or(`user_location_assignments.location_id.eq.${locationId},view_all_locations.eq.true`)
      .order("is_active", { ascending: false }) // Active users first
      .order("created_at", { ascending: false })

    // Filter by active status if not including former users
    if (!includeFormer) {
      query = query.eq("is_active", true)
    }

    const { data, error } = await query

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

// Search users (including deactivated for admin purposes)
export async function searchUsers(query: string, includeDeactivated = false): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] searchUsers called with:", { query, includeDeactivated })

    const supabase = createClient()

    let dbQuery = supabase
      .from("user_profiles")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
      .order("is_active", { ascending: false }) // Active users first
      .order("full_name")

    // Filter by active status if not including deactivated
    if (!includeDeactivated) {
      dbQuery = dbQuery.eq("is_active", true)
    }

    const { data, error } = await dbQuery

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

// Get users by role (including deactivated for historical purposes)
export async function getUsersByRole(role: string, includeDeactivated = false): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUsersByRole called with:", { role, includeDeactivated })

    const supabase = createClient()

    let query = supabase
      .from("user_profiles")
      .select("*")
      .eq("role", role)
      .order("is_active", { ascending: false }) // Active users first
      .order("full_name")

    // Filter by active status if not including deactivated
    if (!includeDeactivated) {
      query = query.eq("is_active", true)
    }

    const { data, error } = await query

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
export async function fetchUserById(id: string): Promise<{
  success: boolean
  user?: UserProfile
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] fetchUserById called with:", id)

    const supabase = createClient()
    const { data: user, error } = await supabase.from("user_profiles").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        console.log("ℹ️ User not found")
        return { success: false, error: "User not found" }
      }
      console.error("❌ Error fetching user:", error)
      throw error
    }

    console.log("✅ User fetched successfully")
    return { success: true, user }
  } catch (error) {
    console.error("❌ Failed to fetch user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function getUsers(): Promise<User[]> {
  const supabase = createClient()

  try {
    console.log("🔍 Fetching users...")

    const { data: users, error } = await supabase
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Error fetching users:", error)
      throw error
    }

    console.log(`✅ Fetched ${users?.length || 0} users`)
    return users || []
  } catch (error) {
    console.error("❌ Failed to fetch users:", error)
    throw error
  }
}

// Assign to locations if specified
async function assignUserToLocations(userId: string, locationIds: string[]): Promise<void> {
  console.log(`🔄 Assigning user ${userId} to ${locationIds.length} locations`)

  for (const locationId of locationIds) {
    await assignUserToLocation(userId, locationId)
  }

  console.log("✅ All location assignments completed")
}

// Handle location assignments if specified
async function updateUserLocationAssignments(userId: string, locationIds: string[]): Promise<void> {
  const supabase = createClient()

  try {
    console.log(`🔄 Updating location assignments for user: ${userId}`)

    // Get current assignments
    const currentAssignments = await getUserLocationAssignments(userId)
    const currentActiveLocationIds = currentAssignments.filter((a) => a.is_active).map((a) => a.location_id)

    // Determine which locations to add and remove
    const locationsToAdd = locationIds.filter((id) => !currentActiveLocationIds.includes(id))
    const locationsToRemove = currentActiveLocationIds.filter((id) => !locationIds.includes(id))

    console.log(`📝 Adding ${locationsToAdd.length} locations, removing ${locationsToRemove.length} locations`)

    // Add new assignments
    for (const locationId of locationsToAdd) {
      await assignUserToLocation(userId, locationId)
    }

    // Remove old assignments
    for (const locationId of locationsToRemove) {
      await removeUserFromLocation(userId, locationId)
    }

    console.log("✅ Location assignments updated")
  } catch (error) {
    console.error("❌ Failed to update user location assignments:", error)
    throw error
  }
}

// End all active location assignments
async function endAllUserLocationAssignments(userId: string): Promise<void> {
  const supabase = createClient()

  try {
    console.log(`🔄 Ending all location assignments for user: ${userId}`)

    const { error } = await supabase
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("is_active", true)

    if (error) {
      console.error("❌ Error ending user location assignments:", error)
      throw error
    }

    console.log("✅ All location assignments ended")
  } catch (error) {
    console.error("❌ Failed to end user location assignments:", error)
    throw error
  }
}

export async function getUsersWithLocationCounts(): Promise<(User & { locationCount: number })[]> {
  const supabase = createClient()

  try {
    console.log("🔍 Fetching users with location counts...")

    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments!inner(
          location_id
        )
      `)
      .eq("user_location_assignments.is_active", true)

    if (error) {
      console.error("❌ Error fetching users with location counts:", error)
      throw error
    }

    // Process the data to count locations per user
    const usersMap = new Map()

    data?.forEach((row: any) => {
      const userId = row.id
      if (!usersMap.has(userId)) {
        const { user_location_assignments, ...user } = row
        usersMap.set(userId, {
          ...user,
          locationCount: 0,
        })
      }
      usersMap.get(userId).locationCount++
    })

    const users = Array.from(usersMap.values())
    console.log(`✅ Fetched ${users.length} users with location counts`)
    return users
  } catch (error) {
    console.error("❌ Failed to fetch users with location counts:", error)
    throw error
  }
}
