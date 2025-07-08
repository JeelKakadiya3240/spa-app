import { createClient } from "@/lib/supabase"
import type { UserProfile } from "@/lib/user"

export type Location = {
  id: string
  name: string
  slug: string
  address: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  phone: string | null
  email: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type TreatmentCategory = {
  id: string
  name: string
  color: string
  created_at: string
  updated_at: string
}

export type Treatment = {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number // in minutes
  is_active: boolean
  category_id: string | null
  created_at: string
  updated_at: string
  category?: TreatmentCategory // Joined category data
}

export type LocationTreatment = {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  price_adjustment: number | null
  price: number | null
  duration_minutes: number | null
  created_at: string
  updated_at: string
  treatment?: Treatment // Joined treatment data
  location?: Location // Joined location data
}

export type LocationTreatmentUpdate = {
  treatment_id: string
  is_active: boolean
  price_adjustment: number | null
  price: number | null
  duration_minutes: number | null
}

export type LocationTreatmentPriceHistory = {
  id: string
  location_treatment_id: string
  change_type:
    | "initial_setup"
    | "price_update"
    | "adjustment_update"
    | "duration_update"
    | "activation"
    | "deactivation"
  old_price: number | null
  new_price: number | null
  old_price_adjustment: number | null
  new_price_adjustment: number | null
  old_duration_minutes: number | null
  new_duration_minutes: number | null
  reason: string | null
  changed_by_user_id: string | null
  changed_at: string
  user_profile?: UserProfile // Joined user profile
}

export interface LocationWithStats extends Location {
  user_count: number
  treatment_count: number
  active_staff: number
  active_treatments: number
  total_staff: number
  total_treatments: number
}

export interface LocationFilters {
  isActive?: boolean
  search?: string
}

export interface TreatmentFilters {
  locationId?: string
  isActive?: boolean
  search?: string
}

export interface LocationStats {
  totalTreatments: number
  activeTreatments: number
  totalStaff: number
  activeStaff: number
}

const supabase = createClient()

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

export async function getAllLocations(): Promise<{ success: boolean; locations?: Location[]; error?: string }> {
  try {
    console.log("🔄 getAllLocations called")

    const { data, error } = await supabase.from("locations").select("*").order("name", { ascending: true })

    if (error) {
      console.error("Supabase error (getAllLocations):", error)
      return { success: false, error: error.message }
    }

    console.log("✅ getAllLocations completed:", data?.length || 0, "locations")
    return { success: true, locations: data as Location[] }
  } catch (e: any) {
    console.error("Error in getAllLocations:", e)
    return { success: false, error: e.message }
  }
}

export async function getLocations(filters: LocationFilters = {}): Promise<Location[]> {
  try {
    console.log("🔄 getLocations called with filters:", filters)

    let query = supabase.from("locations").select("*")

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    if (filters.search) {
      query = query.or(
        `name.ilike.%${filters.search}%,address.ilike.%${filters.search}%,slug.ilike.%${filters.search}%`,
      )
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching locations:", error)
      throw new Error(`Failed to fetch locations: ${error.message}`)
    }

    console.log("✅ Locations fetched:", data?.length || 0, "items")
    return data || []
  } catch (error) {
    console.error("❌ Error in getLocations:", error)
    throw error
  }
}

export async function getActiveLocations(): Promise<{ success: boolean; locations?: Location[]; error?: string }> {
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

export async function getLocationBySlug(
  slug: string,
): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    if (!slug || slug.trim().length === 0) {
      return { success: false, error: "Location slug is required" }
    }

    console.log("🔍 [DEBUG] getLocationBySlug called with slug:", slug)

    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug.toLowerCase().trim()).single()

    console.log("📡 [DEBUG] getLocationBySlug response:", { data, error })

    if (error) {
      if (error.code === "PGRST116") {
        console.log("📍 [DEBUG] Location not found for slug:", slug)
        return { success: false, error: "Location not found" }
      }
      console.error("❌ [DEBUG] Error fetching location by slug:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ [DEBUG] Location found:", data)
    return { success: true, location: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationBySlug:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function getLocationById(id: string): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    if (!isValidUUID(id)) {
      return { success: false, error: "Invalid location ID format" }
    }

    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return { success: false, error: "Location not found" }
      }
      console.error("Error fetching location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in getLocationById:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function createLocation(
  locationData: Omit<Location, "id" | "created_at" | "updated_at">,
): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    // Validate required fields
    if (!locationData.name || locationData.name.trim().length === 0) {
      throw new Error("Location name is required")
    }

    if (!locationData.slug || locationData.slug.trim().length === 0) {
      throw new Error("Location slug is required")
    }

    // Check if slug already exists
    const existingLocation = await getLocationBySlug(locationData.slug)
    if (existingLocation.success && existingLocation.location) {
      throw new Error("A location with this slug already exists")
    }

    const { data, error } = await supabase
      .from("locations")
      .insert({
        name: locationData.name.trim(),
        slug: locationData.slug.toLowerCase().trim(),
        address: locationData.address?.trim() || null,
        city: locationData.city?.trim() || null,
        state: locationData.state?.trim() || null,
        zip_code: locationData.zip_code?.trim() || null,
        phone: locationData.phone?.trim() || null,
        email: locationData.email?.toLowerCase().trim() || null,
        is_active: locationData.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      return { success: false, error: `Failed to create location: ${error.message}` }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in createLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function updateLocation(
  id: string,
  updates: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    if (!isValidUUID(id)) {
      return { success: false, error: "Invalid location ID format" }
    }

    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Location name cannot be empty")
    }

    if (updates.slug !== undefined && (!updates.slug || updates.slug.trim().length === 0)) {
      throw new Error("Location slug cannot be empty")
    }

    // Check if slug already exists (if being updated)
    if (updates.slug) {
      const existingLocation = await getLocationBySlug(updates.slug)
      if (existingLocation.success && existingLocation.location && existingLocation.location.id !== id) {
        throw new Error("A location with this slug already exists")
      }
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.slug !== undefined) updateData.slug = updates.slug.toLowerCase().trim()
    if (updates.address !== undefined) updateData.address = updates.address.trim()
    if (updates.city !== undefined) updateData.city = updates.city.trim()
    if (updates.state !== undefined) updateData.state = updates.state.trim()
    if (updates.zip_code !== undefined) updateData.zip_code = updates.zip_code.trim()
    if (updates.phone !== undefined) updateData.phone = updates.phone.trim()
    if (updates.email !== undefined) updateData.email = updates.email.toLowerCase().trim()
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase.from("locations").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("Error updating location:", error)
      return { success: false, error: `Failed to update location: ${error.message}` }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in updateLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function deleteLocation(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    if (!isValidUUID(id)) {
      return { success: false, error: "Invalid location ID format" }
    }

    const { error } = await supabase.from("locations").delete().eq("id", id)

    if (error) {
      console.error("Error deleting location:", error)
      return { success: false, error: `Failed to delete location: ${error.message}` }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in deleteLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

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

export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🔄 getLocationTreatments called for location:", locationId)

    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    const { data, error } = await supabase
      .from("location_treatments")
      .select(
        `
        *,
        treatment:treatments(*, category:treatment_categories(*)),
        location:locations(*)
      `,
      )
      .eq("location_id", locationId)
      .order("created_at", { ascending: true })

    if (error) {
      console.error("❌ Error fetching location treatments:", error)
      throw new Error(`Failed to fetch location treatments: ${error.message}`)
    }

    return data as LocationTreatment[]
  } catch (error) {
    console.error("❌ Error in getLocationTreatments:", error)
    throw error
  }
}

export async function getAvailableTreatments(locationId: string): Promise<Treatment[]> {
  try {
    console.log("🔄 getAvailableTreatments called for location:", locationId)

    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // Get IDs of treatments already assigned to this location
    const { data: assignedTreatments, error: assignedError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)

    if (assignedError) {
      console.error("Error fetching assigned treatment IDs:", assignedError)
      throw new Error(`Failed to fetch assigned treatment IDs: ${assignedError.message}`)
    }

    const assignedTreatmentIds = assignedTreatments.map((t) => t.treatment_id)

    let query = supabase.from("treatments").select(`*, category:treatment_categories(*)`).eq("is_active", true)

    if (assignedTreatmentIds.length > 0) {
      // Use `not.in` to exclude treatments already assigned
      query = query.not("id", "in", `(${assignedTreatmentIds.join(",")})`)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("Error fetching available treatments:", error)
      throw new Error(`Failed to fetch available treatments: ${error.message}`)
    }

    return data as Treatment[]
  } catch (error) {
    console.error("Error in getAvailableTreatments:", error)
    throw error
  }
}

export async function getAvailableLocationTreatments(locationId?: string): Promise<Treatment[]> {
  if (!locationId) {
    throw new Error("Location ID is required")
  }
  return getAvailableTreatments(locationId)
}

export async function addTreatmentToLocation(
  locationId: string,
  treatmentId: string,
  initialSettings: {
    is_active: boolean
    price_adjustment: number | null
    price: number | null
    duration_minutes: number | null
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .insert([
        {
          location_id: locationId,
          treatment_id: treatmentId,
          is_active: initialSettings.is_active,
          price_adjustment: initialSettings.price_adjustment,
          price: initialSettings.price,
          duration_minutes: initialSettings.duration_minutes,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Supabase error (addTreatmentToLocation):", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (e: any) {
    console.error("Error in addTreatmentToLocation:", e)
    return { success: false, error: e.message }
  }
}

export async function removeTreatmentFromLocation(
  locationId: string,
  treatmentId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("location_treatments")
      .delete()
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("Supabase error (removeTreatmentFromLocation):", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (e: any) {
    console.error("Error in removeTreatmentFromLocation:", e)
    return { success: false, error: e.message }
  }
}

export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  config: LocationTreatmentUpdate,
): Promise<{ success: boolean; data?: LocationTreatment; error?: string }> {
  try {
    console.log("🔄 updateLocationTreatment called:", { locationId, treatmentId, config })

    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    if (!isValidUUID(treatmentId)) {
      throw new Error("Invalid treatment ID format")
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (config.is_active !== undefined) updateData.is_active = config.is_active
    if (config.price_adjustment !== undefined) updateData.price_adjustment = config.price_adjustment
    if (config.price !== undefined) updateData.price = config.price
    if (config.duration_minutes !== undefined) updateData.duration_minutes = config.duration_minutes

    const { data, error } = await supabase
      .from("location_treatments")
      .update(updateData)
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)
      .select(`
        id,
        location_id,
        treatment_id,
        is_active,
        price_adjustment,
        price,
        duration_minutes,
        created_at,
        updated_at,
        treatment:treatments!treatment_id(
          id,
          name,
          description,
          duration,
          base_price,
          is_active
        ),
        location:locations!location_id(
          id,
          name,
          slug
        )
      `)
      .single()

    if (error) {
      console.error("Error updating location treatment:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Location treatment updated successfully")
    return { success: true, data }
  } catch (error) {
    console.error("Error in updateLocationTreatment:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function updateLocationTreatments(
  locationId: string,
  updates: LocationTreatmentUpdate[],
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("location_treatments").upsert(
      updates.map((update) => ({
        location_id: locationId,
        treatment_id: update.treatment_id,
        is_active: update.is_active,
        price_adjustment: update.price_adjustment,
        price: update.price,
        duration_minutes: update.duration_minutes,
      })),
      { onConflict: "location_id,treatment_id" },
    )

    if (error) {
      console.error("Supabase error (updateLocationTreatments):", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (e: any) {
    console.error("Error in updateLocationTreatments:", e)
    return { success: false, error: e.message }
  }
}

export async function getLocationTreatmentPriceHistory(locationId: string): Promise<LocationTreatmentPriceHistory[]> {
  try {
    const { data, error } = await supabase
      .from("location_treatment_price_history")
      .select(
        `
        *,
        user_profile:user_profiles(*)
      `,
      )
      .eq("location_id", locationId) // Assuming location_id is available in history table
      .order("changed_at", { ascending: false })
      .limit(50) // Limit history for performance

    if (error) {
      console.error("Error fetching price history:", error)
      throw new Error(`Failed to fetch price history: ${error.message}`)
    }

    return data as LocationTreatmentPriceHistory[]
  } catch (error) {
    console.error("Error in getLocationTreatmentPriceHistory:", error)
    throw error
  }
}

export async function copyTreatmentsBetweenLocations(
  fromLocationId: string,
  toLocationId: string,
  copySettings?: {
    copy_pricing?: boolean
    copy_duration?: boolean
    copy_status?: boolean
    overwrite_existing?: boolean
  },
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  try {
    // Provide default settings if not provided
    const settings = {
      copy_pricing: copySettings?.copy_pricing ?? true,
      copy_duration: copySettings?.copy_duration ?? true,
      copy_status: copySettings?.copy_status ?? false,
      overwrite_existing: copySettings?.overwrite_existing ?? false,
    }

    console.log("🔄 copyTreatmentsBetweenLocations called:", { fromLocationId, toLocationId, settings })

    // Check if the RPC function exists, if not, implement the logic manually
    try {
      const { data, error } = await supabase.rpc("copy_treatments_between_locations", {
        from_loc_id: fromLocationId,
        to_loc_id: toLocationId,
        copy_pricing: settings.copy_pricing,
        copy_duration: settings.copy_duration,
        copy_status: settings.copy_status,
        overwrite_existing: settings.overwrite_existing,
      })

      if (error) {
        console.error("Supabase RPC error (copy_treatments_between_locations):", error)
        // If RPC doesn't exist, fall back to manual implementation
        if (error.code === "42883") {
          return await copyTreatmentsBetweenLocationsManual(fromLocationId, toLocationId, settings)
        }
        return { success: false, error: error.message }
      }

      return { success: true, copied_count: data as number }
    } catch (rpcError) {
      console.warn("RPC function not available, using manual implementation:", rpcError)
      return await copyTreatmentsBetweenLocationsManual(fromLocationId, toLocationId, settings)
    }
  } catch (e: any) {
    console.error("Error in copyTreatmentsBetweenLocations:", e)
    return { success: false, error: e.message }
  }
}

// Manual implementation as fallback
async function copyTreatmentsBetweenLocationsManual(
  fromLocationId: string,
  toLocationId: string,
  settings: {
    copy_pricing: boolean
    copy_duration: boolean
    copy_status: boolean
    overwrite_existing: boolean
  },
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  try {
    // Get treatments from source location
    const sourceTreatments = await getLocationTreatments(fromLocationId)

    if (sourceTreatments.length === 0) {
      return { success: true, copied_count: 0 }
    }

    // Get existing treatments in target location
    const targetTreatments = await getLocationTreatments(toLocationId)
    const existingTreatmentIds = targetTreatments.map((lt) => lt.treatment_id)

    let copiedCount = 0

    for (const sourceTreatment of sourceTreatments) {
      const treatmentExists = existingTreatmentIds.includes(sourceTreatment.treatment_id)

      if (treatmentExists && !settings.overwrite_existing) {
        continue // Skip if treatment exists and we're not overwriting
      }

      const treatmentConfig = {
        is_active: settings.copy_status ? sourceTreatment.is_active : true,
        price_adjustment: settings.copy_pricing ? sourceTreatment.price_adjustment : null,
        price: settings.copy_pricing ? sourceTreatment.price : null,
        duration_minutes: settings.copy_duration ? sourceTreatment.duration_minutes : null,
      }

      if (treatmentExists && settings.overwrite_existing) {
        // Update existing treatment
        const updateResult = await updateLocationTreatment(toLocationId, sourceTreatment.treatment_id, treatmentConfig)
        if (updateResult.success) {
          copiedCount++
        }
      } else if (!treatmentExists) {
        // Add new treatment
        const addResult = await addTreatmentToLocation(toLocationId, sourceTreatment.treatment_id, treatmentConfig)
        if (addResult.success) {
          copiedCount++
        }
      }
    }

    return { success: true, copied_count: copiedCount }
  } catch (error) {
    console.error("Error in copyTreatmentsBetweenLocationsManual:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Helper function to calculate final price
export function calculateFinalPrice(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.price !== null) {
    return locationTreatment.price
  }
  return treatment.base_price + (locationTreatment.price_adjustment || 0)
}

// Helper function to calculate final duration
export function calculateFinalDuration(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.duration_minutes !== null) {
    return locationTreatment.duration_minutes
  }
  return treatment.duration
}

// Wrapper for copyTreatmentsBetweenLocations for simpler usage
export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  return copyTreatmentsBetweenLocations(fromLocationId, toLocationId, {
    copy_pricing: true,
    copy_duration: true,
    copy_status: false, // Don't copy active status by default
    overwrite_existing: false, // Don't overwrite by default
  })
}

// Placeholder for future location-specific addon management
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: { is_active?: boolean; price_adjustment?: number | null; price?: number | null },
): Promise<{ success: boolean; error?: string }> {
  console.warn(`[STUB] updateLocationAddon called for location ${locationId}, addon ${addonId} with updates:`, updates)
  // In a real scenario, you would interact with a location_addons table
  return { success: true, error: "Location-specific addon management not fully implemented." }
}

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

export async function getAllLocationStats(): Promise<{
  success: boolean
  stats?: {
    total_locations: number
    active_locations: number
    inactive_locations: number
    total_treatments: number
    total_staff: number
    locations_with_stats: LocationWithStats[]
  }
  error?: string
}> {
  try {
    console.log("🔄 getAllLocationStats called")

    // Get all locations
    const { data: locations, error: locationsError } = await supabase.from("locations").select("*").order("name")

    if (locationsError) {
      console.error("Error fetching locations:", locationsError)
      return { success: false, error: locationsError.message }
    }

    if (!locations || locations.length === 0) {
      return {
        success: true,
        stats: {
          total_locations: 0,
          active_locations: 0,
          inactive_locations: 0,
          total_treatments: 0,
          total_staff: 0,
          locations_with_stats: [],
        },
      }
    }

    // Get treatment counts per location
    const { data: treatmentCounts, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("location_id, is_active")

    if (treatmentError) {
      console.warn("Could not fetch treatment counts:", treatmentError.message)
    }

    // Get staff counts per location
    const { data: allUsers, error: usersError } = await supabase.from("user_profiles").select("location_ids, is_active")

    if (usersError) {
      console.warn("Could not fetch user counts:", usersError.message)
    }

    // Calculate stats for each location
    const locationsWithStats: LocationWithStats[] = locations.map((location) => {
      // Count treatments for this location
      const locationTreatments = treatmentCounts?.filter((t) => t.location_id === location.id) || []
      const activeTreatments = locationTreatments.filter((t) => t.is_active).length
      const totalTreatments = locationTreatments.length

      // Count staff for this location
      const locationStaff =
        allUsers?.filter(
          (user) => user.location_ids && Array.isArray(user.location_ids) && user.location_ids.includes(location.id),
        ) || []
      const activeStaff = locationStaff.filter((user) => user.is_active).length
      const totalStaff = locationStaff.length

      return {
        ...location,
        user_count: totalStaff,
        treatment_count: totalTreatments,
        active_staff: activeStaff,
        active_treatments: activeTreatments,
        total_staff: totalStaff,
        total_treatments: totalTreatments,
      }
    })

    // Calculate overall stats
    const totalLocations = locations.length
    const activeLocations = locations.filter((l) => l.is_active).length
    const inactiveLocations = totalLocations - activeLocations
    const totalTreatments = treatmentCounts?.length || 0
    const totalStaff = allUsers?.length || 0

    const stats = {
      total_locations: totalLocations,
      active_locations: activeLocations,
      inactive_locations: inactiveLocations,
      total_treatments: totalTreatments,
      total_staff: totalStaff,
      locations_with_stats: locationsWithStats,
    }

    console.log("✅ getAllLocationStats completed:", stats)
    return { success: true, stats }
  } catch (error) {
    console.error("Error in getAllLocationStats:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function getLocationStats(locationId: string): Promise<LocationStats> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // Get treatment stats
    const { data: treatments, error: treatmentError } = await supabase
      .from("location_treatments")
      .select(`
        is_active,
        price,
        treatment:treatments!treatment_id(base_price)
      `)
      .eq("location_id", locationId)

    if (treatmentError) {
      console.error("Error fetching treatment stats:", treatmentError)
    }

    // Get staff stats - using location_ids array in user_profiles
    const { data: allUsers, error: usersError } = await supabase.from("user_profiles").select("location_ids, is_active")

    if (usersError) {
      console.error("Error fetching user stats:", usersError)
    }

    const totalTreatments = treatments?.length || 0
    const activeTreatments = treatments?.filter((t) => t.is_active).length || 0

    // Filter users who have this location in their location_ids array
    const locationStaff =
      allUsers?.filter(
        (user) => user.location_ids && Array.isArray(user.location_ids) && user.location_ids.includes(locationId),
      ) || []

    const totalStaff = locationStaff.length
    const activeStaff = locationStaff.filter((user) => user.is_active).length

    return {
      totalTreatments,
      activeTreatments,
      totalStaff,
      activeStaff,
    }
  } catch (error) {
    console.error("Error in getLocationStats:", error)
    return {
      totalTreatments: 0,
      activeTreatments: 0,
      totalStaff: 0,
      activeStaff: 0,
    }
  }
}
