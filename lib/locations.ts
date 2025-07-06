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
  slug: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  custom_price?: number
  custom_duration?: number
  created_at: string
  updated_at?: string
  treatment?: {
    id: string
    name: string
    description?: string
    base_price: number
    duration: number
    category: string
  }
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_active: boolean
  custom_price?: number
  created_at: string
  updated_at?: string
  addon?: {
    id: string
    name: string
    description?: string
    base_price: number
    category: string
  }
}

export interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  category: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface Addon {
  id: string
  name: string
  description?: string
  base_price: number
  category: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface UserWithAssignments {
  id: string
  email: string
  first_name?: string
  last_name?: string
  full_name?: string
  role: string
  is_active: boolean
  locations: Location[]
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

    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    console.log("📡 [DEBUG] getLocationById response:", { location: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location:", error)
      return { success: false, error: error.message }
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

    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

    console.log("📡 [DEBUG] getLocationBySlug response:", { location: data?.id, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location by slug:", error)
      return { success: false, error: error.message }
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
  updates: Partial<Location>,
): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocation called")
    console.log("🆔 [DEBUG] Location ID:", id)
    console.log("📝 [DEBUG] Update data:", JSON.stringify(updates, null, 2))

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
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] deleteLocation error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<{
  success: boolean
  users?: UserWithAssignments[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllUsersWithAssignments called")

    const { data, error } = await supabase
      .from("user_profiles")
      .select(`
        id,
        email,
        first_name,
        last_name,
        full_name,
        role,
        is_active,
        location_ids
      `)
      .order("full_name")

    console.log("📡 [DEBUG] getAllUsersWithAssignments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching users with assignments:", error)
      return { success: false, error: error.message }
    }

    // Get all locations for mapping
    const { data: locations } = await supabase.from("locations").select("*").eq("is_active", true)

    const locationMap = new Map(locations?.map((loc) => [loc.id, loc]) || [])

    const usersWithAssignments: UserWithAssignments[] = (data || []).map((user) => ({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
      locations: (user.location_ids || []).map((locationId: string) => locationMap.get(locationId)).filter(Boolean),
    }))

    return { success: true, users: usersWithAssignments }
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

    const currentLocationIds = user.location_ids || []

    // Add location if not already assigned
    if (!currentLocationIds.includes(locationId)) {
      const updatedLocationIds = [...currentLocationIds, locationId]

      const { error } = await supabase
        .from("user_profiles")
        .update({
          location_ids: updatedLocationIds,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)

      if (error) {
        console.error("❌ [DEBUG] Error assigning user to location:", error)
        return { success: false, error: error.message }
      }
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

    const currentLocationIds = user.location_ids || []

    // Remove location if assigned
    if (currentLocationIds.includes(locationId)) {
      const updatedLocationIds = currentLocationIds.filter((id: string) => id !== locationId)

      const { error } = await supabase
        .from("user_profiles")
        .update({
          location_ids: updatedLocationIds,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)

      if (error) {
        console.error("❌ [DEBUG] Error removing user from location:", error)
        return { success: false, error: error.message }
      }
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
export async function getLocationStaff(locationId: string): Promise<{
  success: boolean
  staff?: UserWithAssignments[]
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

    // Get location details
    const { data: location } = await supabase.from("locations").select("*").eq("id", locationId).single()

    const staff: UserWithAssignments[] = (data || []).map((user) => ({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
      locations: location ? [location] : [],
    }))

    return { success: true, staff }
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
  users?: UserWithAssignments[]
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

    const users: UserWithAssignments[] = (data || []).map((user) => ({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
      locations: [],
    }))

    return { success: true, users }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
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
      .select("id, email, full_name, location_ids, role, is_active")

    if (usersError) {
      console.error("❌ [DEBUG] Error fetching users for debug:", usersError)
      return { success: false, error: usersError.message }
    }

    // Get location details
    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    if (locationError) {
      console.error("❌ [DEBUG] Error fetching location for debug:", locationError)
      return { success: false, error: locationError.message }
    }

    const debug = {
      location,
      totalUsers: allUsers?.length || 0,
      usersWithLocationIds: allUsers?.filter((u) => u.location_ids && u.location_ids.length > 0) || [],
      usersAssignedToThisLocation: allUsers?.filter((u) => u.location_ids && u.location_ids.includes(locationId)) || [],
      activeUsersAssignedToThisLocation:
        allUsers?.filter((u) => u.is_active && u.location_ids && u.location_ids.includes(locationId)) || [],
    }

    console.log("🔍 [DEBUG] Location staff debug info:", debug)
    return { success: true, debug }
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get available treatments for location
export async function getAvailableLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: Treatment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationTreatments called with:", locationId)

    const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true).order("name")

    console.log("📡 [DEBUG] getAvailableLocationTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching available treatments:", error)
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

// Get available addons for location
export async function getAvailableLocationAddons(locationId: string): Promise<{
  success: boolean
  addons?: Addon[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationAddons called with:", locationId)

    const { data, error } = await supabase.from("treatment_addons").select("*").eq("is_active", true).order("name")

    console.log("📡 [DEBUG] getAvailableLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching available addons:", error)
      return { success: false, error: error.message }
    }

    return { success: true, addons: data || [] }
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
  treatments?: LocationTreatment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatment:treatments (
          id,
          name,
          description,
          base_price,
          duration,
          category
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("created_at")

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

// Get location addons
export async function getLocationAddons(locationId: string): Promise<{
  success: boolean
  addons?: LocationAddon[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)

    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        addon:treatment_addons (
          id,
          name,
          description,
          base_price,
          category
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("created_at")

    console.log("📡 [DEBUG] getLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      return { success: false, error: error.message }
    }

    return { success: true, addons: data || [] }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationAddons:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get available treatments (not assigned to location)
export async function getAvailableTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: Treatment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called with:", locationId)

    // Get all treatments
    const { data: allTreatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select("*")
      .eq("is_active", true)

    if (treatmentsError) {
      console.error("❌ [DEBUG] Error fetching all treatments:", treatmentsError)
      return { success: false, error: treatmentsError.message }
    }

    // Get assigned treatments for this location
    const { data: assignedTreatments, error: assignedError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (assignedError) {
      console.error("❌ [DEBUG] Error fetching assigned treatments:", assignedError)
      return { success: false, error: assignedError.message }
    }

    const assignedIds = new Set(assignedTreatments?.map((t) => t.treatment_id) || [])
    const availableTreatments = allTreatments?.filter((t) => !assignedIds.has(t.id)) || []

    console.log("📡 [DEBUG] getAvailableTreatments response:", { count: availableTreatments.length })

    return { success: true, treatments: availableTreatments }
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
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("location_id", locationId)

    if (deactivateError) {
      console.error("❌ [DEBUG] Error deactivating treatments:", deactivateError)
      return { success: false, error: deactivateError.message }
    }

    // Then, add/reactivate the selected treatments
    for (const treatmentId of treatmentIds) {
      // Check if association already exists
      const { data: existing, error: checkError } = await supabase
        .from("location_treatments")
        .select("id")
        .eq("location_id", locationId)
        .eq("treatment_id", treatmentId)
        .single()

      if (checkError && checkError.code !== "PGRST116") {
        console.error("❌ [DEBUG] Error checking existing treatment:", checkError)
        continue
      }

      if (existing) {
        // Reactivate existing
        const { error: updateError } = await supabase
          .from("location_treatments")
          .update({ is_active: true, updated_at: new Date().toISOString() })
          .eq("id", existing.id)

        if (updateError) {
          console.error("❌ [DEBUG] Error reactivating treatment:", updateError)
        }
      } else {
        // Create new association
        const { error: insertError } = await supabase.from("location_treatments").insert({
          location_id: locationId,
          treatment_id: treatmentId,
          is_active: true,
          created_at: new Date().toISOString(),
        })

        if (insertError) {
          console.error("❌ [DEBUG] Error creating treatment association:", insertError)
        }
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

// Update location treatment
export async function updateLocationTreatment(
  locationTreatmentId: string,
  updates: {
    custom_price?: number
    custom_duration?: number
    is_active?: boolean
  },
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatment called with:", { locationTreatmentId, updates })

    const { error } = await supabase
      .from("location_treatments")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationTreatmentId)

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
  locationAddonId: string,
  updates: {
    custom_price?: number
    is_active?: boolean
  },
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationAddon called with:", { locationAddonId, updates })

    const { error } = await supabase
      .from("location_addons")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationAddonId)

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
      .select("treatment_id, custom_price, custom_duration")
      .eq("location_id", fromLocationId)
      .eq("is_active", true)

    if (sourceError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", sourceError)
      return { success: false, error: sourceError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { success: true } // Nothing to copy
    }

    // Insert treatments to destination location
    const treatmentsToInsert = sourceTreatments.map((treatment) => ({
      location_id: toLocationId,
      treatment_id: treatment.treatment_id,
      custom_price: treatment.custom_price,
      custom_duration: treatment.custom_duration,
      is_active: true,
      created_at: new Date().toISOString(),
    }))

    const { error: insertError } = await supabase.from("location_treatments").insert(treatmentsToInsert)

    if (insertError) {
      console.error("❌ [DEBUG] Error copying treatments:", insertError)
      return { success: false, error: insertError.message }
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

// Get location statistics
export async function getLocationStats(locationId: string): Promise<{
  success: boolean
  stats?: {
    totalTreatments: number
    activeTreatments: number
    totalAddons: number
    activeAddons: number
    totalStaff: number
    activeStaff: number
  }
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    // Get treatment stats
    const { data: treatments, error: treatmentsError } = await supabase
      .from("location_treatments")
      .select("is_active")
      .eq("location_id", locationId)

    if (treatmentsError) {
      console.error("❌ [DEBUG] Error fetching treatment stats:", treatmentsError)
      return { success: false, error: treatmentsError.message }
    }

    // Get addon stats
    const { data: addons, error: addonsError } = await supabase
      .from("location_addons")
      .select("is_active")
      .eq("location_id", locationId)

    if (addonsError) {
      console.error("❌ [DEBUG] Error fetching addon stats:", addonsError)
      return { success: false, error: addonsError.message }
    }

    // Get staff stats
    const { data: staff, error: staffError } = await supabase
      .from("user_profiles")
      .select("is_active")
      .contains("location_ids", [locationId])

    if (staffError) {
      console.error("❌ [DEBUG] Error fetching staff stats:", staffError)
      return { success: false, error: staffError.message }
    }

    const stats = {
      totalTreatments: treatments?.length || 0,
      activeTreatments: treatments?.filter((t) => t.is_active).length || 0,
      totalAddons: addons?.length || 0,
      activeAddons: addons?.filter((a) => a.is_active).length || 0,
      totalStaff: staff?.length || 0,
      activeStaff: staff?.filter((s) => s.is_active).length || 0,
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
