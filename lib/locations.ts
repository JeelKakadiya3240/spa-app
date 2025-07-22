import { createClient } from "@/lib/supabase"
import type { LocationTreatmentPriceHistory } from "@/lib/types" // Declare the LocationTreatmentPriceHistory variable

export interface Location {
  id: string
  name: string
  slug?: string | null
  address?: string | null
  city?: string | null
  state?: string | null
  zip_code?: string | null
  phone?: string | null
  email?: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationStats {
  total_staff: number
  active_staff: number
  total_treatments: number
  active_treatments: number
  total_appointments: number
  recent_appointments: number
}

export interface LocationWithStats extends Location {
  stats: LocationStats
}

export interface UserProfile {
  id: string
  email: string
  first_name?: string
  last_name?: string
  full_name: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Treatment {
  id: string
  name: string
  description?: string
  duration?: number
  price?: number
  category_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
  is_active: boolean
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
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
export async function getAllLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllLocations called")

    const supabase = createClient()
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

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

// Get location by ID
export async function getLocationById(id: string): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationById called with:", id)

    const supabase = createClient()
    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    console.log("📡 [DEBUG] getLocationById response:", { data: !!data, error })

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

    const supabase = createClient()
    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

    console.log("📡 [DEBUG] getLocationBySlug response:", { data: !!data, error })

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

// Get location stats
export async function getLocationStats(locationId: string): Promise<{
  success: boolean
  stats?: LocationStats
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStats called with:", locationId)

    const supabase = createClient()

    // Get staff count
    const { data: staffData, error: staffError } = await supabase
      .from("user_location_assignments")
      .select("user_id, is_active")
      .eq("location_id", locationId)

    if (staffError) {
      console.error("❌ [DEBUG] Error fetching staff data:", staffError)
    }

    // Get treatments count
    const { data: treatmentsData, error: treatmentsError } = await supabase
      .from("location_treatments")
      .select("treatment_id, is_active")
      .eq("location_id", locationId)

    if (treatmentsError) {
      console.error("❌ [DEBUG] Error fetching treatments data:", treatmentsError)
    }

    const stats: LocationStats = {
      total_staff: staffData?.length || 0,
      active_staff: staffData?.filter((s) => s.is_active).length || 0,
      total_treatments: treatmentsData?.length || 0,
      active_treatments: treatmentsData?.filter((t) => t.is_active).length || 0,
      total_appointments: 0, // TODO: Implement when appointments table exists
      recent_appointments: 0, // TODO: Implement when appointments table exists
    }

    console.log("📊 [DEBUG] Location stats:", stats)

    return { success: true, stats }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStats:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get all location statistics
export async function getAllLocationStats(): Promise<{
  success: boolean
  locations?: LocationWithStats[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllLocationStats called")

    const locationsResult = await getAllLocations()
    if (!locationsResult.success || !locationsResult.locations) {
      return { success: false, error: locationsResult.error || "Failed to fetch locations" }
    }

    const locationsWithStats: LocationWithStats[] = []

    for (const location of locationsResult.locations) {
      const statsResult = await getLocationStats(location.id)
      locationsWithStats.push({
        ...location,
        stats: statsResult.stats || {
          total_staff: 0,
          active_staff: 0,
          total_treatments: 0,
          active_treatments: 0,
          total_appointments: 0,
          recent_appointments: 0,
        },
      })
    }

    console.log("📊 [DEBUG] All location stats:", locationsWithStats.length)

    return { success: true, locations: locationsWithStats }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAllLocationStats:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get unassigned users - improved to work with existing data
export async function getUnassignedUsers(): Promise<{
  success: boolean
  users?: UserProfile[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getUnassignedUsers called")

    const supabase = createClient()

    // First get all active users
    const { data: allUsers, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)
      .order("full_name")

    if (usersError) {
      console.error("❌ [DEBUG] Error fetching all users:", usersError)
      return { success: false, error: usersError.message }
    }

    console.log("👥 [DEBUG] Found total active users:", allUsers?.length || 0)

    if (!allUsers || allUsers.length === 0) {
      return { success: true, users: [] }
    }

    // Get users with location assignments
    const { data: assignedUsers, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("is_active", true)

    if (assignmentsError) {
      console.error("❌ [DEBUG] Error fetching assignments:", assignmentsError)
      // If we can't get assignments, return all users
      return { success: true, users: allUsers }
    }

    const assignedUserIds = new Set(assignedUsers?.map((a) => a.user_id) || [])
    console.log("📍 [DEBUG] Users with assignments:", assignedUserIds.size)

    // Filter out users who are assigned to locations (unless they have view_all_locations)
    const unassignedUsers = allUsers.filter(
      (user) => !assignedUserIds.has(user.id) || user.view_all_locations === false,
    )

    console.log("🆓 [DEBUG] Unassigned users found:", unassignedUsers.length)

    return { success: true, users: unassignedUsers }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getUnassignedUsers:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<{
  success: boolean
  staff?: UserProfile[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationStaff called with:", locationId)

    const supabase = createClient()

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        user_id,
        assigned_at,
        user_profiles!inner (
          id,
          email,
          first_name,
          last_name,
          full_name,
          role,
          is_active,
          created_at,
          updated_at
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .eq("user_profiles.is_active", true)
      .order("assigned_at", { ascending: false })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location staff:", error)
      return { success: false, error: error.message }
    }

    const staff = data?.map((item) => item.user_profiles).filter(Boolean) || []
    console.log("👥 [DEBUG] Location staff found:", staff.length)

    return { success: true, staff }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationStaff:", error)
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
  assignerId?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] assignUserToLocation called:", { userId, locationId, assignerId })

    const supabase = createClient()

    // Check if assignment already exists
    const { data: existing, error: checkError } = await supabase
      .from("user_location_assignments")
      .select("id, is_active")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("❌ [DEBUG] Error checking existing assignment:", checkError)
      return { success: false, error: checkError.message }
    }

    if (existing) {
      if (existing.is_active) {
        console.log("ℹ️ [DEBUG] Assignment already exists and is active")
        return { success: true }
      } else {
        // Reactivate existing assignment
        const { error: updateError } = await supabase
          .from("user_location_assignments")
          .update({ is_active: true })
          .eq("id", existing.id)

        if (updateError) {
          console.error("❌ [DEBUG] Error reactivating assignment:", updateError)
          return { success: false, error: updateError.message }
        }

        console.log("✅ [DEBUG] Assignment reactivated")
        return { success: true }
      }
    }

    // Create new assignment
    const { error: insertError } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignerId,
      assigned_at: new Date().toISOString(),
      is_active: true,
    })

    if (insertError) {
      console.error("❌ [DEBUG] Error creating assignment:", insertError)
      return { success: false, error: insertError.message }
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
    console.log("🔍 [DEBUG] removeUserFromLocation called:", { userId, locationId })

    const supabase = createClient()

    const { error } = await supabase
      .from("user_location_assignments")
      .update({ is_active: false })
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
export async function getLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: Treatment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationTreatments called with:", locationId)

    const supabase = createClient()

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        treatment_id,
        created_at,
        treatments!inner (
          id,
          name,
          description,
          duration,
          price,
          category_id,
          is_active,
          created_at,
          updated_at
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .eq("treatments.is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("❌ [DEBUG] Error fetching location treatments:", error)
      return { success: false, error: error.message }
    }

    const treatments = data?.map((item) => item.treatments).filter(Boolean) || []
    console.log("💊 [DEBUG] Location treatments found:", treatments.length)

    return { success: true, treatments }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getLocationTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get available treatments (not assigned to location) - improved to work with existing data
export async function getAvailableTreatments(locationId?: string): Promise<{
  success: boolean
  treatments?: Treatment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called with locationId:", locationId)

    const supabase = createClient()

    // First get all active treatments
    const { data: allTreatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select("*")
      .eq("is_active", true)
      .order("name")

    if (treatmentsError) {
      console.error("❌ [DEBUG] Error fetching all treatments:", treatmentsError)
      return { success: false, error: treatmentsError.message }
    }

    console.log("💊 [DEBUG] Found total active treatments:", allTreatments?.length || 0)

    if (!allTreatments || allTreatments.length === 0) {
      return { success: true, treatments: [] }
    }

    // If no location specified, return all treatments
    if (!locationId) {
      return { success: true, treatments: allTreatments }
    }

    // Get treatments already assigned to this location
    const { data: assignedTreatments, error: assignmentsError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (assignmentsError) {
      console.error("❌ [DEBUG] Error fetching treatment assignments:", assignmentsError)
      // If we can't get assignments, return all treatments
      return { success: true, treatments: allTreatments }
    }

    const assignedTreatmentIds = new Set(assignedTreatments?.map((a) => a.treatment_id) || [])
    console.log("📍 [DEBUG] Treatments assigned to location:", assignedTreatmentIds.size)

    // Filter out treatments already assigned to this location
    const availableTreatments = allTreatments.filter((treatment) => !assignedTreatmentIds.has(treatment.id))

    console.log("🆓 [DEBUG] Available treatments found:", availableTreatments.length)

    return { success: true, treatments: availableTreatments }
  } catch (error) {
    console.error("❌ [DEBUG] Error in getAvailableTreatments:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Add treatment to location
export async function addTreatmentToLocation(
  treatmentId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] addTreatmentToLocation called:", { treatmentId, locationId })

    const supabase = createClient()

    // Check if assignment already exists
    const { data: existing, error: checkError } = await supabase
      .from("location_treatments")
      .select("id, is_active")
      .eq("treatment_id", treatmentId)
      .eq("location_id", locationId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("❌ [DEBUG] Error checking existing treatment assignment:", checkError)
      return { success: false, error: checkError.message }
    }

    if (existing) {
      if (existing.is_active) {
        console.log("ℹ️ [DEBUG] Treatment assignment already exists and is active")
        return { success: true }
      } else {
        // Reactivate existing assignment
        const { error: updateError } = await supabase
          .from("location_treatments")
          .update({ is_active: true })
          .eq("id", existing.id)

        if (updateError) {
          console.error("❌ [DEBUG] Error reactivating treatment assignment:", updateError)
          return { success: false, error: updateError.message }
        }

        console.log("✅ [DEBUG] Treatment assignment reactivated")
        return { success: true }
      }
    }

    // Create new assignment
    const { error: insertError } = await supabase.from("location_treatments").insert({
      treatment_id: treatmentId,
      location_id: locationId,
      is_active: true,
    })

    if (insertError) {
      console.error("❌ [DEBUG] Error creating treatment assignment:", insertError)
      return { success: false, error: insertError.message }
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
  treatmentId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 [DEBUG] removeTreatmentFromLocation called:", { treatmentId, locationId })

    const supabase = createClient()

    const { error } = await supabase
      .from("location_treatments")
      .update({ is_active: false })
      .eq("treatment_id", treatmentId)
      .eq("location_id", locationId)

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
  return treatment.price + (locationTreatment.price_adjustment || 0)
}

// Calculate final duration
export function calculateFinalDuration(treatment: Treatment, locationTreatment: LocationTreatment): number {
  if (locationTreatment.duration_minutes !== null) {
    return locationTreatment.duration_minutes
  }
  return treatment.duration
}

// Create location
export async function createLocation(locationData: Omit<Location, "id" | "created_at" | "updated_at">): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] createLocation called with:", locationData)

    const supabase = createClient()

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log("🔍 [DEBUG] Current user:", user?.id, user?.email)
    if (authError) {
      console.error("🔍 [DEBUG] Auth error:", authError)
      return { success: false, error: "Authentication error: " + authError.message }
    }
    if (!user) {
      return { success: false, error: "User not authenticated" }
    }

    // Ensure required fields are present
    if (!locationData.name?.trim()) {
      return { success: false, error: "Location name is required" }
    }

    // Prepare data for insertion, ensuring all fields match database schema
    const insertData = {
      name: locationData.name.trim(),
      slug: locationData.slug || null,
      address: locationData.address || null,
      city: locationData.city || null,
      state: locationData.state || null,
      zip_code: locationData.zip_code || null,
      phone: locationData.phone || null,
      email: locationData.email || null,
      is_active: locationData.is_active ?? true,
    }

    console.log("🔍 [DEBUG] Prepared insert data:", insertData)

    const { data, error } = await supabase.from("locations").insert(insertData).select().single()

    if (error) {
      console.error("❌ [DEBUG] Error creating location:", error)
      console.error("❌ [DEBUG] Error details:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      })

      // Provide more specific error messages based on error codes
      let errorMessage = error.message || "Unknown database error"

      if (error.code === "23505") {
        errorMessage = "A location with this name or slug already exists"
      } else if (error.code === "23502") {
        errorMessage = "Required field is missing"
      } else if (error.code === "42501") {
        errorMessage = "Permission denied. You may not have access to create locations"
      }

      return { success: false, error: errorMessage }
    }

    console.log("✅ [DEBUG] Location created successfully:", data.id)
    return { success: true, location: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in createLocation:", error)
    console.error("❌ [DEBUG] Error type:", typeof error)
    console.error("❌ [DEBUG] Error constructor:", error?.constructor?.name)

    let errorMessage = "Unknown error occurred"

    if (error instanceof Error) {
      errorMessage = error.message
    } else if (typeof error === "string") {
      errorMessage = error
    } else if (error && typeof error === "object") {
      errorMessage = JSON.stringify(error)
    }

    return {
      success: false,
      error: errorMessage,
    }
  }
}

// Update location
export async function updateLocation(
  id: string,
  locationData: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
): Promise<{
  success: boolean
  location?: Location
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocation called:", { id, locationData })

    const supabase = createClient()

    const { data, error } = await supabase.from("locations").update(locationData).eq("id", id).select().single()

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

    const supabase = createClient()

    const { error } = await supabase.from("locations").update({ is_active: false }).eq("id", id)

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

// Legacy aliases for backward compatibility
export const getAvailableLocationTreatments = getLocationTreatments
export const getLocationAddons = async (locationId: string) => []
export const getAvailableLocationAddons = async (locationId?: string) => []
export const updateLocationAddon = async (locationId: string, addonId: string, updates: any) => ({ success: true })
export const copyTreatmentsToLocation = copyTreatmentsBetweenLocations
