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
  timezone?: string
  created_at: string
  updated_at?: string
}

export interface LocationWithStats extends Location {
  user_count: number
  treatment_count: number
  active_staff: number
  active_treatments: number
  active_addons: number
  total_staff: number
  total_treatments: number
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
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  is_active: boolean
  price_adjustment: number
  price: number | null
  duration_minutes: number | null
  treatments?: Treatment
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
  timezone?: string
  is_active?: boolean
}

export interface StaffMember {
  id: string
  user_id: string
  first_name: string
  last_name: string
  email: string
  role: string
  is_active: boolean
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  location_ids: string[]
}

export interface LocationTreatmentUpdate {
  treatment_id: string
  is_available: boolean
  is_active: boolean
  price_adjustment?: number
  price?: number | null
  duration_minutes?: number | null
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
export async function getLocationStaff(locationId: string): Promise<UserProfile[]> {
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
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
    throw error
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<UserProfile[]> {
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
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    throw error
  }
}

// Get location treatments - using your existing table structure
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments (
          *,
          category:treatment_categories (*)
        )
      `)
      .eq("location_id", locationId)
      .order("treatments(name)")

    console.log("📡 [DEBUG] getLocationTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatments:", error)
    throw error
  }
}

// Get available treatments
export async function getAvailableTreatments(): Promise<Treatment[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called")

    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories (*)
      `)
      .eq("is_active", true)
      .order("name")

    console.log("📡 [DEBUG] getAvailableTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching available treatments:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableTreatments:", error)
    throw error
  }
}

// Update location treatments - using your existing table structure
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
        is_available: update.is_available,
        is_active: update.is_active,
        price_adjustment: update.price_adjustment || 0,
        price: update.price,
        duration_minutes: update.duration_minutes,
        updated_at: new Date().toISOString(),
      })

      if (error) {
        console.error("❌ [DEBUG] Error updating location treatment:", error)
        return { success: false, error: error.message }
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
      .select("treatment_id, price_adjustment, price, duration_minutes, is_available, is_active")
      .eq("location_id", fromLocationId)
      .eq("is_available", true)

    if (sourceError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", sourceError)
      return { success: false, error: sourceError.message }
    }

    // Copy treatments to destination location
    for (const treatment of sourceTreatments || []) {
      const { error: insertError } = await supabase.from("location_treatments").upsert({
        location_id: toLocationId,
        treatment_id: treatment.treatment_id,
        price_adjustment: treatment.price_adjustment,
        price: treatment.price,
        duration_minutes: treatment.duration_minutes,
        is_available: treatment.is_available,
        is_active: treatment.is_active,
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

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationTreatment:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location addons - Since addons are associated with treatments, we get them through location_treatments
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
      .eq("is_available", true)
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

// Get location statistics for a specific location
export async function getLocationStats(locationId: string): Promise<{
  totalTreatments: number
  activeTreatments: number
  inactiveTreatments: number
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    // Get treatment count from your existing location_treatments table
    const { data: treatmentData, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("id, is_available, is_active")
      .eq("location_id", locationId)

    if (treatmentError) {
      console.error("❌ [DEBUG] Error fetching treatment count:", treatmentError)
      throw new Error(treatmentError.message)
    }

    const stats = {
      totalTreatments: treatmentData?.length || 0,
      activeTreatments: treatmentData?.filter((t) => t.is_available && t.is_active).length || 0,
      inactiveTreatments: treatmentData?.filter((t) => !t.is_available || !t.is_active).length || 0,
    }

    console.log("✅ [DEBUG] Location stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    throw error
  }
}

// Get comprehensive stats for all locations (for dashboard)
export async function getAllLocationStats(): Promise<LocationWithStats[]> {
  try {
    console.log("🔍 [DEBUG] getAllLocationStats called")

    // Get all locations
    const { data: locations, error: locationsError } = await supabase
      .from("locations")
      .select("*")
      .eq("is_active", true)
      .order("name")

    if (locationsError) {
      console.error("❌ [DEBUG] Error fetching locations:", locationsError)
      throw new Error(locationsError.message)
    }

    const locationStats: LocationWithStats[] = []

    for (const location of locations || []) {
      try {
        // Get staff count for this location
        const { data: staffData, error: staffError } = await supabase
          .from("user_profiles")
          .select("id, is_active")
          .contains("location_ids", [location.id])

        const totalStaff = staffData?.length || 0
        const activeStaff = staffData?.filter((s) => s.is_active).length || 0

        // Get treatment count for this location
        const { data: treatmentData, error: treatmentError } = await supabase
          .from("location_treatments")
          .select("id, is_available, is_active")
          .eq("location_id", location.id)

        const totalTreatments = treatmentData?.length || 0
        const activeTreatments = treatmentData?.filter((t) => t.is_available && t.is_active).length || 0

        // Get addon count through treatments
        const { data: addonData, error: addonError } = await supabase
          .from("location_treatments")
          .select(`
            treatments (
              treatment_addons (
                addons (id, is_active)
              )
            )
          `)
          .eq("location_id", location.id)
          .eq("is_available", true)
          .eq("is_active", true)

        let totalAddons = 0
        let activeAddons = 0

        addonData?.forEach((lt) => {
          lt.treatments?.treatment_addons?.forEach((ta: any) => {
            if (ta.addons) {
              totalAddons++
              if (ta.addons.is_active) {
                activeAddons++
              }
            }
          })
        })

        locationStats.push({
          ...location,
          user_count: totalStaff,
          treatment_count: totalTreatments,
          active_staff: activeStaff,
          active_treatments: activeTreatments,
          active_addons: activeAddons,
          total_staff: totalStaff,
          total_treatments: totalTreatments,
        })
      } catch (locationError) {
        console.error(`❌ [DEBUG] Error processing location ${location.id}:`, locationError)
        // Add location with zero stats if there's an error
        locationStats.push({
          ...location,
          user_count: 0,
          treatment_count: 0,
          active_staff: 0,
          active_treatments: 0,
          active_addons: 0,
          total_staff: 0,
          total_treatments: 0,
        })
      }
    }

    console.log("✅ [DEBUG] All location stats:", locationStats.length)
    return locationStats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllLocationStats:", error)
    throw error
  }
}

// Get available location treatments (active and available only)
export async function getAvailableLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationTreatments called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments (
          *,
          category:treatment_categories (*)
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)
      .eq("is_active", true)
      .order("treatments(name)")

    console.log("📡 [DEBUG] getAvailableLocationTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching available location treatments:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationTreatments:", error)
    throw error
  }
}

// Get available location addons (through active treatments)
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
        treatment_id,
        treatments (
          treatment_addons (
            *,
            addons (*)
          )
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)
      .eq("is_active", true)

    console.log("📡 [DEBUG] getAvailableLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching available location addons:", error)
      return { success: false, error: error.message }
    }

    // Flatten the addons from active treatments
    const addons: any[] = []
    data?.forEach((locationTreatment) => {
      locationTreatment.treatments?.treatment_addons?.forEach((treatmentAddon: any) => {
        if (treatmentAddon.addons && treatmentAddon.addons.is_active) {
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
    console.error("❌ [DEBUG] Error in getAvailableLocationAddons:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Debug location staff assignments
export async function debugLocationStaff(locationId: string): Promise<{
  success: boolean
  debug?: any
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] debugLocationStaff called with:", locationId)

    // Get all users and their location assignments
    const { data: allUsers, error: usersError } = await supabase
      .from("user_profiles")
      .select("id, email, full_name, role, is_active, location_ids")
      .order("full_name")

    if (usersError) {
      console.error("❌ [DEBUG] Error fetching all users:", usersError)
      return { success: false, error: usersError.message }
    }

    // Get location info
    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    if (locationError) {
      console.error("❌ [DEBUG] Error fetching location:", locationError)
      return { success: false, error: locationError.message }
    }

    const assignedUsers = allUsers?.filter((user) => user.location_ids && user.location_ids.includes(locationId)) || []

    const unassignedUsers =
      allUsers?.filter(
        (user) => !user.location_ids || user.location_ids.length === 0 || !user.location_ids.includes(locationId),
      ) || []

    const debug = {
      location,
      totalUsers: allUsers?.length || 0,
      assignedUsers: assignedUsers.length,
      unassignedUsers: unassignedUsers.length,
      assignedUsersList: assignedUsers,
      unassignedUsersList: unassignedUsers,
    }

    console.log("📊 [DEBUG] Location staff debug:", debug)
    return { success: true, debug }
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update location addon (placeholder - addons are managed through treatments)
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

    // Since addons are managed through treatment_addons table and location_treatments,
    // we don't have a direct location_addons table. This function is a placeholder
    // for future addon-specific location customizations if needed.

    console.log("ℹ️ [DEBUG] Addon updates are managed through treatment associations")

    return {
      success: true,
      error: "Addon updates are managed through treatment associations. Use updateLocationTreatments instead.",
    }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationAddon:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
