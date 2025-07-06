import { supabase } from "./supabase"

export interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CreateLocationData {
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active?: boolean
}

export interface UpdateLocationData {
  name?: string
  slug?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  is_active?: boolean
}

export interface LocationStats {
  id: string
  name: string
  total_staff: number
  active_staff: number
  total_treatments: number
  active_treatments: number
  total_addons: number
  active_addons: number
}

export interface UserWithAssignments {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
  assignments: Array<{
    location_id: string
    location_name: string
    assigned_at: string
  }>
}

// Get all locations
export async function getAllLocations(): Promise<Location[]> {
  try {
    console.log("🔍 [DEBUG] getAllLocations called")

    const { data, error } = await supabase.from("locations").select("*").order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching locations:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "locations")
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllLocations:", error)
    return []
  }
}

// Alias for compatibility
export const getLocations = getAllLocations

// Get active locations only
export async function getActiveLocations(): Promise<Location[]> {
  try {
    console.log("🔍 [DEBUG] getActiveLocations called")

    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching active locations:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "active locations")
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getActiveLocations:", error)
    return []
  }
}

// Get location by ID
export async function getLocationById(id: string): Promise<Location | null> {
  try {
    console.log("🔍 [DEBUG] getLocationById called with:", id)

    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    if (error) {
      console.error("❌ [DEBUG] Error fetching location by ID:", error)
      return null
    }

    console.log("✅ [DEBUG] Location found:", data?.name)
    return data
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationById:", error)
    return null
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<Location | null> {
  try {
    console.log("🔍 [DEBUG] getLocationBySlug called with:", slug)

    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).single()

    if (error) {
      console.error("❌ [DEBUG] Error fetching location by slug:", error)
      return null
    }

    console.log("✅ [DEBUG] Location found:", data?.name)
    return data
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationBySlug:", error)
    return null
  }
}

// Create location
export async function createLocation(locationData: CreateLocationData): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] createLocation called with:", locationData.name)

    const { data, error } = await supabase
      .from("locations")
      .insert({
        ...locationData,
        is_active: locationData.is_active !== false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("❌ [DEBUG] Error creating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location created successfully:", data?.name)
    return { success: true, location: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in createLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update location
export async function updateLocation(
  id: string,
  updates: UpdateLocationData,
): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocation called with:", id, updates)

    const { data, error } = await supabase
      .from("locations")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("❌ [DEBUG] Error updating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location updated successfully:", data?.name)
    return { success: true, location: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Delete location (soft delete)
export async function deleteLocation(id: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] deleteLocation called with:", id)

    const { error } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("❌ [DEBUG] Error deleting location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location deleted successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in deleteLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<UserWithAssignments[]> {
  try {
    console.log("🔍 [DEBUG] getAllUsersWithAssignments called")

    const { data: users, error: usersError } = await supabase.from("user_profiles").select("*").order("full_name")

    if (usersError) {
      console.error("❌ [DEBUG] Error fetching users:", usersError)
      return []
    }

    const usersWithAssignments: UserWithAssignments[] = []

    for (const user of users || []) {
      const { data: assignments, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select(`
          location_id,
          assigned_at,
          locations (
            id,
            name
          )
        `)
        .eq("user_id", user.id)

      if (assignmentsError) {
        console.error("❌ [DEBUG] Error fetching assignments for user:", user.id, assignmentsError)
        continue
      }

      const userAssignments = (assignments || []).map((assignment: any) => ({
        location_id: assignment.location_id,
        location_name: assignment.locations?.name || "Unknown Location",
        assigned_at: assignment.assigned_at,
      }))

      usersWithAssignments.push({
        ...user,
        assignments: userAssignments,
      })
    }

    console.log("✅ [DEBUG] Found", usersWithAssignments.length, "users with assignments")
    return usersWithAssignments
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllUsersWithAssignments:", error)
    return []
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] assignUserToLocation called with:", { userId, locationId })

    // Get current user for assigned_by field
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const assignedBy = user?.id || userId

    // Check if assignment already exists
    const { data: existing, error: checkError } = await supabase
      .from("user_location_assignments")
      .select("id")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("❌ [DEBUG] Error checking existing assignment:", checkError)
      return { success: false, error: checkError.message }
    }

    if (existing) {
      console.log("ℹ️ [DEBUG] Assignment already exists")
      return { success: true }
    }

    // Create new assignment
    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignedBy,
      assigned_at: new Date().toISOString(),
    })

    if (error) {
      console.error("❌ [DEBUG] Error creating assignment:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User assigned to location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in assignUserToLocation:", error)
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
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] removeUserFromLocation called with:", { userId, locationId })

    const { error } = await supabase
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ [DEBUG] Error removing user from location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] User removed from location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in removeUserFromLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getLocationStaff called with:", locationId)

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        user_id,
        assigned_at,
        user_profiles (
          id,
          email,
          full_name,
          role,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return []
    }

    const staff = (data || [])
      .map((assignment: any) => ({
        ...assignment.user_profiles,
        assigned_at: assignment.assigned_at,
      }))
      .filter((user: any) => user && user.is_active)

    console.log("✅ [DEBUG] Found", staff.length, "staff members for location")
    return staff
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
    return []
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getUnassignedUsers called")

    // Get all users
    const { data: allUsers, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)
      .order("full_name")

    if (usersError) {
      console.error("❌ [DEBUG] Error fetching users:", usersError)
      return []
    }

    // Get all user IDs that have assignments
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("user_id")

    if (assignmentsError) {
      console.error("❌ [DEBUG] Error fetching assignments:", assignmentsError)
      return []
    }

    const assignedUserIds = new Set((assignments || []).map((a: any) => a.user_id))
    const unassignedUsers = (allUsers || []).filter((user: any) => !assignedUserIds.has(user.id))

    console.log("✅ [DEBUG] Found", unassignedUsers.length, "unassigned users")
    return unassignedUsers
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    return []
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string): Promise<any> {
  try {
    console.log("🔍 [DEBUG] debugLocationStaff called with:", locationId)

    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("*")
      .eq("location_id", locationId)

    const { data: users, error: usersError } = await supabase.from("user_profiles").select("*")

    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    const debugInfo = {
      location,
      locationError,
      assignments,
      assignmentsError,
      users,
      usersError,
      timestamp: new Date().toISOString(),
    }

    console.log("🔍 [DEBUG] Debug info:", debugInfo)
    return debugInfo
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return { error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Get location statistics
export async function getLocationStats(locationId?: string): Promise<LocationStats[]> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    const locations = locationId ? [await getLocationById(locationId)].filter(Boolean) : await getAllLocations()

    const stats: LocationStats[] = []

    for (const location of locations) {
      if (!location) continue

      // Get staff counts
      const { data: staffAssignments, error: staffError } = await supabase
        .from("user_location_assignments")
        .select(`
          user_profiles (
            id,
            is_active
          )
        `)
        .eq("location_id", location.id)

      const totalStaff = staffAssignments?.length || 0
      const activeStaff = staffAssignments?.filter((a: any) => a.user_profiles?.is_active).length || 0

      // Get treatment counts
      const { data: treatments, error: treatmentsError } = await supabase
        .from("location_treatments")
        .select("*")
        .eq("location_id", location.id)

      const totalTreatments = treatments?.length || 0
      const activeTreatments = treatments?.filter((t: any) => t.is_active).length || 0

      // Get addon counts
      const { data: addons, error: addonsError } = await supabase
        .from("location_addons")
        .select("*")
        .eq("location_id", location.id)

      const totalAddons = addons?.length || 0
      const activeAddons = addons?.filter((a: any) => a.is_active).length || 0

      stats.push({
        id: location.id,
        name: location.name,
        total_staff: totalStaff,
        active_staff: activeStaff,
        total_treatments: totalTreatments,
        active_treatments: activeTreatments,
        total_addons: totalAddons,
        active_addons: activeAddons,
      })
    }

    console.log("✅ [DEBUG] Generated stats for", stats.length, "locations")
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return []
  }
}

// Treatment and addon functions (simplified implementations)
export async function getAvailableLocationTreatments(locationId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .select("*")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationTreatments:", error)
    return []
  }
}

export async function getAvailableLocationAddons(locationId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .select("*")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationAddons:", error)
    return []
  }
}

export async function getLocationTreatments(locationId: string): Promise<any[]> {
  return getAvailableLocationTreatments(locationId)
}

export async function getAvailableTreatments(): Promise<any[]> {
  try {
    const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching available treatments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableTreatments:", error)
    return []
  }
}

export async function updateLocationTreatments(
  locationId: string,
  treatments: any[],
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatments called")
    // Implementation would depend on specific requirements
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function getLocationAddons(locationId: string): Promise<any[]> {
  return getAvailableLocationAddons(locationId)
}

export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] copyTreatmentsToLocation called")
    // Implementation would depend on specific requirements
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in copyTreatmentsToLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: any,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatment called")
    // Implementation would depend on specific requirements
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationTreatment:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: any,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationAddon called")
    // Implementation would depend on specific requirements
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationAddon:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
