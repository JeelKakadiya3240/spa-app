import { createClient } from "@/lib/supabase"

export interface Location {
  id: string
  name: string
  address: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
  slug?: string
}

export interface LocationWithStats extends Location {
  staff_count: number
  treatment_count: number
  addon_count: number
}

export interface UserAssignment {
  user_id: string
  location_id: string
  assigned_at: string
  user_profiles: {
    id: string
    email: string
    first_name: string
    last_name: string
    full_name: string
    role: string
    is_active: boolean
  }
}

export interface Treatment {
  id: string
  name: string
  description?: string
  duration_minutes: number
  base_price: number
  category: string
  is_active: boolean
  requires_consultation: boolean
  requires_patch_test: boolean
  requires_consent_form: boolean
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
  price: number
  category: string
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
  phone: string
  email: string
  is_active?: boolean
}

export interface UpdateLocationData {
  name?: string
  address?: string
  phone?: string
  email?: string
  is_active?: boolean
}

// Get all locations
export async function getAllLocations() {
  try {
    const supabase = createClient()

    const { data: locations, error } = await supabase.from("locations").select("*").order("name")

    if (error) {
      console.error("Error fetching locations:", error)
      return { success: false, error: error.message, locations: [] }
    }

    return { success: true, locations: locations || [], error: null }
  } catch (error) {
    console.error("Error in getAllLocations:", error)
    return { success: false, error: "Failed to fetch locations", locations: [] }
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

    const supabase = createClient()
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
export async function getLocationById(id: string) {
  try {
    const supabase = createClient()

    const { data: location, error } = await supabase.from("locations").select("*").eq("id", id).single()

    if (error) {
      console.error("Error fetching location:", error)
      return { success: false, error: error.message, location: null }
    }

    return { success: true, location, error: null }
  } catch (error) {
    console.error("Error in getLocationById:", error)
    return { success: false, error: "Failed to fetch location", location: null }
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

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<{
  success: boolean
  users?: any[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAllUsersWithAssignments called")

    const supabase = createClient()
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
            city,
            state
          )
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

    const supabase = createClient()
    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_at: new Date().toISOString(),
    })

    console.log("📡 [DEBUG] assignUserToLocation response:", { error })

    if (error) {
      console.error("❌ [DEBUG] Error assigning user to location:", error)
      return { success: false, error: error.message }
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

    const supabase = createClient()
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
export async function getLocationStaff(locationId: string) {
  try {
    const supabase = createClient()

    const { data: staff, error } = await supabase
      .from("user_locations")
      .select(`
        user_id,
        user_profiles!inner(
          id,
          email,
          first_name,
          last_name,
          role,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error fetching location staff:", error)
      return { success: false, error: error.message, staff: [] }
    }

    const formattedStaff = staff?.map((item) => item.user_profiles) || []
    return { success: true, staff: formattedStaff, error: null }
  } catch (error) {
    console.error("Error in getLocationStaff:", error)
    return { success: false, error: "Failed to fetch location staff", staff: [] }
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

    const supabase = createClient()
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
      return { success: false, error: error.message }
    }

    // Filter users who have no location assignments
    const unassignedUsers = (data || []).filter(
      (user) => !user.user_location_assignments || user.user_location_assignments.length === 0,
    )

    return { success: true, users: unassignedUsers }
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

    const supabase = createClient()
    const { data, error } = await supabase.from("user_location_assignments").select("*").eq("location_id", locationId)

    console.log("📡 [DEBUG] debugLocationStaff response:", { data, error })

    if (error) {
      console.error("❌ [DEBUG] Error debugging location staff:", error)
      return { success: false, error: error.message }
    }

    return { success: true, debug: data }
  } catch (error) {
    console.error("❌ [DEBUG] Error in debugLocationStaff:", error)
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

    const supabase = createClient()
    // Get staff count
    const { data: staffData, error: staffError } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("location_id", locationId)

    if (staffError) {
      console.error("❌ [DEBUG] Error fetching staff count:", staffError)
      return { success: false, error: staffError.message }
    }

    // Get treatment count
    const { data: treatmentData, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("id, is_available")
      .eq("location_id", locationId)

    if (treatmentError) {
      console.error("❌ [DEBUG] Error fetching treatment count:", treatmentError)
      return { success: false, error: treatmentError.message }
    }

    // Get addon count
    const { data: addonData, error: addonError } = await supabase
      .from("location_addons")
      .select("id, is_available")
      .eq("location_id", locationId)

    if (addonError) {
      console.error("❌ [DEBUG] Error fetching addon count:", addonError)
      return { success: false, error: addonError.message }
    }

    const stats = {
      staff_count: staffData?.length || 0,
      treatment_count: treatmentData?.length || 0,
      addon_count: addonData?.length || 0,
      active_treatments: treatmentData?.filter((t) => t.is_available).length || 0,
      active_addons: addonData?.filter((a) => a.is_available).length || 0,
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

// Get available treatments for location
export async function getAvailableLocationTreatments(locationId: string): Promise<{
  success: boolean
  treatments?: Treatment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableLocationTreatments called with:", locationId)

    const supabase = createClient()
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

    const supabase = createClient()
    const { data, error } = await supabase.from("addons").select("*").eq("is_active", true).order("name")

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

    const supabase = createClient()
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments (
          id,
          name,
          description,
          duration_minutes,
          base_price,
          category,
          is_active,
          requires_consultation,
          requires_patch_test,
          requires_consent_form,
          created_at
        )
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

// Get location addons
export async function getLocationAddons(locationId: string): Promise<{
  success: boolean
  addons?: LocationAddon[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getLocationAddons called with:", locationId)

    const supabase = createClient()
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
          is_active,
          created_at
        )
      `)
      .eq("location_id", locationId)
      .order("addons(name)")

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

// Get all available treatments
export async function getAvailableTreatments(): Promise<{
  success: boolean
  treatments?: Treatment[]
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] getAvailableTreatments called")

    const supabase = createClient()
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

    const supabase = createClient()
    // First, remove all existing treatments for this location
    const { error: deleteError } = await supabase.from("location_treatments").delete().eq("location_id", locationId)

    if (deleteError) {
      console.error("❌ [DEBUG] Error deleting existing treatments:", deleteError)
      return { success: false, error: deleteError.message }
    }

    // Then, add the new treatments
    if (treatmentIds.length > 0) {
      const treatmentData = treatmentIds.map((treatmentId) => ({
        location_id: locationId,
        treatment_id: treatmentId,
        is_available: true,
      }))

      const { error: insertError } = await supabase.from("location_treatments").insert(treatmentData)

      if (insertError) {
        console.error("❌ [DEBUG] Error inserting new treatments:", insertError)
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

// Update individual location treatment
export async function updateLocationTreatment(
  locationTreatmentId: string,
  updates: {
    custom_price?: number
    is_available?: boolean
  },
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationTreatment called with:", { locationTreatmentId, updates })

    const supabase = createClient()
    const { error } = await supabase.from("location_treatments").update(updates).eq("id", locationTreatmentId)

    console.log("📡 [DEBUG] updateLocationTreatment response:", { error })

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

// Update individual location addon
export async function updateLocationAddon(
  locationAddonId: string,
  updates: {
    custom_price?: number
    is_available?: boolean
  },
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] updateLocationAddon called with:", { locationAddonId, updates })

    const supabase = createClient()
    const { error } = await supabase.from("location_addons").update(updates).eq("id", locationAddonId)

    console.log("📡 [DEBUG] updateLocationAddon response:", { error })

    if (error) {
      console.error("❌ [DEBUG] Error updating location addon:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("❌ [DEBUG] Error in updateLocationAddon:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Copy treatments from one location to another
export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    console.log("🔍 [DEBUG] copyTreatmentsToLocation called with:", { fromLocationId, toLocationId })

    const supabase = createClient()
    // Get treatments from source location
    const { data: sourceTreatments, error: fetchError } = await supabase
      .from("location_treatments")
      .select("treatment_id, custom_price, is_available")
      .eq("location_id", fromLocationId)

    if (fetchError) {
      console.error("❌ [DEBUG] Error fetching source treatments:", fetchError)
      return { success: false, error: fetchError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { success: true } // Nothing to copy
    }

    // Prepare data for destination location
    const treatmentData = sourceTreatments.map((treatment) => ({
      location_id: toLocationId,
      treatment_id: treatment.treatment_id,
      custom_price: treatment.custom_price,
      is_available: treatment.is_available,
    }))

    // Insert treatments into destination location
    const { error: insertError } = await supabase.from("location_treatments").insert(treatmentData)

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

// Create location
export async function createLocation(data: CreateLocationData) {
  try {
    console.log("🔍 [DEBUG] createLocation called with:", data)

    const supabase = createClient()
    const { data: location, error } = await supabase
      .from("locations")
      .insert([
        {
          ...data,
          is_active: data.is_active ?? true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    console.log("📡 [DEBUG] createLocation response:", { location: location?.id, error })

    if (error) {
      console.error("Error creating location:", error)
      return { success: false, error: error.message, location: null }
    }

    return { success: true, location, error: null }
  } catch (error) {
    console.error("Error in createLocation:", error)
    return { success: false, error: "Failed to create location", location: null }
  }
}

// Update location
export async function updateLocation(id: string, data: UpdateLocationData) {
  try {
    console.log("🔍 [DEBUG] updateLocation called with:", { id, data })

    const supabase = createClient()
    const { data: location, error } = await supabase
      .from("locations")
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    console.log("📡 [DEBUG] updateLocation response:", { location: location?.id, error })

    if (error) {
      console.error("Error updating location:", error)
      return { success: false, error: error.message, location: null }
    }

    return { success: true, location, error: null }
  } catch (error) {
    console.error("Error in updateLocation:", error)
    return { success: false, error: "Failed to update location", location: null }
  }
}

// Delete location (soft delete)
export async function deleteLocation(id: string) {
  try {
    console.log("🔍 [DEBUG] deleteLocation called with:", id)

    const supabase = createClient()
    const { error } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    console.log("📡 [DEBUG] deleteLocation response:", { error })

    if (error) {
      console.error("Error deleting location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, error: null }
  } catch (error) {
    console.error("Error in deleteLocation:", error)
    return { success: false, error: "Failed to delete location" }
  }
}

// Assign staff to location
export async function assignStaffToLocation(userId: string, locationId: string) {
  try {
    console.log("🔍 [DEBUG] assignStaffToLocation called with:", { userId, locationId })

    const supabase = createClient()
    const { error } = await supabase.from("user_locations").insert([{ user_id: userId, location_id: locationId }])

    console.log("📡 [DEBUG] assignStaffToLocation response:", { error })

    if (error) {
      console.error("Error assigning staff to location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, error: null }
  } catch (error) {
    console.error("Error in assignStaffToLocation:", error)
    return { success: false, error: "Failed to assign staff to location" }
  }
}

// Remove staff from location
export async function removeStaffFromLocation(userId: string, locationId: string) {
  try {
    console.log("🔍 [DEBUG] removeStaffFromLocation called with:", { userId, locationId })

    const supabase = createClient()
    const { error } = await supabase.from("user_locations").delete().eq("user_id", userId).eq("location_id", locationId)

    console.log("📡 [DEBUG] removeStaffFromLocation response:", { error })

    if (error) {
      console.error("Error removing staff from location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, error: null }
  } catch (error) {
    console.error("Error in removeStaffFromLocation:", error)
    return { success: false, error: "Failed to remove staff from location" }
  }
}
