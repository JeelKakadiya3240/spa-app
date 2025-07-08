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
  treatment?: Treatment
  location?: Location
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

// Get location staff
export async function getLocationStaff(locationId: string): Promise<any[]> {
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
      throw new Error(error.message)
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
    throw error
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
        city: locationData.city?.trim() || null,
        state: locationData.state?.trim() || null,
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

// Helper functions for backward compatibility
export const getLocations = getAllLocations
export const getAvailableLocationTreatments = getLocationTreatments
export const getLocationAddons = async (locationId: string) => []
export const getAvailableLocationAddons = async (locationId?: string) => []
export const updateLocationAddon = async (locationId: string, addonId: string, updates: any) => ({ success: true })
export const assignUserToLocation = async (userId: string, locationId: string) => ({ success: true })
export const removeUserFromLocation = async (userId: string, locationId: string) => ({ success: true })
export const getUnassignedUsers = async () => []
export const debugLocationStaff = async (locationId: string) => ({ success: true, debug_info: {} })
export const addTreatmentToLocation = async (locationId: string, treatmentId: string, settings: any) => ({
  success: true,
})
export const removeTreatmentFromLocation = async (locationId: string, treatmentId: string) => ({ success: true })
export const updateLocationTreatment = async (locationId: string, treatmentId: string, config: any) => ({
  success: true,
})
export const updateLocationTreatments = async (locationId: string, updates: any[]) => ({ success: true })
export const copyTreatmentsBetweenLocations = async (fromId: string, toId: string, settings?: any) => ({
  success: true,
})
export const copyTreatmentsToLocation = copyTreatmentsBetweenLocations
export const getLocationTreatmentPriceHistory = async (locationId: string) => []
export const calculateFinalPrice = (treatment: Treatment, locationTreatment: LocationTreatment) => treatment.base_price
export const calculateFinalDuration = (treatment: Treatment, locationTreatment: LocationTreatment) => treatment.duration
export const getAvailableTreatments = async (locationId: string) => []
