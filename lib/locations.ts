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

// Get all locations
export async function getAllLocations(): Promise<Location[]> {
  try {
    console.log("🔍 [DEBUG] getAllLocations called")

    const { data, error } = await supabase.from("locations").select("*").order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching all locations:", error)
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
export async function getLocationById(locationId: string): Promise<Location | null> {
  try {
    console.log("🔍 [DEBUG] getLocationById called with:", locationId)

    const { data, error } = await supabase.from("locations").select("*").eq("id", locationId).single()

    if (error) {
      console.error("❌ [DEBUG] Error fetching location by ID:", error)
      return null
    }

    console.log("✅ [DEBUG] Location found:", data.name)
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

    console.log("✅ [DEBUG] Location found:", data.name)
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

    console.log("✅ [DEBUG] Location created successfully:", data.name)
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
  locationId: string,
  updates: UpdateLocationData,
): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocation called with:", locationId)

    const { data, error } = await supabase
      .from("locations")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationId)
      .select()
      .single()

    if (error) {
      console.error("❌ [DEBUG] Error updating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location updated successfully:", data.name)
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
export async function deleteLocation(locationId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] deleteLocation called with:", locationId)

    const { error } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationId)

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
export async function getAllUsersWithAssignments(): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getAllUsersWithAssignments called")

    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (
          location_id,
          assigned_at,
          locations (
            id,
            name,
            city
          )
        )
      `)
      .eq("is_active", true)
      .order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching users with assignments:", error)
      return []
    }

    console.log("✅ [DEBUG] Found", data?.length || 0, "users with assignments")
    return data || []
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

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: user?.id || userId,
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
      .map((assignment) => ({
        ...assignment.user_profiles,
        assigned_at: assignment.assigned_at,
      }))
      .filter((user) => user && user.is_active)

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
      console.error("❌ [DEBUG] Error fetching all users:", usersError)
      return []
    }

    // Get all assigned user IDs
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("user_id")

    if (assignmentsError) {
      console.error("❌ [DEBUG] Error fetching assignments:", assignmentsError)
      return []
    }

    const assignedUserIds = new Set((assignments || []).map((a) => a.user_id))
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

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles (*),
        locations (*)
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ [DEBUG] Error in debug query:", error)
      return { error: error.message }
    }

    console.log("🔍 [DEBUG] Debug data:", data)
    return { data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return { error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Get location statistics
export async function getLocationStats(locationId: string): Promise<any> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    // Get basic location info
    const location = await getLocationById(locationId)
    if (!location) {
      return { error: "Location not found" }
    }

    // Get staff count
    const staff = await getLocationStaff(locationId)
    const staffCount = staff.length

    // Get treatment count (placeholder - would need actual treatments table)
    const treatmentCount = 0

    // Get client count (placeholder - would need actual clients table)
    const clientCount = 0

    const stats = {
      location,
      staffCount,
      treatmentCount,
      clientCount,
    }

    console.log("✅ [DEBUG] Location stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return { error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Treatment and addon related functions (placeholders for now)
export async function getAvailableLocationTreatments(locationId: string): Promise<any[]> {
  console.log("🔍 [DEBUG] getAvailableLocationTreatments called with:", locationId)
  return []
}

export async function getAvailableLocationAddons(locationId: string): Promise<any[]> {
  console.log("🔍 [DEBUG] getAvailableLocationAddons called with:", locationId)
  return []
}

export async function getLocationTreatments(locationId: string): Promise<any[]> {
  console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)
  return []
}

export async function getAvailableTreatments(): Promise<any[]> {
  console.log("🔍 [DEBUG] getAvailableTreatments called")
  return []
}

export async function updateLocationTreatments(locationId: string, treatments: any[]): Promise<any> {
  console.log("🔍 [DEBUG] updateLocationTreatments called with:", locationId, treatments.length)
  return { success: true }
}

export async function getLocationAddons(locationId: string): Promise<any[]> {
  console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)
  return []
}

export async function copyTreatmentsToLocation(fromLocationId: string, toLocationId: string): Promise<any> {
  console.log("🔍 [DEBUG] copyTreatmentsToLocation called with:", fromLocationId, toLocationId)
  return { success: true }
}

export async function updateLocationTreatment(locationId: string, treatmentId: string, updates: any): Promise<any> {
  console.log("🔍 [DEBUG] updateLocationTreatment called with:", locationId, treatmentId)
  return { success: true }
}

export async function updateLocationAddon(locationId: string, addonId: string, updates: any): Promise<any> {
  console.log("🔍 [DEBUG] updateLocationAddon called with:", locationId, addonId)
  return { success: true }
}
