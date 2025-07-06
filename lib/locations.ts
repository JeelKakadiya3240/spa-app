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
  totalStaff: number
  activeStaff: number
  totalTreatments: number
  activeTreatments: number
  totalAddons: number
  activeAddons: number
}

// Get all locations
export async function getAllLocations(): Promise<Location[]> {
  try {
    console.log("🔍 [DEBUG] getAllLocations called")

    const { data, error } = await supabase.from("locations").select("*").order("name")

    console.log("📡 [DEBUG] getAllLocations response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching locations:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllLocations:", error)
    return []
  }
}

// Alias for getAllLocations for compatibility
export async function getLocations(): Promise<Location[]> {
  try {
    console.log("🔍 [DEBUG] getLocations called (alias for getAllLocations)")
    return await getAllLocations()
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocations:", error)
    return []
  }
}

// Get location by ID
export async function getLocationById(id: string): Promise<Location | null> {
  try {
    console.log("🔍 [DEBUG] getLocationById called with:", id)

    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    console.log("📡 [DEBUG] getLocationById response:", { data: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location:", error)
      return null
    }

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

    console.log("📡 [DEBUG] getLocationBySlug response:", { data: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location by slug:", error)
      return null
    }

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
    console.log("🔍 [DEBUG] createLocation called with:", JSON.stringify(locationData, null, 2))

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

    console.log("📡 [DEBUG] createLocation response:", { data: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error creating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location created successfully:", data?.id)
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
    console.log("🔍 [DEBUG] updateLocation called with:", id, JSON.stringify(updates, null, 2))

    const { data, error } = await supabase
      .from("locations")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    console.log("📡 [DEBUG] updateLocation response:", { data: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error updating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location updated successfully:", data?.id)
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

    console.log("📡 [DEBUG] deleteLocation response:", { error })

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

    console.log("📡 [DEBUG] getAllUsersWithAssignments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching users with assignments:", error)
      return []
    }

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
    const assignedBy = user?.id || userId

    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignedBy,
      assigned_at: new Date().toISOString(),
    })

    console.log("📡 [DEBUG] assignUserToLocation response:", { error })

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

    console.log("📡 [DEBUG] removeUserFromLocation response:", { error })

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
        treatments (
          id,
          name,
          description,
          duration,
          base_price,
          category,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    console.log("📡 [DEBUG] getAvailableLocationTreatments response:", { count: data?.length, error })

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

// Get available addons for location
export async function getAvailableLocationAddons(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationAddons called with:", locationId)

    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        addons (
          id,
          name,
          description,
          price,
          category,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    console.log("📡 [DEBUG] getAvailableLocationAddons response:", { count: data?.length, error })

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

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments (*)
      `)
      .eq("location_id", locationId)

    console.log("📡 [DEBUG] getLocationTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatments:", error)
    return []
  }
}

// Get all available treatments
export async function getAvailableTreatments(): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called")

    const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true).order("name")

    console.log("📡 [DEBUG] getAvailableTreatments response:", { count: data?.length, error })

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

    // First, remove all existing treatments for this location
    const { error: deleteError } = await supabase.from("location_treatments").delete().eq("location_id", locationId)

    if (deleteError) {
      console.error("❌ [DEBUG] Error deleting existing location treatments:", deleteError)
      return { success: false, error: deleteError.message }
    }

    // Then, add new treatments if any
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
        console.error("❌ [DEBUG] Error inserting new location treatments:", insertError)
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

// Get location statistics
export async function getLocationStats(locationId: string): Promise<LocationStats | null> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    // Get location info
    const location = await getLocationById(locationId)
    if (!location) return null

    // Get staff counts
    const { data: staffAssignments, error: staffError } = await supabase
      .from("user_location_assignments")
      .select(`
        user_id,
        user_profiles (
          is_active
        )
      `)
      .eq("location_id", locationId)

    const totalStaff = staffAssignments?.length || 0
    const activeStaff = staffAssignments?.filter((s) => s.user_profiles?.is_active)?.length || 0

    // Get treatment counts
    const { data: treatments, error: treatmentError } = await supabase
      .from("location_treatments")
      .select(`
        is_active,
        treatments (
          is_active
        )
      `)
      .eq("location_id", locationId)

    const totalTreatments = treatments?.length || 0
    const activeTreatments = treatments?.filter((t) => t.is_active && t.treatments?.is_active)?.length || 0

    // Get addon counts
    const { data: addons, error: addonError } = await supabase
      .from("location_addons")
      .select(`
        is_active,
        addons (
          is_active
        )
      `)
      .eq("location_id", locationId)

    const totalAddons = addons?.length || 0
    const activeAddons = addons?.filter((a) => a.is_active && a.addons?.is_active)?.length || 0

    const stats: LocationStats = {
      id: location.id,
      name: location.name,
      totalStaff,
      activeStaff,
      totalTreatments,
      activeTreatments,
      totalAddons,
      activeAddons,
    }

    console.log("📊 [DEBUG] Location stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return null
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getLocationStaff called with:", locationId)

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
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

    console.log("📡 [DEBUG] getLocationStaff response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return []
    }

    return data || []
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
        user_location_assignments (
          location_id
        )
      `)
      .eq("is_active", true)
      .order("full_name")

    console.log("📡 [DEBUG] getUnassignedUsers response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching unassigned users:", error)
      return []
    }

    // Filter users with no location assignments
    const unassignedUsers = (data || []).filter((user) => !user.user_location_assignments?.length)

    console.log("📊 [DEBUG] Unassigned users count:", unassignedUsers.length)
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

    // Get location info
    const location = await getLocationById(locationId)

    // Get all assignments for this location
    const { data: assignments, error: assignmentError } = await supabase
      .from("user_location_assignments")
      .select("*")
      .eq("location_id", locationId)

    // Get all user profiles
    const { data: profiles, error: profileError } = await supabase.from("user_profiles").select("*")

    const debugInfo = {
      location,
      assignments,
      assignmentError,
      profiles,
      profileError,
      assignmentCount: assignments?.length || 0,
      profileCount: profiles?.length || 0,
    }

    console.log("🐛 [DEBUG] Debug info:", JSON.stringify(debugInfo, null, 2))
    return debugInfo
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return { error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)

    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        addons (*)
      `)
      .eq("location_id", locationId)

    console.log("📡 [DEBUG] getLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationAddons:", error)
    return []
  }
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

    if (sourceTreatments.length === 0) {
      return { success: true } // Nothing to copy
    }

    // Prepare treatments for target location
    const treatmentsToInsert = sourceTreatments.map((lt) => ({
      location_id: targetLocationId,
      treatment_id: lt.treatment_id,
      custom_price: lt.custom_price,
      is_active: lt.is_active,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    const { error } = await supabase.from("location_treatments").insert(treatmentsToInsert)

    if (error) {
      console.error("❌ [DEBUG] Error copying treatments:", error)
      return { success: false, error: error.message }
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
