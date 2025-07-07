import { supabase } from "./supabase"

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
  total_staff: number
  total_treatments: number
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
  is_active: boolean
  price_adjustment: number
  price: number | null
  duration_minutes: number | null
  created_at: string
  updated_at: string
  treatments?: Treatment
}

export interface LocationTreatmentPriceHistory {
  id: string
  location_id: string
  treatment_id: string
  old_price: number | null
  new_price: number | null
  old_price_adjustment: number
  new_price_adjustment: number
  old_duration_minutes: number | null
  new_duration_minutes: number | null
  change_type:
    | "price_update"
    | "adjustment_update"
    | "duration_update"
    | "activation"
    | "deactivation"
    | "initial_setup"
  changed_by: string
  changed_at: string
  reason?: string
  user_profile?: {
    full_name: string
    email: string
  }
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
  is_active: boolean
  price_adjustment?: number
  price?: number | null
  duration_minutes?: number | null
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

export interface CopyTreatmentsOptions {
  from_location_id: string
  to_location_id: string
  copy_settings: {
    copy_pricing: boolean
    copy_duration: boolean
    copy_status: boolean
    overwrite_existing: boolean
  }
  selected_treatments?: string[]
}

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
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

    // Validate UUID format
    if (!isValidUUID(id)) {
      return { success: false, error: "Invalid location ID format" }
    }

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

    // Validate UUID format
    if (!isValidUUID(id)) {
      return { success: false, error: "Invalid location ID format" }
    }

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

    // Validate UUID format
    if (!isValidUUID(id)) {
      return { success: false, error: "Invalid location ID format" }
    }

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

    // Validate UUID formats
    if (!isValidUUID(userId) || !isValidUUID(locationId)) {
      return { success: false, error: "Invalid user ID or location ID format" }
    }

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

    // Validate UUID formats
    if (!isValidUUID(userId) || !isValidUUID(locationId)) {
      return { success: false, error: "Invalid user ID or location ID format" }
    }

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

    // Validate UUID format
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // Get all active users and filter client-side for now (simpler approach)
    const { data, error } = await supabase.from("user_profiles").select("*").eq("is_active", true).order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching users:", error)
      throw new Error(error.message)
    }

    // Filter users who have this location in their location_ids array
    const filteredUsers = (data || []).filter((user) => {
      if (!user.location_ids || !Array.isArray(user.location_ids)) {
        return false
      }
      return user.location_ids.includes(locationId)
    })

    console.log("📡 [DEBUG] getLocationStaff response:", {
      totalUsers: data?.length,
      filteredUsers: filteredUsers.length,
    })

    return filteredUsers
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
    throw error
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUnassignedUsers called")

    const { data, error } = await supabase.from("user_profiles").select("*").eq("is_active", true).order("full_name")

    if (error) {
      console.error("❌ [DEBUG] Error fetching users:", error)
      throw new Error(error.message)
    }

    // Filter users who have no location assignments
    const unassignedUsers = (data || []).filter((user) => {
      return !user.location_ids || !Array.isArray(user.location_ids) || user.location_ids.length === 0
    })

    console.log("📡 [DEBUG] getUnassignedUsers response:", {
      totalUsers: data?.length,
      unassignedUsers: unassignedUsers.length,
    })

    return unassignedUsers
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    throw error
  }
}

// Get location treatments - with proper error handling
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    // Validate UUID format
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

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
      .order("created_at", { ascending: false })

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

// Get available treatments (not yet added to location)
export async function getAvailableTreatments(locationId?: string): Promise<Treatment[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called with locationId:", locationId)

    let query = supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories (*)
      `)
      .eq("is_active", true)

    // If locationId provided, exclude treatments already configured for this location
    if (locationId) {
      // Validate UUID format
      if (!isValidUUID(locationId)) {
        throw new Error("Invalid location ID format")
      }

      const { data: existingTreatments } = await supabase
        .from("location_treatments")
        .select("treatment_id")
        .eq("location_id", locationId)

      const existingIds = existingTreatments?.map((lt) => lt.treatment_id) || []

      // Replace this problematic section:
      // if (existingIds.length > 0) {
      //   query = query.not("id", "in", `(${existingIds.map((id) => `'${id}'`).join(",")})`)
      // }

      // With this corrected version:
      if (existingIds.length > 0) {
        query = query.not("id", "in", existingIds)
      }
    }

    const { data, error } = await query.order("name")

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

// Add treatment to location
export async function addTreatmentToLocation(
  locationId: string,
  treatmentId: string,
  config: {
    is_active?: boolean
    price_adjustment?: number
    price?: number | null
    duration_minutes?: number | null
  } = {},
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] addTreatmentToLocation called with:", { locationId, treatmentId, config })

    // Validate UUID formats
    if (!isValidUUID(locationId) || !isValidUUID(treatmentId)) {
      return { success: false, error: "Invalid location ID or treatment ID format" }
    }

    const { error } = await supabase.from("location_treatments").insert({
      location_id: locationId,
      treatment_id: treatmentId,
      is_active: config.is_active ?? false,
      price_adjustment: config.price_adjustment ?? 0,
      price: config.price ?? null,
      duration_minutes: config.duration_minutes ?? null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    if (error) {
      console.error("❌ [DEBUG] Error adding treatment to location:", error)
      return { success: false, error: error.message }
    }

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

    // Validate UUID formats
    if (!isValidUUID(locationId) || !isValidUUID(treatmentId)) {
      return { success: false, error: "Invalid location ID or treatment ID format" }
    }

    const { error } = await supabase
      .from("location_treatments")
      .delete()
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("❌ [DEBUG] Error removing treatment from location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in removeTreatmentFromLocation:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Update location treatments
export async function updateLocationTreatments(
  locationId: string,
  updates: LocationTreatmentUpdate[],
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatments called with:", { locationId, updates })

    // Validate UUID format
    if (!isValidUUID(locationId)) {
      return { success: false, error: "Invalid location ID format" }
    }

    for (const update of updates) {
      // Validate treatment ID format
      if (!isValidUUID(update.treatment_id)) {
        return { success: false, error: `Invalid treatment ID format: ${update.treatment_id}` }
      }

      const { error } = await supabase.from("location_treatments").upsert({
        location_id: locationId,
        treatment_id: update.treatment_id,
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

// Get location treatment price history - simplified for now
export async function getLocationTreatmentPriceHistory(
  locationId: string,
  treatmentId?: string,
  limit = 50,
): Promise<LocationTreatmentPriceHistory[]> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatmentPriceHistory called with:", { locationId, treatmentId, limit })

    // For now, return empty array to prevent errors
    // This can be implemented later when price history tracking is needed
    console.log("📡 [DEBUG] Price history not yet implemented, returning empty array")
    return []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatmentPriceHistory:", error)
    return []
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations(
  options: CopyTreatmentsOptions,
): Promise<{ success: boolean; error?: string; copied_count?: number }> {
  try {
    console.log("🔍 [DEBUG] copyTreatmentsBetweenLocations called with:", options)

    // Validate UUID formats
    if (!isValidUUID(options.from_location_id) || !isValidUUID(options.to_location_id)) {
      return { success: false, error: "Invalid location ID format" }
    }

    // Get treatments from source location
    let query = supabase.from("location_treatments").select("*").eq("location_id", options.from_location_id)

    if (options.selected_treatments && options.selected_treatments.length > 0) {
      // Validate all treatment IDs
      for (const treatmentId of options.selected_treatments) {
        if (!isValidUUID(treatmentId)) {
          return { success: false, error: `Invalid treatment ID format: ${treatmentId}` }
        }
      }
      query = query.in("treatment_id", options.selected_treatments)
    }

    const { data: sourceTreatments, error: sourceError } = await query

    if (sourceError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", sourceError)
      return { success: false, error: sourceError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { success: true, copied_count: 0 }
    }

    let copiedCount = 0

    for (const sourceTreatment of sourceTreatments) {
      try {
        // Check if treatment already exists at destination
        const { data: existing } = await supabase
          .from("location_treatments")
          .select("id")
          .eq("location_id", options.to_location_id)
          .eq("treatment_id", sourceTreatment.treatment_id)
          .single()

        if (existing && !options.copy_settings.overwrite_existing) {
          console.log(`⏭️ Skipping existing treatment: ${sourceTreatment.treatment_id}`)
          continue
        }

        // Prepare data to copy
        const copyData: any = {
          location_id: options.to_location_id,
          treatment_id: sourceTreatment.treatment_id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }

        // Copy settings based on options
        if (options.copy_settings.copy_pricing) {
          copyData.price = sourceTreatment.price
          copyData.price_adjustment = sourceTreatment.price_adjustment
        } else {
          copyData.price = null
          copyData.price_adjustment = 0
        }

        if (options.copy_settings.copy_duration) {
          copyData.duration_minutes = sourceTreatment.duration_minutes
        } else {
          copyData.duration_minutes = null
        }

        if (options.copy_settings.copy_status) {
          copyData.is_active = sourceTreatment.is_active
        } else {
          copyData.is_active = false
        }

        // Insert or update
        const { error: copyError } = await supabase.from("location_treatments").upsert(copyData)

        if (copyError) {
          console.error("❌ [DEBUG] Error copying treatment:", copyError)
          continue
        }

        copiedCount++
      } catch (treatmentError) {
        console.error("❌ [DEBUG] Error processing treatment:", treatmentError)
        continue
      }
    }

    return { success: true, copied_count: copiedCount }
  } catch (error) {
    console.error("❌ [DEBUG] Error in copyTreatmentsBetweenLocations:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location statistics
export async function getLocationStats(locationId: string): Promise<{
  totalTreatments: number
  activeTreatments: number
  inactiveTreatments: number
  totalStaff: number
  activeStaff: number
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    // Validate UUID format
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // Get treatment count
    const { data: treatmentData, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("id, is_active")
      .eq("location_id", locationId)

    if (treatmentError) {
      console.error("❌ [DEBUG] Error fetching treatment count:", treatmentError)
      throw new Error(treatmentError.message)
    }

    // Get staff count using the corrected method
    const staffData = await getLocationStaff(locationId)

    const stats = {
      totalTreatments: treatmentData?.length || 0,
      activeTreatments: treatmentData?.filter((t) => t.is_active).length || 0,
      inactiveTreatments: treatmentData?.filter((t) => !t.is_active).length || 0,
      totalStaff: staffData.length,
      activeStaff: staffData.filter((s) => s.is_active).length,
    }

    console.log("✅ [DEBUG] Location stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    throw error
  }
}

// Get comprehensive stats for all locations
export async function getAllLocationStats(): Promise<LocationWithStats[]> {
  try {
    console.log("🔍 [DEBUG] getAllLocationStats called")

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
        const stats = await getLocationStats(location.id)
        locationStats.push({
          ...location,
          user_count: stats.totalStaff,
          treatment_count: stats.totalTreatments,
          active_staff: stats.activeStaff,
          active_treatments: stats.activeTreatments,
          total_staff: stats.totalStaff,
          total_treatments: stats.totalTreatments,
        })
      } catch (locationError) {
        console.error(`❌ [DEBUG] Error processing location ${location.id}:`, locationError)
        locationStats.push({
          ...location,
          user_count: 0,
          treatment_count: 0,
          active_staff: 0,
          active_treatments: 0,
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

// Get active location treatments (for booking/display)
export async function getActiveLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🔍 [DEBUG] getActiveLocationTreatments called with:", locationId)

    // Validate UUID format
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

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
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    console.log("📡 [DEBUG] getActiveLocationTreatments response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching active location treatments:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getActiveLocationTreatments:", error)
    throw error
  }
}

// Calculate final price for a location treatment
export function calculateFinalPrice(treatment: Treatment, locationTreatment: LocationTreatment): number {
  // Priority order:
  // 1. If custom price exists → use custom price
  // 2. If price adjustment exists → base price + adjustment
  // 3. Else → base price

  if (locationTreatment.price !== null && locationTreatment.price !== undefined) {
    return locationTreatment.price
  }

  return treatment.base_price + (locationTreatment.price_adjustment || 0)
}

// Calculate final duration for a location treatment
export function calculateFinalDuration(treatment: Treatment, locationTreatment: LocationTreatment): number {
  return locationTreatment.duration_minutes || treatment.duration
}

// Get available location treatments (alias for getAvailableTreatments)
export async function getAvailableLocationTreatments(locationId?: string): Promise<Treatment[]> {
  return getAvailableTreatments(locationId)
}

// Get available location addons
export async function getAvailableLocationAddons(locationId?: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationAddons called with locationId:", locationId)

    const query = supabase.from("treatment_addons").select("*").eq("is_active", true)

    // If locationId provided, we could filter based on location-specific addons
    // For now, return all active addons
    const { data, error } = await query.order("name")

    console.log("📡 [DEBUG] getAvailableLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching available addons:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableLocationAddons:", error)
    throw error
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string): Promise<{
  success: boolean
  debug_info?: any
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] debugLocationStaff called with:", locationId)

    // Validate UUID format
    if (!isValidUUID(locationId)) {
      return { success: false, error: "Invalid location ID format" }
    }

    // Get all users and their location assignments
    const { data: allUsers, error: usersError } = await supabase.from("user_profiles").select("*").order("full_name")

    if (usersError) {
      return { success: false, error: usersError.message }
    }

    // Get location details
    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    if (locationError) {
      return { success: false, error: locationError.message }
    }

    // Filter users assigned to this location
    const assignedUsers = allUsers?.filter((user) => user.location_ids && user.location_ids.includes(locationId)) || []

    const debugInfo = {
      location: location,
      total_users: allUsers?.length || 0,
      assigned_users: assignedUsers.length,
      assigned_user_details: assignedUsers.map((user) => ({
        id: user.id,
        name: user.full_name,
        email: user.email,
        role: user.role,
        is_active: user.is_active,
        location_ids: user.location_ids,
      })),
      unassigned_users:
        allUsers?.filter((user) => !user.location_ids || !user.location_ids.includes(locationId)).length || 0,
    }

    console.log("✅ [DEBUG] Debug info:", debugInfo)
    return { success: true, debug_info: debugInfo }
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<any[]> {
  try {
    console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)

    // For now, return all active addons since we don't have location-specific addon assignments yet
    const { data, error } = await supabase.from("treatment_addons").select("*").eq("is_active", true).order("name")

    console.log("📡 [DEBUG] getLocationAddons response:", { count: data?.length, error })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location addons:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationAddons:", error)
    throw error
  }
}

// Copy treatments to location (alias for existing function)
export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
  options: {
    copy_pricing?: boolean
    copy_duration?: boolean
    copy_status?: boolean
    overwrite_existing?: boolean
    selected_treatments?: string[]
  } = {},
): Promise<{ success: boolean; error?: string; copied_count?: number }> {
  return copyTreatmentsBetweenLocations({
    from_location_id: fromLocationId,
    to_location_id: toLocationId,
    copy_settings: {
      copy_pricing: options.copy_pricing ?? true,
      copy_duration: options.copy_duration ?? true,
      copy_status: options.copy_status ?? true,
      overwrite_existing: options.overwrite_existing ?? false,
    },
    selected_treatments: options.selected_treatments,
  })
}

// Update single location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: {
    is_active?: boolean
    price_adjustment?: number
    price?: number | null
    duration_minutes?: number | null
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatment called with:", { locationId, treatmentId, updates })

    // Validate UUID formats
    if (!isValidUUID(locationId) || !isValidUUID(treatmentId)) {
      return { success: false, error: "Invalid location ID or treatment ID format" }
    }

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

// Update location addon (placeholder for future implementation)
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: {
    is_active?: boolean
    price_adjustment?: number
    price?: number | null
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] updateLocationAddon called with:", { locationId, addonId, updates })

    // For now, just return success since we don't have location-specific addons yet
    // This would be implemented when we add location_addons table
    console.log("⚠️ [DEBUG] Location-specific addons not yet implemented")

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationAddon:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
