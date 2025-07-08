import { createClient } from "@/lib/supabase"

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
  created_at: string
  updated_at: string
}

export interface LocationWithStats extends Location {
  total_staff: number
  active_staff: number
  total_treatments: number
  active_treatments: number
  total_addons: number
  active_addons: number
}

export interface LocationStats {
  totalTreatments: number
  activeTreatments: number
  totalStaff: number
  activeStaff: number
}

export interface LocationFilters {
  isActive?: boolean
  search?: string
}

export interface TreatmentCategory {
  id: string
  name: string
  color: string
  created_at: string
  updated_at: string
}

export interface Treatment {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  is_active: boolean
  category_id: string | null
  created_at: string
  updated_at: string
  category?: TreatmentCategory
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  price_adjustment: number | null
  price: number | null
  duration_minutes: number | null
  created_at: string
  updated_at: string
  treatments?: Treatment
  location?: Location
}

export interface LocationTreatmentPriceHistory {
  id: string
  location_id: string
  treatment_id: string
  change_type: string
  old_price: number | null
  new_price: number | null
  old_price_adjustment: number
  new_price_adjustment: number
  old_duration_minutes: number | null
  new_duration_minutes: number | null
  reason: string | null
  changed_at: string
  changed_by: string | null
  user_profile?: {
    full_name: string
  }
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  first_name?: string
  last_name?: string
  role: string
  is_active: boolean
  view_all_locations?: boolean
  created_at: string
  updated_at: string
}

const supabase = createClient()

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Get all locations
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

// Alias for backward compatibility
export const getLocations = getAllLocations

// Get active locations only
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

// Get location by slug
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

// Get location by ID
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

// Manual stats calculation to avoid database function issues
async function getLocationStatsManual(locationId: string): Promise<LocationStats> {
  try {
    // Get treatment stats
    const { data: treatments, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("is_active")
      .eq("location_id", locationId)

    if (treatmentError) {
      console.error("Error fetching treatment stats:", treatmentError)
    }

    // Get staff stats using assignments table
    const { data: staffAssignments, error: staffError } = await supabase
      .from("user_location_assignments")
      .select(`
        is_active,
        user_profiles!inner(is_active)
      `)
      .eq("location_id", locationId)

    if (staffError) {
      console.error("Error fetching staff stats:", staffError)
    }

    const totalTreatments = treatments?.length || 0
    const activeTreatments = treatments?.filter((t) => t.is_active).length || 0

    // Count staff assignments
    const totalStaff = staffAssignments?.length || 0
    const activeStaff = staffAssignments?.filter((sa: any) => sa.is_active && sa.user_profiles?.is_active).length || 0

    return {
      totalTreatments,
      activeTreatments,
      totalStaff,
      activeStaff,
    }
  } catch (error) {
    console.error("Error in getLocationStatsManual:", error)
    return {
      totalTreatments: 0,
      activeTreatments: 0,
      totalStaff: 0,
      activeStaff: 0,
    }
  }
}

// Get location statistics
export async function getLocationStats(locationId: string): Promise<LocationStats> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // Use manual calculation to avoid database function structure issues
    return await getLocationStatsManual(locationId)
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

// Get all location statistics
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

    // Calculate stats for each location manually (avoid database function issues)
    const locationsWithStats: LocationWithStats[] = await Promise.all(
      locations.map(async (location) => {
        const stats = await getLocationStatsManual(location.id)
        return {
          ...location,
          total_staff: stats.totalStaff,
          active_staff: stats.activeStaff,
          total_treatments: stats.totalTreatments,
          active_treatments: stats.activeTreatments,
          total_addons: 0, // Placeholder for addons
          active_addons: 0, // Placeholder for addons
        }
      }),
    )

    // Calculate overall stats
    const totalLocations = locations.length
    const activeLocations = locations.filter((l) => l.is_active).length
    const inactiveLocations = totalLocations - activeLocations
    const totalTreatments = locationsWithStats.reduce((sum, loc) => sum + loc.total_treatments, 0)
    const totalStaff = locationsWithStats.reduce((sum, loc) => sum + loc.total_staff, 0)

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

// Get unassigned users - improved to work with existing data
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 [DEBUG] getUnassignedUsers called")

    // First, try to get all active users
    const { data: allUsers, error: allUsersError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)

    if (allUsersError) {
      console.error("❌ [DEBUG] Error fetching all users:", allUsersError)
      return []
    }

    console.log("📡 [DEBUG] Found total active users:", allUsers?.length || 0)

    if (!allUsers || allUsers.length === 0) {
      console.log("📡 [DEBUG] No active users found")
      return []
    }

    // Get all user IDs that are currently assigned to locations
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("is_active", true)

    if (assignmentsError) {
      console.error("❌ [DEBUG] Error fetching assignments:", assignmentsError)
      // If we can't get assignments, return all users as potentially unassigned
      return allUsers as UserProfile[]
    }

    const assignedUserIds = new Set(assignments?.map((a) => a.user_id) || [])
    const unassignedUsers = allUsers.filter((user) => !assignedUserIds.has(user.id))

    console.log("📡 [DEBUG] getUnassignedUsers response:", {
      totalUsers: allUsers.length,
      assignedUsers: assignedUserIds.size,
      unassignedUsers: unassignedUsers.length,
    })

    return unassignedUsers as UserProfile[]
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    return []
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

    // Get users assigned to this location
    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        user_profiles!inner(*)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .eq("user_profiles.is_active", true)

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return []
    }

    // Extract user profiles from the nested structure
    const userProfiles = (data || []).map((item: any) => item.user_profiles).filter(Boolean)

    console.log("📡 [DEBUG] getLocationStaff response:", {
      locationId,
      staffCount: userProfiles.length,
    })

    return userProfiles
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
    return []
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 assignUserToLocation called:", { userId, locationId })

    if (!isValidUUID(userId) || !isValidUUID(locationId)) {
      return { success: false, error: "Invalid user ID or location ID format" }
    }

    // Check if assignment already exists
    const { data: existing } = await supabase
      .from("user_location_assignments")
      .select("id, is_active")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (existing) {
      if (existing.is_active) {
        return { success: false, error: "User is already assigned to this location" }
      } else {
        // Reactivate existing assignment
        const { error } = await supabase
          .from("user_location_assignments")
          .update({ is_active: true, updated_at: new Date().toISOString() })
          .eq("id", existing.id)

        if (error) {
          console.error("Error reactivating assignment:", error)
          return { success: false, error: error.message }
        }

        return { success: true }
      }
    }

    // Create new assignment
    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    if (error) {
      console.error("Error creating assignment:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in assignUserToLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 removeUserFromLocation called:", { userId, locationId })

    if (!isValidUUID(userId) || !isValidUUID(locationId)) {
      return { success: false, error: "Invalid user ID or location ID format" }
    }

    const { error } = await supabase
      .from("user_location_assignments")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error removing user from location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in removeUserFromLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Debug location staff
export async function debugLocationStaff(
  locationId: string,
): Promise<{ success: boolean; debug_info?: any; error?: string }> {
  try {
    console.log("🔍 [DEBUG] debugLocationStaff called with:", locationId)

    if (!isValidUUID(locationId)) {
      return { success: false, error: "Invalid location ID format" }
    }

    // Get all assignments for this location
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles(*)
      `)
      .eq("location_id", locationId)

    if (assignmentsError) {
      console.error("Error fetching assignments:", assignmentsError)
      return { success: false, error: assignmentsError.message }
    }

    // Get location info
    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    if (locationError) {
      console.error("Error fetching location:", locationError)
      return { success: false, error: locationError.message }
    }

    const debug_info = {
      location,
      assignments,
      total_assignments: assignments?.length || 0,
      active_assignments: assignments?.filter((a) => a.is_active).length || 0,
    }

    console.log("📡 [DEBUG] debugLocationStaff response:", debug_info)
    return { success: true, debug_info }
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Get location treatments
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
        treatments(*, treatment_categories(*)),
        locations(*)
      `,
      )
      .eq("location_id", locationId)
      .order("created_at", { ascending: true })

    if (error) {
      console.error("❌ Error fetching location treatments:", error)
      return []
    }

    return data as LocationTreatment[]
  } catch (error) {
    console.error("❌ Error in getLocationTreatments:", error)
    return []
  }
}

// Get available treatments (not assigned to location) - improved to work with existing data
export async function getAvailableTreatments(locationId: string): Promise<Treatment[]> {
  try {
    console.log("🔄 getAvailableTreatments called for location:", locationId)

    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // First, get all active treatments
    const { data: allTreatments, error: allTreatmentsError } = await supabase
      .from("treatments")
      .select(`
        *,
        treatment_categories(*)
      `)
      .eq("is_active", true)
      .order("name")

    if (allTreatmentsError) {
      console.error("❌ Error fetching all treatments:", allTreatmentsError)
      return []
    }

    console.log("📡 [DEBUG] Found total active treatments:", allTreatments?.length || 0)

    if (!allTreatments || allTreatments.length === 0) {
      console.log("📡 [DEBUG] No active treatments found")
      return []
    }

    // Get treatments already assigned to this location
    const { data: assignedTreatments, error: assignedError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)

    if (assignedError) {
      console.error("❌ Error fetching assigned treatments:", assignedError)
      // If we can't get assigned treatments, return all treatments as potentially available
      return allTreatments as Treatment[]
    }

    const assignedTreatmentIds = new Set(assignedTreatments?.map((lt) => lt.treatment_id) || [])
    const availableTreatments = allTreatments.filter((treatment) => !assignedTreatmentIds.has(treatment.id))

    console.log("📡 [DEBUG] getAvailableTreatments response:", {
      totalTreatments: allTreatments.length,
      assignedTreatments: assignedTreatmentIds.size,
      availableTreatments: availableTreatments.length,
    })

    return availableTreatments as Treatment[]
  } catch (error) {
    console.error("❌ Error in getAvailableTreatments:", error)
    return []
  }
}

// Add treatment to location
export async function addTreatmentToLocation(
  locationId: string,
  treatmentId: string,
  settings: {
    is_active?: boolean
    price_adjustment?: number
    price?: number | null
    duration_minutes?: number | null
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 addTreatmentToLocation called:", { locationId, treatmentId, settings })

    if (!isValidUUID(locationId) || !isValidUUID(treatmentId)) {
      return { success: false, error: "Invalid location ID or treatment ID format" }
    }

    // Check if already exists
    const { data: existing } = await supabase
      .from("location_treatments")
      .select("id")
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)
      .single()

    if (existing) {
      return { success: false, error: "Treatment is already assigned to this location" }
    }

    const { error } = await supabase.from("location_treatments").insert({
      location_id: locationId,
      treatment_id: treatmentId,
      is_active: settings.is_active ?? true,
      price_adjustment: settings.price_adjustment ?? 0,
      price: settings.price ?? null,
      duration_minutes: settings.duration_minutes ?? null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    if (error) {
      console.error("Error adding treatment to location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in addTreatmentToLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Remove treatment from location
export async function removeTreatmentFromLocation(
  locationId: string,
  treatmentId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 removeTreatmentFromLocation called:", { locationId, treatmentId })

    if (!isValidUUID(locationId) || !isValidUUID(treatmentId)) {
      return { success: false, error: "Invalid location ID or treatment ID format" }
    }

    const { error } = await supabase
      .from("location_treatments")
      .delete()
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("Error removing treatment from location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in removeTreatmentFromLocation:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Update location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  config: {
    is_active?: boolean
    price_adjustment?: number
    price?: number | null
    duration_minutes?: number | null
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 updateLocationTreatment called:", { locationId, treatmentId, config })

    if (!isValidUUID(locationId) || !isValidUUID(treatmentId)) {
      return { success: false, error: "Invalid location ID or treatment ID format" }
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (config.is_active !== undefined) updateData.is_active = config.is_active
    if (config.price_adjustment !== undefined) updateData.price_adjustment = config.price_adjustment
    if (config.price !== undefined) updateData.price = config.price
    if (config.duration_minutes !== undefined) updateData.duration_minutes = config.duration_minutes

    const { error } = await supabase
      .from("location_treatments")
      .update(updateData)
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("Error updating location treatment:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateLocationTreatment:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Update multiple location treatments
export async function updateLocationTreatments(
  locationId: string,
  updates: Array<{
    treatment_id: string
    is_active?: boolean
    price_adjustment?: number
    price?: number | null
    duration_minutes?: number | null
  }>,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔄 updateLocationTreatments called:", { locationId, updateCount: updates.length })

    if (!isValidUUID(locationId)) {
      return { success: false, error: "Invalid location ID format" }
    }

    // Update each treatment individually
    for (const update of updates) {
      const result = await updateLocationTreatment(locationId, update.treatment_id, update)
      if (!result.success) {
        return result
      }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateLocationTreatments:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations(
  options:
    | {
        from_location_id: string
        to_location_id: string
        copy_settings?: {
          copy_pricing?: boolean
          copy_duration?: boolean
          copy_status?: boolean
          overwrite_existing?: boolean
        }
      }
    | string,
  toLocationId?: string,
): Promise<{ success: boolean; copied_count?: number; error?: string }> {
  try {
    // Handle both old and new function signatures
    let fromLocationId: string
    let targetLocationId: string
    let copySettings = {
      copy_pricing: true,
      copy_duration: true,
      copy_status: false,
      overwrite_existing: false,
    }

    if (typeof options === "string") {
      // Old signature: copyTreatmentsBetweenLocations(fromId, toId)
      fromLocationId = options
      targetLocationId = toLocationId!
    } else {
      // New signature: copyTreatmentsBetweenLocations({ from_location_id, to_location_id, copy_settings })
      fromLocationId = options.from_location_id
      targetLocationId = options.to_location_id
      if (options.copy_settings) {
        copySettings = { ...copySettings, ...options.copy_settings }
      }
    }

    console.log("🔄 copyTreatmentsBetweenLocations called:", { fromLocationId, targetLocationId, copySettings })

    if (!isValidUUID(fromLocationId) || !isValidUUID(targetLocationId)) {
      return { success: false, error: "Invalid location ID format" }
    }

    // Get treatments from source location
    const sourceTreatments = await getLocationTreatments(fromLocationId)
    if (sourceTreatments.length === 0) {
      return { success: true, copied_count: 0 }
    }

    let copiedCount = 0

    for (const sourceTreatment of sourceTreatments) {
      if (!sourceTreatment.treatments) continue

      const settings = {
        is_active: copySettings.copy_status ? sourceTreatment.is_active : false,
        price_adjustment: copySettings.copy_pricing ? sourceTreatment.price_adjustment : 0,
        price: copySettings.copy_pricing ? sourceTreatment.price : null,
        duration_minutes: copySettings.copy_duration ? sourceTreatment.duration_minutes : null,
      }

      const result = await addTreatmentToLocation(targetLocationId, sourceTreatment.treatment_id, settings)
      if (result.success) {
        copiedCount++
      } else if (!copySettings.overwrite_existing && result.error?.includes("already assigned")) {
        // Skip if already exists and not overwriting
        continue
      } else {
        console.error("Error copying treatment:", result.error)
      }
    }

    return { success: true, copied_count: copiedCount }
  } catch (error) {
    console.error("Error in copyTreatmentsBetweenLocations:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Get location treatment price history
export async function getLocationTreatmentPriceHistory(locationId: string): Promise<LocationTreatmentPriceHistory[]> {
  try {
    console.log("🔄 getLocationTreatmentPriceHistory called for location:", locationId)

    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    const { data, error } = await supabase
      .from("location_treatment_price_history")
      .select(`
        *,
        user_profiles(full_name)
      `)
      .eq("location_id", locationId)
      .order("changed_at", { ascending: false })
      .limit(50)

    if (error) {
      console.error("❌ Error fetching price history:", error)
      return []
    }

    return data as LocationTreatmentPriceHistory[]
  } catch (error) {
    console.error("❌ Error in getLocationTreatmentPriceHistory:", error)
    return []
  }
}

// Calculate final price
export function calculateFinalPrice(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.price !== null) {
    return locationTreatment.price
  }
  return treatment.base_price + (locationTreatment.price_adjustment || 0)
}

// Calculate final duration
export function calculateFinalDuration(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.duration_minutes !== null) {
    return locationTreatment.duration_minutes
  }
  return treatment.duration
}

// Create location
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
        city: locationData.city?.trim() || "",
        state: locationData.state?.trim() || "",
        zip_code: locationData.zip_code?.trim() || null,
        phone: locationData.phone?.trim() || null,
        email: locationData.email?.toLowerCase().trim() || null,
        timezone: locationData.timezone?.trim() || null,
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

// Update location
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
    if (updates.address !== undefined) updateData.address = updates.address?.trim() || null
    if (updates.city !== undefined) updateData.city = updates.city?.trim() || null
    if (updates.state !== undefined) updateData.state = updates.state?.trim() || null
    if (updates.zip_code !== undefined) updateData.zip_code = updates.zip_code?.trim() || null
    if (updates.phone !== undefined) updateData.phone = updates.phone?.trim() || null
    if (updates.email !== undefined) updateData.email = updates.email?.toLowerCase().trim() || null
    if (updates.timezone !== undefined) updateData.timezone = updates.timezone?.trim() || null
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

// Delete location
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

// Legacy aliases for backward compatibility
export const getAvailableLocationTreatments = getLocationTreatments
export const getLocationAddons = async (locationId: string) => []
export const getAvailableLocationAddons = async (locationId?: string) => []
export const updateLocationAddon = async (locationId: string, addonId: string, updates: any) => ({ success: true })
export const copyTreatmentsToLocation = copyTreatmentsBetweenLocations
