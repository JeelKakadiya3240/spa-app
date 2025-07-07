import { supabase } from "@/lib/supabase"

export interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email?: string
  is_active: boolean
  slug: string
  created_at: string
  updated_at?: string
}

export interface LocationWithStats extends Location {
  user_count: number
  treatment_count: number
}

export interface UserLocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by: string
}

export interface Treatment {
  id: string
  name: string
  description?: string
  duration: number
  base_price: number
  treatment_categories?: string
  is_active: boolean
  created_at: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  custom_price?: number
  is_available: boolean
  treatments: Treatment
}

export interface Addon {
  id: string
  name: string
  description?: string
  duration: number
  base_price: number
  treatment_id?: string
  is_active: boolean
  created_at: string
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  custom_price?: number
  is_available: boolean
  addons: Addon
}

export interface CreateLocationData {
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email?: string
  slug: string
}

export interface UpdateLocationData {
  name?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  slug?: string
  is_active?: boolean
}

// Get all locations
export async function getAllLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllLocations called")

    const { data, error } = await supabase.from("locations").select("*").order("name")

    console.log("📡 [DEBUG] getAllLocations response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching locations:", error)
      return { success: false, error: error.message }
    }

    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get active locations only
export async function getActiveLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getActiveLocations called")

    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    console.log("📡 [DEBUG] getActiveLocations response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching active locations:", error)
      return { success: false, error: error.message }
    }

    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getActiveLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location by ID
export async function getLocationById(id: string): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationById called with:", id)

    const { data, error } = await supabase.from("locations").select("*").eq("id", id).maybeSingle()

    console.log("📡 [DEBUG] getLocationById response:", { location: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location:", error)
      return { success: false, error: error.message }
    }

    if (!data) {
      return { success: false, error: "Location not found" }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationById:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationBySlug called with:", slug)

    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle()

    console.log("📡 [DEBUG] getLocationBySlug response:", { location: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location by slug:", error)
      return { success: false, error: error.message }
    }

    if (!data) {
      return { success: false, error: "Location not found" }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationBySlug:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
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
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    console.log("📡 [DEBUG] createLocation response:", { location: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error creating location:", error)
      return { success: false, error: error.message }
    }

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
    console.log("🔍 [DEBUG] updateLocation called with:", { id, updates })

    const { data, error } = await supabase
      .from("locations")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    console.log("📡 [DEBUG] updateLocation response:", { location: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error updating location:", error)
      return { success: false, error: error.message }
    }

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

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in deleteLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get locations with stats
export async function getLocationsWithStats(): Promise<{
  success: boolean
  locations?: LocationWithStats[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationsWithStats called")

    const { data, error } = await supabase
      .from("locations")
      .select(`
        *,
        user_profiles!location_ids (count),
        location_treatments (count)
      `)
      .eq("is_active", true)
      .order("name")

    console.log("📡 [DEBUG] getLocationsWithStats response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching locations with stats:", error)
      return { success: false, error: error.message }
    }

    const locationsWithStats: LocationWithStats[] = (data || []).map((location) => ({
      ...location,
      user_count: location.user_profiles?.[0]?.count || 0,
      treatment_count: location.location_treatments?.[0]?.count || 0,
    }))

    return { success: true, locations: locationsWithStats }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationsWithStats:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<{
  success: boolean
  users?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllUsersWithAssignments called")

    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        locations:location_ids (
          id,
          name,
          city,
          state
        )
      `)
      .order("full_name")

    console.log("📡 [DEBUG] getAllUsersWithAssignments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching users with assignments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, users: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllUsersWithAssignments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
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

    // Get current user profile
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("location_ids")
      .eq("id", userId)
      .single()

    if (userError) {
      console.error("❌ [DEBUG] Error fetching user:", userError)
      return { success: false, error: userError.message }
    }

    // Add location to user's location_ids array
    const currentLocationIds = user.location_ids || []
    if (!currentLocationIds.includes(locationId)) {
      const newLocationIds = [...currentLocationIds, locationId]

      const { error: updateError } = await supabase
        .from("user_profiles")
        .update({
          location_ids: newLocationIds,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)

      if (updateError) {
        console.error("❌ [DEBUG] Error updating user location_ids:", updateError)
        return { success: false, error: updateError.message }
      }
    }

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

    // Get current user profile
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("location_ids")
      .eq("id", userId)
      .single()

    if (userError) {
      console.error("❌ [DEBUG] Error fetching user:", userError)
      return { success: false, error: userError.message }
    }

    // Remove location from user's location_ids array
    const currentLocationIds = user.location_ids || []
    const newLocationIds = currentLocationIds.filter((id: string) => id !== locationId)

    const { error: updateError } = await supabase
      .from("user_profiles")
      .update({
        location_ids: newLocationIds,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (updateError) {
      console.error("❌ [DEBUG] Error updating user location_ids:", updateError)
      return { success: false, error: updateError.message }
    }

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
export async function getLocationStaff(locationId: string): Promise<{
  success: boolean
  staff?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStaff called with:", locationId)

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .contains("location_ids", [locationId])
      .eq("is_active", true)
      .order("full_name")

    console.log("📡 [DEBUG] getLocationStaff response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return { success: false, error: error.message }
    }

    return { success: true, staff: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<{
  success: boolean
  users?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getUnassignedUsers called")

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or("location_ids.is.null,location_ids.eq.{}")
      .eq("is_active", true)
      .order("full_name")

    console.log("📡 [DEBUG] getUnassignedUsers response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching unassigned users:", error)
      return { success: false, error: error.message }
    }

    return { success: true, users: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string): Promise<{
  success: boolean
  debug?: any
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] debugLocationStaff called with:", locationId)

    const { data, error } = await supabase
      .from("user_profiles")
      .select("id, email, full_name, location_ids, role, is_active")
      .order("full_name")

    console.log("📡 [DEBUG] debugLocationStaff response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error in debug query:", error)
      return { success: false, error: error.message }
    }

    const debug = {
      allUsers: data,
      assignedUsers: data?.filter((user) => user.location_ids?.includes(locationId)),
      unassignedUsers: data?.filter((user) => !user.location_ids || user.location_ids.length === 0),
    }

    return { success: true, debug }
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get available location treatments
export async function getAvailableLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: any[]
  error?: string
}> {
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
      .order("treatments(name)")

    console.log("📡 [DEBUG] getAvailableLocationTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get available location addons
export async function getAvailableLocationAddons(locationId: string): Promise<{
  success: boolean
  addons?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationAddons called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments (
          *,
          treatment_addons (
            *,
            addons (*)
          )
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    console.log("📡 [DEBUG] getAvailableLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return { success: false, error: error.message }
    }

    // Flatten addons from treatments
    const addons: any[] = []
    data?.forEach((locationTreatment) => {
      locationTreatment.treatments?.treatment_addons?.forEach((treatmentAddon: any) => {
        if (treatmentAddon.addons) {
          addons.push({
            ...treatmentAddon.addons,
            treatment_id: locationTreatment.treatment_id,
            location_price: treatmentAddon.location_price || treatmentAddon.addons.price,
          })
        }
      })
    })

    return { success: true, addons }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationAddons:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments (*)
      `)
      .eq("location_id", locationId)
      .order("treatments(name)")

    console.log("📡 [DEBUG] getLocationTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get available treatments
export async function getAvailableTreatments(): Promise<{
  success: boolean
  treatments?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called")

    const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true).order("name")

    console.log("📡 [DEBUG] getAvailableTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching available treatments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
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

    // First, deactivate all current treatments for this location
    const { error: deactivateError } = await supabase
      .from("location_treatments")
      .update({ is_active: false })
      .eq("location_id", locationId)

    if (deactivateError) {
      console.error("❌ [DEBUG] Error deactivating treatments:", deactivateError)
      return { success: false, error: deactivateError.message }
    }

    // Then, add/activate the selected treatments
    for (const treatmentId of treatmentIds) {
      const { error: upsertError } = await supabase.from("location_treatments").upsert({
        location_id: locationId,
        treatment_id: treatmentId,
        is_active: true,
        updated_at: new Date().toISOString(),
      })

      if (upsertError) {
        console.error("❌ [DEBUG] Error upserting treatment:", upsertError)
        return { success: false, error: upsertError.message }
      }
    }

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
export async function getLocationAddons(locationId: string): Promise<{
  success: boolean
  addons?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        treatment_id,
        treatments (
          treatment_addons (
            *,
            addons (*)
          )
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    console.log("📡 [DEBUG] getLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return { success: false, error: error.message }
    }

    // Flatten the addons
    const addons: any[] = []
    data?.forEach((locationTreatment) => {
      locationTreatment.treatments?.treatment_addons?.forEach((treatmentAddon: any) => {
        if (treatmentAddon.addons) {
          addons.push({
            ...treatmentAddon.addons,
            treatment_id: locationTreatment.treatment_id,
            association_id: treatmentAddon.id,
          })
        }
      })
    })

    return { success: true, addons }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationAddons:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Copy treatments to location
export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] copyTreatmentsToLocation called with:", { fromLocationId, toLocationId })

    // Get treatments from source location
    const { data: sourceTreatments, error: sourceError } = await supabase
      .from("location_treatments")
      .select("treatment_id, location_price")
      .eq("location_id", fromLocationId)
      .eq("is_active", true)

    if (sourceError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", sourceError)
      return { success: false, error: sourceError.message }
    }

    // Copy treatments to destination location
    for (const treatment of sourceTreatments || []) {
      const { error: insertError } = await supabase.from("location_treatments").upsert({
        location_id: toLocationId,
        treatment_id: treatment.treatment_id,
        location_price: treatment.location_price,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      if (insertError) {
        console.error("❌ [DEBUG] Error copying treatment:", insertError)
        return { success: false, error: insertError.message }
      }
    }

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

    // This would need to be implemented based on your addon structure
    // For now, return success
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationAddon:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location statistics
export async function getLocationStats(locationId: string): Promise<{
  success: boolean
  stats?: {
    staff_count: number
    treatment_count: number
    addon_count: number
    active_treatments: number
    active_addons: number
  }
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    // Get staff count
    const { data: staffData, error: staffError } = await supabase
      .from("user_profiles")
      .select("id")
      .contains("location_ids", [locationId])
      .eq("is_active", true)

    if (staffError) {
      console.error("❌ [DEBUG] Error fetching staff count:", staffError)
      return { success: false, error: staffError.message }
    }

    // Get treatment count
    const { data: treatmentData, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("id, is_active")
      .eq("location_id", locationId)

    if (treatmentError) {
      console.error("❌ [DEBUG] Error fetching treatment count:", treatmentError)
      return { success: false, error: treatmentError.message }
    }

    // Get addon count (from treatments associated with this location)
    const { data: addonData, error: addonError } = await supabase
      .from("location_treatments")
      .select(`
        treatments (
          treatment_addons (
            id,
            is_active
          )
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (addonError) {
      console.error("❌ [DEBUG] Error fetching addon count:", addonError)
      return { success: false, error: addonError.message }
    }

    // Count addons from all treatments
    let totalAddons = 0
    let activeAddons = 0
    addonData?.forEach((locationTreatment: any) => {
      locationTreatment.treatments?.treatment_addons?.forEach((addon: any) => {
        totalAddons++
        if (addon.is_active) {
          activeAddons++
        }
      })
    })

    const stats = {
      staff_count: staffData?.length || 0,
      treatment_count: treatmentData?.length || 0,
      addon_count: totalAddons,
      active_treatments: treatmentData?.filter((t) => t.is_active).length || 0,
      active_addons: activeAddons,
    }

    console.log("✅ [DEBUG] Location stats:", stats)
    return { success: true, stats }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
