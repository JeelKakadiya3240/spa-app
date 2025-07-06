import { supabase } from "./supabase"

export interface Location {
  id: string
  name: string
  slug: string
  address: string | null
  phone: string | null
  email: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationWithStats extends Location {
  staff_count: number
  treatment_count: number
  addon_count: number
}

export interface UserLocationAssignment {
  user_id: string
  location_id: string
  assigned_by: string
  assigned_at: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  custom_price: number | null
  created_at: string
  updated_at: string
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_active: boolean
  custom_price: number | null
  created_at: string
  updated_at: string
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

// Get active locations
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
      console.error("❌ [DEBUG] Error fetching location:", error)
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
export async function createLocation(locationData: Omit<Location, "id" | "created_at" | "updated_at">): Promise<{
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
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("❌ [DEBUG] Error creating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location created:", data.name)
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
  updates: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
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

    console.log("✅ [DEBUG] Location updated:", data.name)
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
            slug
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
        treatment_addons (*)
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
      console.error("❌ [DEBUG] Error fetching available treatments:", error)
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
  treatmentUpdates: any[],
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatments called with:", { locationId, updates: treatmentUpdates.length })

    // This would typically involve batch updates
    // For now, we'll implement a simple version
    for (const update of treatmentUpdates) {
      const { error } = await supabase.from("location_treatments").upsert({
        location_id: locationId,
        treatment_id: update.treatment_id,
        is_active: update.is_active,
        custom_price: update.custom_price,
        updated_at: new Date().toISOString(),
      })

      if (error) {
        console.error("❌ [DEBUG] Error updating location treatment:", error)
        return { success: false, error: error.message }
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

// Get location statistics
export async function getLocationStats(locationId: string): Promise<{
  staff_count: number
  treatment_count: number
  addon_count: number
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    // Get staff count
    const { data: staffData, error: staffError } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("location_id", locationId)

    // Get treatment count
    const { data: treatmentData, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    // Get addon count
    const { data: addonData, error: addonError } = await supabase
      .from("location_addons")
      .select("id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    const stats = {
      staff_count: staffData?.length || 0,
      treatment_count: treatmentData?.length || 0,
      addon_count: addonData?.length || 0,
    }

    console.log("✅ [DEBUG] Location stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return {
      staff_count: 0,
      treatment_count: 0,
      addon_count: 0,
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
        *,
        user_profiles (*)
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return []
    }

    const staff = (data || []).map((assignment) => assignment.user_profiles).filter(Boolean)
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

    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (location_id)
      `)
      .eq("is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching unassigned users:", error)
      return []
    }

    // Filter users with no location assignments
    const unassignedUsers = (data || []).filter(
      (user) => !user.user_location_assignments || user.user_location_assignments.length === 0,
    )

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

    const { data: assignments, error: assignmentError } = await supabase
      .from("user_location_assignments")
      .select("*")
      .eq("location_id", locationId)

    const { data: users, error: userError } = await supabase.from("user_profiles").select("*").eq("is_active", true)

    const debugInfo = {
      location_id: locationId,
      assignments: assignments || [],
      users: users || [],
      assignment_error: assignmentError,
      user_error: userError,
    }

    console.log("🐛 [DEBUG] Debug info:", debugInfo)
    return debugInfo
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return { error: error.message }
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
    const { data: sourceTreatments, error: sourceError } = await supabase
      .from("location_treatments")
      .select("*")
      .eq("location_id", sourceLocationId)

    if (sourceError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", sourceError)
      return { success: false, error: sourceError.message }
    }

    // Copy treatments to target location
    const treatmentsToCopy = (sourceTreatments || []).map((treatment) => ({
      location_id: targetLocationId,
      treatment_id: treatment.treatment_id,
      is_active: treatment.is_active,
      custom_price: treatment.custom_price,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    if (treatmentsToCopy.length > 0) {
      const { error: insertError } = await supabase.from("location_treatments").insert(treatmentsToCopy)

      if (insertError) {
        console.error("❌ [DEBUG] Error copying treatments:", insertError)
        return { success: false, error: insertError.message }
      }
    }

    console.log("✅ [DEBUG] Treatments copied successfully")
    return { success: true }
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
