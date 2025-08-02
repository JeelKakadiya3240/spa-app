import { createServiceRoleClient } from "@/lib/supabase"

const supabase = createServiceRoleClient()

export interface Location {
  id: string
  name: string
  slug: string
  address?: string
  city: string
  state: string
  zip_code?: string
  phone?: string
  email?: string
  timezone?: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface CreateLocationData {
  name: string
  slug: string
  address?: string
  city: string
  state: string
  zip_code?: string
  phone?: string
  email?: string
  timezone?: string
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
  timezone?: string
  is_active?: boolean
}

export interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  category?: {
    id: string
    name: string
    color: string
  }
  is_active: boolean
}

export interface TreatmentAddon {
  id: string
  name: string
  description?: string
  base_price: number
  category?: string
  is_active: boolean
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  price_adjustment: number
  price?: number | null
  duration_minutes?: number | null
  treatment?: Treatment
  treatments?: Treatment
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_available: boolean
  price_adjustment: number
  treatment_addons?: TreatmentAddon
}

export interface LocationTreatmentUpdate {
  treatment_id: string
  is_active: boolean
  price_adjustment: number
  price: number | null
  duration_minutes: number | null
}

export interface LocationTreatmentPriceHistory {
  id: string
  location_treatment_id: string
  change_type: string
  old_price?: number
  new_price?: number
  old_price_adjustment?: number
  new_price_adjustment?: number
  old_duration_minutes?: number
  new_duration_minutes?: number
  reason?: string
  changed_at: string
  changed_by?: string
  user_profile?: {
    full_name: string
  }
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
}

export interface CopyTreatmentsSettings {
  copy_pricing: boolean
  copy_duration: boolean
  copy_status: boolean
  overwrite_existing: boolean
}

export interface CopyTreatmentsBetweenLocationsParams {
  from_location_id: string
  to_location_id: string
  copy_settings: CopyTreatmentsSettings
}

// Get all locations
export async function getLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocations called")

    const { data, error } = await supabase.from("locations").select("*").order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching locations:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Locations fetched successfully:", data?.length)
    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get all locations (alias for compatibility)
export async function getAllLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  return getLocations()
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

    if (error) {
      console.error("❌ [DEBUG] Error fetching active locations:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Active locations fetched successfully:", data?.length)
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

    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        console.log("ℹ️ Location not found")
        return { success: false, error: "Location not found" }
      }
      console.error("❌ [DEBUG] Error fetching location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location fetched successfully")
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
export async function getLocationBySlug(slug: string) {
  try {
    // First try to find by slug
    let { data: location, error } = await supabase
      .from("locations")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .single()

    // If no slug match, try to find by ID (for backward compatibility)
    if (error && error.code === "PGRST116") {
      const { data: locationById, error: idError } = await supabase
        .from("locations")
        .select("*")
        .eq("id", slug)
        .eq("is_active", true)
        .single()

      if (idError) {
        return { success: false, error: "Location not found", location: null }
      }

      location = locationById
    } else if (error) {
      return { success: false, error: error.message, location: null }
    }

    return { success: true, location, error: null }
  } catch (error) {
    console.error("Error fetching location:", error)
    return { success: false, error: "Failed to fetch location", location: null }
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
        is_active: locationData.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("❌ [DEBUG] Error creating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location created successfully")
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

    if (error) {
      console.error("❌ [DEBUG] Error updating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location updated successfully")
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

// Search locations
export async function searchLocations(query: string): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] searchLocations called with:", query)

    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .or(`name.ilike.%${query}%,city.ilike.%${query}%,state.ilike.%${query}%`)
      .order("name")

    if (error) {
      console.error("❌ [DEBUG] Error searching locations:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Locations searched successfully:", data?.length)
    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in searchLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get locations by state
export async function getLocationsByState(state: string): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationsByState called with:", state)

    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .eq("state", state)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching locations by state:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Locations by state fetched successfully:", data?.length)
    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationsByState:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location statistics
export async function getLocationStats(): Promise<{
  total: number
  active: number
  inactive: number
  byState: Record<string, number>
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called")

    const { data, error } = await supabase.from("locations").select("state, is_active")

    if (error) {
      console.error("❌ [DEBUG] Error fetching location stats:", error)
      return { total: 0, active: 0, inactive: 0, byState: {} }
    }

    const total = data?.length || 0
    const active = data?.filter((location) => location.is_active).length || 0
    const inactive = total - active

    const byState: Record<string, number> = {}
    data?.forEach((location) => {
      byState[location.state] = (byState[location.state] || 0) + 1
    })

    const stats = { total, active, inactive, byState }
    console.log("✅ [DEBUG] Location stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return { total: 0, active: 0, inactive: 0, byState: {} }
  }
}

// Get all location stats (alias)
export async function getAllLocationStats() {
  return getLocationStats()
}

// Check if slug is available
export async function isSlugAvailable(
  slug: string,
  excludeId?: string,
): Promise<{
  success: boolean
  available?: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] isSlugAvailable called with:", { slug, excludeId })

    let query = supabase.from("locations").select("id").eq("slug", slug)

    if (excludeId) {
      query = query.neq("id", excludeId)
    }

    const { data, error } = await query

    if (error) {
      console.error("❌ [DEBUG] Error checking slug availability:", error)
      return { success: false, error: error.message }
    }

    const available = !data || data.length === 0
    console.log("✅ [DEBUG] Slug availability checked:", available)
    return { success: true, available }
  } catch (error) {
    console.error("❌ [DEBUG] Error in isSlugAvailable:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatment:treatments(
          id,
          name,
          description,
          base_price,
          duration,
          is_active,
          category:treatment_categories(
            id,
            name,
            color
          )
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return []
    }

    console.log("✅ [DEBUG] Location treatments fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatments:", error)
    return []
  }
}

// Get available location treatments (alias)
export async function getAvailableLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  return getLocationTreatments(locationId)
}

// Get available treatments for a location
export async function getAvailableTreatments(locationId: string): Promise<Treatment[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called with:", locationId)

    // Get all treatments that are NOT already configured for this location
    const { data: existingTreatments } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)

    const existingTreatmentIds = existingTreatments?.map((lt) => lt.treatment_id) || []

    let query = supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        base_price,
        duration,
        is_active,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .eq("is_active", true)

    if (existingTreatmentIds.length > 0) {
      query = query.not("id", "in", `(${existingTreatmentIds.join(",")})`)
    }

    const { data, error } = await query.order("name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching available treatments:", error)
      return []
    }

    console.log("✅ [DEBUG] Available treatments fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableTreatments:", error)
    return []
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<LocationAddon[]> {
  try {
    console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)

    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        treatment_addons(
          id,
          name,
          description,
          base_price,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return []
    }

    console.log("✅ [DEBUG] Location addons fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationAddons:", error)
    return []
  }
}

// Get available location addons (alias)
export async function getAvailableLocationAddons(locationId: string): Promise<LocationAddon[]> {
  return getLocationAddons(locationId)
}

// Update location treatments
export async function updateLocationTreatments(
  locationId: string,
  updates: LocationTreatmentUpdate[],
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatments called with:", { locationId, updates })

    for (const update of updates) {
      const { error } = await supabase.from("location_treatments").upsert({
        location_id: locationId,
        treatment_id: update.treatment_id,
        is_active: update.is_active,
        price_adjustment: update.price_adjustment,
        price: update.price,
        duration_minutes: update.duration_minutes,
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

// Update single location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: Partial<LocationTreatmentUpdate>,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatment called with:", { locationId, treatmentId, updates })

    const { error } = await supabase.from("location_treatments").upsert({
      location_id: locationId,
      treatment_id: treatmentId,
      ...updates,
      updated_at: new Date().toISOString(),
    })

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

// Add treatment to location
export async function addTreatmentToLocation(
  locationId: string,
  treatmentId: string,
  settings: Partial<LocationTreatmentUpdate>,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] addTreatmentToLocation called with:", { locationId, treatmentId, settings })

    const { error } = await supabase.from("location_treatments").insert({
      location_id: locationId,
      treatment_id: treatmentId,
      is_active: settings.is_active ?? false,
      price_adjustment: settings.price_adjustment ?? 0,
      price: settings.price ?? null,
      duration_minutes: settings.duration_minutes ?? null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    if (error) {
      console.error("❌ [DEBUG] Error adding treatment to location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Treatment added to location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in addTreatmentToLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Remove treatment from location
export async function removeTreatmentFromLocation(
  locationId: string,
  treatmentId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] removeTreatmentFromLocation called with:", { locationId, treatmentId })

    const { error } = await supabase
      .from("location_treatments")
      .delete()
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("❌ [DEBUG] Error removing treatment from location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Treatment removed from location successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in removeTreatmentFromLocation:", error)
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
  updates: { is_available: boolean; price_adjustment?: number },
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationAddon called with:", { locationId, addonId, updates })

    const { error } = await supabase.from("location_addons").upsert({
      location_id: locationId,
      addon_id: addonId,
      ...updates,
      updated_at: new Date().toISOString(),
    })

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

// Get location staff
export async function getLocationStaff(locationId: string): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getLocationStaff called with:", locationId)

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("location_id", locationId)
      .order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return []
    }

    console.log("✅ [DEBUG] Location staff fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
    return []
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string) {
  return getLocationStaff(locationId)
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUnassignedUsers called")

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .is("location_id", null)
      .eq("is_active", true)
      .order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching unassigned users:", error)
      return []
    }

    console.log("✅ [DEBUG] Unassigned users fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    return []
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] assignUserToLocation called with:", { userId, locationId })

    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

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
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] removeUserFromLocation called with:", { userId, locationId })

    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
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

// Get location treatment price history
export async function getLocationTreatmentPriceHistory(locationId: string): Promise<LocationTreatmentPriceHistory[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatmentPriceHistory called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatment_price_history")
      .select(`
        *,
        user_profile:user_profiles(
          full_name
        )
      `)
      .eq("location_id", locationId)
      .order("changed_at", { ascending: false })

    if (error) {
      console.error("❌ [DEBUG] Error fetching price history:", error)
      return []
    }

    console.log("✅ [DEBUG] Price history fetched:", data?.length)
    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatmentPriceHistory:", error)
    return []
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations(
  params: CopyTreatmentsBetweenLocationsParams,
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  try {
    console.log("🔍 [DEBUG] copyTreatmentsBetweenLocations called with:", params)

    // Get treatments from source location
    const { data: sourceTreatments, error: fetchError } = await supabase
      .from("location_treatments")
      .select("*")
      .eq("location_id", params.from_location_id)
      .eq("is_active", true)

    if (fetchError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", fetchError)
      return { success: false, error: fetchError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { success: true, copied_count: 0 }
    }

    // Copy treatments to destination location
    const treatmentsToCopy = sourceTreatments.map((treatment) => ({
      location_id: params.to_location_id,
      treatment_id: treatment.treatment_id,
      is_active: params.copy_settings.copy_status ? treatment.is_active : false,
      price_adjustment: params.copy_settings.copy_pricing ? treatment.price_adjustment : 0,
      price: params.copy_settings.copy_pricing ? treatment.price : null,
      duration_minutes: params.copy_settings.copy_duration ? treatment.duration_minutes : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    const { error: insertError } = await supabase.from("location_treatments").upsert(treatmentsToCopy, {
      onConflict: "location_id,treatment_id",
      ignoreDuplicates: !params.copy_settings.overwrite_existing,
    })

    if (insertError) {
      console.error("❌ [DEBUG] Error copying treatments:", insertError)
      return { success: false, error: insertError.message }
    }

    console.log("✅ [DEBUG] Treatments copied successfully:", treatmentsToCopy.length)
    return { success: true, copied_count: treatmentsToCopy.length }
  } catch (error) {
    console.error("❌ [DEBUG] Error in copyTreatmentsBetweenLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Copy treatments to location (alias)
export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  return copyTreatmentsBetweenLocations({
    from_location_id: fromLocationId,
    to_location_id: toLocationId,
    copy_settings: {
      copy_pricing: true,
      copy_duration: true,
      copy_status: false,
      overwrite_existing: false,
    },
  })
}

// Calculate final price for a treatment at a location
export function calculateFinalPrice(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.price !== null && locationTreatment.price !== undefined) {
    return locationTreatment.price
  }
  return treatment.base_price + (locationTreatment.price_adjustment || 0)
}

// Calculate final duration for a treatment at a location
export function calculateFinalDuration(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.duration_minutes !== null && locationTreatment.duration_minutes !== undefined) {
    return locationTreatment.duration_minutes
  }
  return treatment.duration
}

// Get all active locations (alias)
export async function getAllActiveLocations() {
  try {
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching locations:", error)
      return {
        success: false,
        error: error.message,
        locations: [],
      }
    }

    return {
      success: true,
      locations: data || [],
      error: null,
    }
  } catch (error) {
    console.error("Unexpected error fetching locations:", error)
    return {
      success: false,
      error: "An unexpected error occurred",
      locations: [],
    }
  }
}

// Get location rooms
export async function getLocationRooms(locationId: string) {
  try {
    const { data, error } = await supabase
      .from("rooms")
      .select(`
        *,
        room_types (
          id,
          name,
          color,
          icon,
          description
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching location rooms:", error)
      return {
        success: false,
        error: error.message,
        rooms: [],
      }
    }

    return {
      success: true,
      rooms: data || [],
      error: null,
    }
  } catch (error) {
    console.error("Unexpected error fetching location rooms:", error)
    return {
      success: false,
      error: "An unexpected error occurred",
      rooms: [],
    }
  }
}

// Get location equipment
export async function getLocationEquipment(locationId: string) {
  try {
    const { data, error } = await supabase
      .from("equipment_inventory")
      .select(`
        *,
        equipment (
          id,
          name,
          description,
          is_portable,
          requires_booking
        )
      `)
      .eq("location_id", locationId)
      .gt("quantity_available", 0)

    if (error) {
      console.error("Error fetching location equipment:", error)
      return {
        success: false,
        error: error.message,
        equipment: [],
      }
    }

    return {
      success: true,
      equipment: data || [],
      error: null,
    }
  } catch (error) {
    console.error("Unexpected error fetching location equipment:", error)
    return {
      success: false,
      error: "An unexpected error occurred",
      equipment: [],
    }
  }
}
