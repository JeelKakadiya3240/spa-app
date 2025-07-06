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
  location_assignments: Array<{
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
    console.log("🔍 [DEBUG] createLocation called with:", locationData)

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

    console.log("✅ [DEBUG] Location created:", data?.name)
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

    console.log("✅ [DEBUG] Location updated:", data?.name)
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

    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)
      .order("full_name")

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

      const location_assignments = (assignments || []).map((assignment: any) => ({
        location_id: assignment.location_id,
        location_name: assignment.locations?.name || "Unknown Location",
        assigned_at: assignment.assigned_at,
      }))

      usersWithAssignments.push({
        ...user,
        location_assignments,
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

    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignedBy,
      assigned_at: new Date().toISOString(),
    })

    if (error) {
      console.error("❌ [DEBUG] Error assigning user to location:", error)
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

    // Get all active users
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
    const unassignedUsers = (allUsers || []).filter((user) => !assignedUserIds.has(user.id))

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
export async function getLocationStats(): Promise<LocationStats[]> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called")

    const locations = await getAllLocations()
    const stats: LocationStats[] = []

    for (const location of locations) {
      // Get staff count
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

      // Get treatment count
      const { data: treatments, error: treatmentsError } = await supabase
        .from("location_treatments")
        .select("*")
        .eq("location_id", location.id)

      const totalTreatments = treatments?.length || 0
      const activeTreatments = treatments?.filter((t: any) => t.is_active).length || 0

      // Get addon count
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

// Get available treatments for location
export async function getAvailableLocationTreatments(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationTreatments called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments (*)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "treatments for location")
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationTreatments:", error)
    return []
  }
}

// Get available addons for location
export async function getAvailableLocationAddons(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationAddons called with:", locationId)

    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        addons (*)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "addons for location")
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationAddons:", error)
    return []
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<any[]> {
  return getAvailableLocationTreatments(locationId)
}

// Get all available treatments
export async function getAvailableTreatments(): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called")

    const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching treatments:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "available treatments")
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableTreatments:", error)
    return []
  }
}

// Update location treatments
export async function updateLocationTreatments(
  locationId: string,
  treatmentIds: string[],
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatments called with:", { locationId, treatmentIds })

    // Remove existing treatments
    const { error: deleteError } = await supabase.from("location_treatments").delete().eq("location_id", locationId)

    if (deleteError) {
      console.error("❌ [DEBUG] Error deleting existing treatments:", deleteError)
      return { success: false, error: deleteError.message }
    }

    // Add new treatments
    if (treatmentIds.length > 0) {
      const treatments = treatmentIds.map((treatmentId) => ({
        location_id: locationId,
        treatment_id: treatmentId,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: insertError } = await supabase.from("location_treatments").insert(treatments)

      if (insertError) {
        console.error("❌ [DEBUG] Error inserting new treatments:", insertError)
        return { success: false, error: insertError.message }
      }
    }

    console.log("✅ [DEBUG] Location treatments updated successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<any[]> {
  return getAvailableLocationAddons(locationId)
}

// Copy treatments to location
export async function copyTreatmentsToLocation(
  sourceLocationId: string,
  targetLocationId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] copyTreatmentsToLocation called with:", { sourceLocationId, targetLocationId })

    // Get treatments from source location
    const sourceTreatments = await getLocationTreatments(sourceLocationId)
    const treatmentIds = sourceTreatments.map((t) => t.treatment_id)

    // Update target location with these treatments
    const result = await updateLocationTreatments(targetLocationId, treatmentIds)

    console.log("✅ [DEBUG] Treatments copied successfully")
    return result
  } catch (error) {
    console.error("❌ [DEBUG] Error in copyTreatmentsToLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: any,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatment called with:", { locationId, treatmentId, updates })

    const { error } = await supabase
      .from("location_treatments")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("❌ [DEBUG] Error updating location treatment:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location treatment updated successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationTreatment:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update location addon
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: any,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationAddon called with:", { locationId, addonId, updates })

    const { error } = await supabase
      .from("location_addons")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("location_id", locationId)
      .eq("addon_id", addonId)

    if (error) {
      console.error("❌ [DEBUG] Error updating location addon:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location addon updated successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationAddon:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
