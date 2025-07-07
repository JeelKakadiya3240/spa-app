import { supabase } from "./supabase"

export interface Location {
  id: string
  name: string
  slug: string
  address: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  custom_price: number | null
  custom_duration: number | null
  notes: string | null
  created_at: string
  updated_at: string
  // Joined data
  treatment?: {
    id: string
    name: string
    description: string | null
    duration: number
    base_price: number
    treatment_categories: string | null
    is_active: boolean
  }
  location?: {
    id: string
    name: string
    slug: string
  }
}

export interface LocationStats {
  id: string
  name: string
  slug: string
  totalTreatments: number
  activeTreatments: number
  totalStaff: number
  activeStaff: number
  totalForms: number
  recentForms: number
  totalRevenue: number
  averageFormTime: number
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
  location_id: string
  treatment_id: string
  is_available: boolean
  custom_price?: number | null
  custom_duration?: number | null
  notes?: string | null
}

export interface CreateLocationData {
  name: string
  slug: string
  address: string
  phone: string
  email: string
}

export interface UpdateLocationData {
  name?: string
  slug?: string
  address?: string
  phone?: string
  email?: string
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

export interface LocationTreatmentConfig {
  is_active?: boolean
  price_adjustment?: number | null
  price?: number | null
  duration_minutes?: number | null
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

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Get all locations with optional filters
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
export async function getLocationById(id: string): Promise<Location | null> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid location ID format")
    }

    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching location:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in getLocationById:", error)
    throw error
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<Location | null> {
  try {
    if (!slug || slug.trim().length === 0) {
      throw new Error("Location slug is required")
    }

    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug.toLowerCase()).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching location by slug:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in getLocationBySlug:", error)
    throw error
  }
}

// Create new location
export async function createLocation(locationData: CreateLocationData): Promise<Location> {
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
    if (existingLocation) {
      throw new Error("A location with this slug already exists")
    }

    const { data, error } = await supabase
      .from("locations")
      .insert({
        name: locationData.name.trim(),
        slug: locationData.slug.toLowerCase().trim(),
        address: locationData.address.trim(),
        phone: locationData.phone.trim(),
        email: locationData.email.toLowerCase().trim(),
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      throw new Error(`Failed to create location: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error in createLocation:", error)
    throw error
  }
}

// Update location
export async function updateLocation(id: string, updates: UpdateLocationData): Promise<Location> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid location ID format")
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
      if (existingLocation && existingLocation.id !== id) {
        throw new Error("A location with this slug already exists")
      }
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.slug !== undefined) updateData.slug = updates.slug.toLowerCase().trim()
    if (updates.address !== undefined) updateData.address = updates.address.trim()
    if (updates.phone !== undefined) updateData.phone = updates.phone.trim()
    if (updates.email !== undefined) updateData.email = updates.email.toLowerCase().trim()
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase.from("locations").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("Error updating location:", error)
      throw new Error(`Failed to update location: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error in updateLocation:", error)
    throw error
  }
}

// Delete location (soft delete)
export async function deleteLocation(id: string): Promise<void> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid location ID format")
    }

    const { error } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting location:", error)
      throw new Error(`Failed to delete location: ${error.message}`)
    }
  } catch (error) {
    console.error("Error in deleteLocation:", error)
    throw error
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

// Get treatments for a specific location
export async function getLocationTreatments(
  locationId: string,
  filters: TreatmentFilters = {},
): Promise<LocationTreatment[]> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        id,
        location_id,
        treatment_id,
        is_available,
        custom_price,
        custom_duration,
        notes,
        created_at,
        updated_at,
        treatment:treatment_id (
          id,
          name,
          description,
          duration,
          base_price,
          treatment_categories,
          is_active
        ),
        location:location_id (
          id,
          name,
          slug
        )
      `)
      .eq("location_id", locationId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching location treatments:", error)
      throw new Error(`Failed to fetch location treatments: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getLocationTreatments:", error)
    throw error
  }
}

// Get available treatments that can be added to a location
export async function getAvailableTreatments(locationId: string): Promise<any[]> {
  try {
    console.log("🔄 getAvailableTreatments called for location:", locationId)

    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // Get treatments that are NOT already assigned to this location
    const { data: assignedTreatments, error: assignedError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (assignedError) {
      console.error("Error fetching assigned treatments:", assignedError)
      throw new Error(`Failed to fetch assigned treatments: ${assignedError.message}`)
    }

    const assignedTreatmentIds = assignedTreatments?.map((item) => item.treatment_id) || []
    console.log("📋 Assigned treatment IDs:", assignedTreatmentIds)

    // Build query to get all treatments that are NOT in the assigned list
    let query = supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_categories,
        is_active,
        created_at,
        updated_at
      `)
      .eq("is_active", true)

    // If there are assigned treatments, exclude them
    if (assignedTreatmentIds.length > 0) {
      query = query.not("id", "in", assignedTreatmentIds)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("Error fetching available treatments:", error)
      throw new Error(`Failed to fetch available treatments: ${error.message}`)
    }

    console.log("✅ Available treatments fetched:", data?.length || 0, "items")
    return data || []
  } catch (error) {
    console.error("Error in getAvailableTreatments:", error)
    throw error
  }
}

// Add treatment to location
export async function addTreatmentToLocation(
  locationId: string,
  treatmentId: string,
  options: {
    customPrice?: number
    customDuration?: number
    notes?: string
  } = {},
): Promise<LocationTreatment> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }
    if (!isValidUUID(treatmentId)) {
      throw new Error("Invalid treatment ID format")
    }

    const { data, error } = await supabase
      .from("location_treatments")
      .upsert({
        location_id: locationId,
        treatment_id: treatmentId,
        is_available: true,
        custom_price: options.customPrice || null,
        custom_duration: options.customDuration || null,
        notes: options.notes || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        id,
        location_id,
        treatment_id,
        is_available,
        custom_price,
        custom_duration,
        notes,
        created_at,
        updated_at,
        treatment:treatment_id (
          id,
          name,
          description,
          duration,
          base_price,
          treatment_categories,
          is_active
        ),
        location:location_id (
          id,
          name,
          slug
        )
      `)
      .single()

    if (error) {
      console.error("Error adding treatment to location:", error)
      throw new Error(`Failed to add treatment to location: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error in addTreatmentToLocation:", error)
    throw error
  }
}

// Remove treatment from location
export async function removeTreatmentFromLocation(locationId: string, treatmentId: string): Promise<void> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }
    if (!isValidUUID(treatmentId)) {
      throw new Error("Invalid treatment ID format")
    }

    const { error } = await supabase
      .from("location_treatments")
      .update({
        is_available: false,
        updated_at: new Date().toISOString(),
      })
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("Error removing treatment from location:", error)
      throw new Error(`Failed to remove treatment from location: ${error.message}`)
    }
  } catch (error) {
    console.error("Error in removeTreatmentFromLocation:", error)
    throw error
  }
}

// Update location treatment configuration
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  config: LocationTreatmentConfig,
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
        is_available,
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

// Copy treatments from one location to another
export async function copyTreatmentsBetweenLocations(
  sourceLocationId: string,
  targetLocationId: string,
  treatmentIds?: string[],
): Promise<{ success: boolean; copiedCount?: number; error?: string }> {
  try {
    console.log("🔄 copyTreatmentsBetweenLocations called:", { sourceLocationId, targetLocationId, treatmentIds })

    if (!isValidUUID(sourceLocationId)) {
      throw new Error("Invalid source location ID format")
    }

    if (!isValidUUID(targetLocationId)) {
      throw new Error("Invalid target location ID format")
    }

    if (sourceLocationId === targetLocationId) {
      throw new Error("Source and target locations cannot be the same")
    }

    // Get treatments from source location
    let query = supabase
      .from("location_treatments")
      .select("*")
      .eq("location_id", sourceLocationId)
      .eq("is_active", true)

    if (treatmentIds && treatmentIds.length > 0) {
      query = query.in("treatment_id", treatmentIds)
    }

    const { data: sourceTreatments, error: sourceError } = await query

    if (sourceError) {
      console.error("Error fetching source treatments:", sourceError)
      return { success: false, error: sourceError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { success: true, copiedCount: 0 }
    }

    // Get existing treatments in target location to avoid duplicates
    const { data: existingTreatments, error: existingError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", targetLocationId)
      .eq("is_active", true)

    if (existingError) {
      console.error("Error fetching existing treatments:", existingError)
      return { success: false, error: existingError.message }
    }

    const existingTreatmentIds = existingTreatments?.map((item) => item.treatment_id) || []

    // Filter out treatments that already exist in target location
    const treatmentsToCopy = sourceTreatments.filter(
      (treatment) => !existingTreatmentIds.includes(treatment.treatment_id),
    )

    if (treatmentsToCopy.length === 0) {
      return { success: true, copiedCount: 0 }
    }

    // Prepare data for insertion
    const insertData = treatmentsToCopy.map((treatment) => ({
      location_id: targetLocationId,
      treatment_id: treatment.treatment_id,
      is_active: true,
      price_adjustment: treatment.price_adjustment,
      price: treatment.price,
      duration_minutes: treatment.duration_minutes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    // Insert treatments into target location
    const { error: insertError } = await supabase.from("location_treatments").insert(insertData)

    if (insertError) {
      console.error("Error copying treatments:", insertError)
      return { success: false, error: insertError.message }
    }

    console.log("✅ Treatments copied successfully:", treatmentsToCopy.length)
    return { success: true, copiedCount: treatmentsToCopy.length }
  } catch (error) {
    console.error("Error in copyTreatmentsBetweenLocations:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Copy treatments between locations
export async function copyTreatmentsBetweenLocations_OLD(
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
export async function getLocationStats(locationId: string): Promise<LocationStats> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    // Get basic location info
    const location = await getLocationById(locationId)
    if (!location) {
      throw new Error("Location not found")
    }

    // Get treatment counts
    const { data: treatmentData, error: treatmentError } = await supabase
      .from("location_treatments")
      .select("id, is_available")
      .eq("location_id", locationId)

    if (treatmentError) {
      console.error("Error fetching treatment stats:", treatmentError)
    }

    const totalTreatments = treatmentData?.length || 0
    const activeTreatments = treatmentData?.filter((t) => t.is_available).length || 0

    // Get staff counts
    const { data: staffData, error: staffError } = await supabase
      .from("user_location_assignments")
      .select("id, user_profiles!inner(is_active)")
      .eq("location_id", locationId)

    if (staffError) {
      console.error("Error fetching staff stats:", staffError)
    }

    const totalStaff = staffData?.length || 0
    const activeStaff = staffData?.filter((s) => s.user_profiles?.is_active).length || 0

    // Get form counts
    const { data: formData, error: formError } = await supabase
      .from("first_visit_forms")
      .select("id, total_amount, time_to_complete, created_at")
      .eq("location_id", locationId)

    if (formError) {
      console.error("Error fetching form stats:", formError)
    }

    const totalForms = formData?.length || 0
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const recentForms = formData?.filter((f) => new Date(f.created_at) > thirtyDaysAgo).length || 0

    const totalRevenue = formData?.reduce((sum, form) => sum + (form.total_amount || 0), 0) || 0

    const formsWithTime = formData?.filter((f) => f.time_to_complete) || []
    const averageFormTime =
      formsWithTime.length > 0
        ? formsWithTime.reduce((sum, form) => sum + form.time_to_complete, 0) / formsWithTime.length
        : 0

    return {
      id: location.id,
      name: location.name,
      slug: location.slug,
      totalTreatments,
      activeTreatments,
      totalStaff,
      activeStaff,
      totalForms,
      recentForms,
      totalRevenue,
      averageFormTime,
    }
  } catch (error) {
    console.error("Error in getLocationStats:", error)
    throw error
  }
}

// Get statistics for all locations
export async function getAllLocationStats(): Promise<LocationStats[]> {
  try {
    console.log("🔄 getAllLocationStats called")

    const locations = await getLocations()
    const stats = await Promise.all(
      locations.map(async (location) => {
        try {
          return await getLocationStats(location.id)
        } catch (error) {
          console.warn(`Error getting stats for location ${location.name}:`, error)
          // Return basic stats if detailed stats fail
          return {
            id: location.id,
            name: location.name,
            slug: location.slug,
            totalTreatments: 0,
            activeTreatments: 0,
            totalStaff: 0,
            activeStaff: 0,
            totalForms: 0,
            recentForms: 0,
            totalRevenue: 0,
            averageFormTime: 0,
          }
        }
      }),
    )

    console.log("✅ Successfully loaded stats for", stats.length, "locations")
    return stats
  } catch (error) {
    console.error("Error in getAllLocationStats:", error)
    throw error
  }
}

// Get available treatments for a location (for first visit forms)
export async function getAvailableTreatmentsForLocation(locationId: string): Promise<any[]> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        treatment:treatment_id (
          id,
          name,
          description,
          duration,
          base_price,
          treatment_categories,
          is_active,
          consent_required,
          consent_text,
          category:treatment_categories (
            id,
            name,
            color,
            icon
          )
        ),
        custom_price,
        custom_duration
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)
      .eq("treatment.is_active", true)

    if (error) {
      console.error("Error fetching available treatments:", error)
      throw new Error(`Failed to fetch available treatments: ${error.message}`)
    }

    // Transform the data to include custom pricing
    return (data || []).map((item) => ({
      ...item.treatment,
      effectivePrice: item.custom_price || item.treatment?.base_price || 0,
      effectiveDuration: item.custom_duration || item.treatment?.duration || 0,
    }))
  } catch (error) {
    console.error("Error in getAvailableTreatmentsForLocation:", error)
    throw error
  }
}

// Update multiple location treatments at once (bulk update)
export async function updateLocationTreatments(updates: LocationTreatmentUpdate[]): Promise<void> {
  try {
    console.log("🔄 updateLocationTreatments called with:", updates.length, "updates")

    if (!updates || updates.length === 0) {
      throw new Error("No updates provided")
    }

    // Validate all updates first
    for (const update of updates) {
      if (!isValidUUID(update.location_id)) {
        throw new Error(`Invalid location ID format: ${update.location_id}`)
      }
      if (!isValidUUID(update.treatment_id)) {
        throw new Error(`Invalid treatment ID format: ${update.treatment_id}`)
      }
    }

    // Process updates in batches to avoid overwhelming the database
    const batchSize = 10
    const results = []

    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize)

      const batchPromises = batch.map(async (update) => {
        const updateData = {
          location_id: update.location_id,
          treatment_id: update.treatment_id,
          is_available: update.is_available,
          custom_price: update.custom_price || null,
          custom_duration: update.custom_duration || null,
          notes: update.notes || null,
          updated_at: new Date().toISOString(),
        }

        const { data, error } = await supabase
          .from("location_treatments")
          .upsert(updateData, {
            onConflict: "location_id,treatment_id",
          })
          .select()

        if (error) {
          console.error("Error updating location treatment:", error)
          throw new Error(`Failed to update location treatment: ${error.message}`)
        }

        return data
      })

      const batchResults = await Promise.all(batchPromises)
      results.push(...batchResults)
    }

    console.log("✅ Successfully updated", results.length, "location treatments")
  } catch (error) {
    console.error("Error in updateLocationTreatments:", error)
    throw error
  }
}

// Legacy compatibility functions
export async function getAllLocations(): Promise<Location[]> {
  return getLocations()
}

export async function getLocationTreatmentsByLocationId(locationId: string): Promise<LocationTreatment[]> {
  return getLocationTreatments(locationId)
}

// Search locations
export async function searchLocations(query: string): Promise<Location[]> {
  try {
    return await getLocations({ search: query, isActive: true })
  } catch (error) {
    console.error("Error in searchLocations:", error)
    throw error
  }
}

// Legacy compatibility functions
export async function getAllLocations(): Promise<{
  success: boolean
  locations?: Location[]
  error?: string
}> {
  try {
    const locations = await getLocations({ isActive: true })
    return { success: true, locations }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch locations" }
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
export async function updateLocationTreatment_OLD(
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

// Search locations
export async function searchLocations_OLD(query: string): Promise<Location[]> {
  try {
    return await getLocations({ search: query, isActive: true })
  } catch (error) {
    console.error("Error in searchLocations:", error)
    throw error
  }
}

// Update multiple location treatments (bulk update)
export async function updateLocationTreatments(
  locationId: string,
  updates: LocationTreatmentUpdate[],
): Promise<{ success: boolean; error?: string; updated_count?: number }> {
  try {
    console.log("🔄 updateLocationTreatments called:", { locationId, updates })

    if (!isValidUUID(locationId)) {
      return { success: false, error: "Invalid location ID format" }
    }

    if (!updates || updates.length === 0) {
      return { success: true, updated_count: 0 }
    }

    let updatedCount = 0

    for (const update of updates) {
      try {
        if (!isValidUUID(update.treatment_id)) {
          console.warn("Skipping invalid treatment ID:", update.treatment_id)
          continue
        }

        const updateData: any = {
          updated_at: new Date().toISOString(),
        }

        if (update.is_active !== undefined) updateData.is_active = update.is_active
        if (update.price_adjustment !== undefined) updateData.price_adjustment = update.price_adjustment
        if (update.price !== undefined) updateData.price = update.price
        if (update.duration_minutes !== undefined) updateData.duration_minutes = update.duration_minutes

        const { error } = await supabase
          .from("location_treatments")
          .update(updateData)
          .eq("location_id", locationId)
          .eq("treatment_id", update.treatment_id)

        if (error) {
          console.error("Error updating treatment:", update.treatment_id, error)
          continue
        }

        updatedCount++
      } catch (updateError) {
        console.error("Error processing update:", updateError)
        continue
      }
    }

    console.log("✅ Bulk update completed:", updatedCount, "treatments updated")
    return { success: true, updated_count: updatedCount }
  } catch (error) {
    console.error("Error in updateLocationTreatments:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Get statistics for all locations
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
