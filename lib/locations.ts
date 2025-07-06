import { supabase } from "./supabase"

export interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string | null
  phone: string | null
  email: string | null
  timezone: string
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  price: number | null
  duration_minutes: number | null
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
    description: string | null
    base_price: number
    duration: number
    treatment_categories: string | null
    category?: {
      id: string
      name: string
      color: string
      icon: string | null
    }
  }
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  price: number | null
  is_active: boolean
  created_at: string
  updated_at: string
  treatment_addons?: {
    id: string
    name: string
    description: string | null
    base_price: number
    duration: number
    treatment_categories: string | null
    category?: {
      id: string
      name: string
      color: string
      icon: string | null
    }
  }
}

export interface Treatment {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  treatment_categories: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
}

export interface CreateLocationData {
  name: string
  address: string
  phone: string
  email: string
  slug: string
  city: string
  state: string
  zip_code?: string
  timezone?: string
}

export interface UpdateLocationData {
  name?: string
  address?: string
  phone?: string
  email?: string
  slug?: string
  city?: string
  state?: string
  zip_code?: string
  timezone?: string
  is_active?: boolean
}

export interface LocationTreatmentUpdate {
  treatment_id: string
  is_active: boolean
  price?: number
  duration_minutes?: number
}

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface StaffMember {
  id: string
  user_id: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  assigned_at: string
}

export interface UserLocationAssignment {
  id: string
  user_id: string
  location_id: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Get all locations
export async function getAllLocations() {
  try {
    console.log("🔍 [LIB] getAllLocations called")

    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("❌ [LIB] Supabase error:", error)
      return {
        success: false,
        error: error.message,
        locations: [],
      }
    }

    console.log("✅ [LIB] Locations fetched:", data?.length || 0)
    return {
      success: true,
      locations: data || [],
    }
  } catch (error) {
    console.error("❌ [LIB] Unexpected error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
      locations: [],
    }
  }
}

// Get location by ID
export async function getLocationById(id: string): Promise<Location | null> {
  try {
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
    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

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
        address: locationData.address.trim(),
        phone: locationData.phone.trim(),
        email: locationData.email.trim(),
        slug: locationData.slug.trim(),
        city: locationData.city.trim(),
        state: locationData.state.trim(),
        zip_code: locationData.zip_code?.trim() || null,
        timezone: locationData.timezone || "America/New_York",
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
    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Location name cannot be empty")
    }

    if (updates.slug !== undefined && (!updates.slug || updates.slug.trim().length === 0)) {
      throw new Error("Location slug cannot be empty")
    }

    // Check if slug already exists (excluding current location)
    if (updates.slug) {
      const { data: existingLocation } = await supabase
        .from("locations")
        .select("id")
        .eq("slug", updates.slug.trim())
        .neq("id", id)
        .single()

      if (existingLocation) {
        throw new Error("A location with this slug already exists")
      }
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.address !== undefined) updateData.address = updates.address.trim()
    if (updates.phone !== undefined) updateData.phone = updates.phone.trim()
    if (updates.email !== undefined) updateData.email = updates.email.trim()
    if (updates.slug !== undefined) updateData.slug = updates.slug.trim()
    if (updates.city !== undefined) updateData.city = updates.city.trim()
    if (updates.state !== undefined) updateData.state = updates.state.trim()
    if (updates.zip_code !== undefined) updateData.zip_code = updates.zip_code?.trim() || null
    if (updates.timezone !== undefined) updateData.timezone = updates.timezone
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

// Get all treatments available for assignment
export async function getAvailableTreatments(): Promise<Treatment[]> {
  try {
    console.log("💊 Fetching available treatments...")

    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories(id, name, color, icon)
      `)
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching treatments:", error)
      throw new Error(`Failed to fetch treatments: ${error.message}`)
    }

    console.log("✅ Available treatments fetched:", data?.length || 0)
    return data || []
  } catch (error) {
    console.error("❌ Error in getAvailableTreatments:", error)
    throw error
  }
}

// Get treatments for a specific location
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    console.log("🏢💊 Fetching treatments for location:", locationId)

    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatment:treatments(
          *,
          category:treatment_categories(id, name, color, icon)
        )
      `)
      .eq("location_id", locationId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Error fetching location treatments:", error)
      throw new Error(`Failed to fetch location treatments: ${error.message}`)
    }

    console.log("✅ Location treatments fetched:", data?.length || 0)
    return data || []
  } catch (error) {
    console.error("❌ Error in getLocationTreatments:", error)
    throw error
  }
}

// Get available treatments for a location (active only)
export async function getAvailableLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatment:treatments(
          *,
          category:treatment_categories(id, name, color, icon)
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("treatment.name", { ascending: true })

    if (error) {
      console.error("Error fetching active location treatments:", error)
      throw new Error(`Failed to fetch active treatments: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableLocationTreatments:", error)
    throw error
  }
}

// Update location treatments (bulk operation)
export async function updateLocationTreatments(
  locationId: string,
  treatments: LocationTreatmentUpdate[],
): Promise<void> {
  try {
    console.log("🔄 Updating location treatments for:", locationId)
    console.log("📝 Treatment updates:", treatments)

    // First, get existing location treatments
    const existingTreatments = await getLocationTreatments(locationId)
    const existingTreatmentIds = new Set(existingTreatments.map((lt) => lt.treatment_id))

    // Process each treatment update
    for (const treatmentUpdate of treatments) {
      const exists = existingTreatmentIds.has(treatmentUpdate.treatment_id)

      if (exists) {
        // Update existing record
        const { error } = await supabase
          .from("location_treatments")
          .update({
            is_active: treatmentUpdate.is_active,
            price: treatmentUpdate.price || null,
            duration_minutes: treatmentUpdate.duration_minutes || null,
            updated_at: new Date().toISOString(),
          })
          .eq("location_id", locationId)
          .eq("treatment_id", treatmentUpdate.treatment_id)

        if (error) {
          console.error("❌ Error updating location treatment:", error)
          throw new Error(`Failed to update treatment: ${error.message}`)
        }
      } else {
        // Create new record
        const { error } = await supabase.from("location_treatments").insert({
          location_id: locationId,
          treatment_id: treatmentUpdate.treatment_id,
          is_active: treatmentUpdate.is_active,
          price: treatmentUpdate.price || null,
          duration_minutes: treatmentUpdate.duration_minutes || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })

        if (error) {
          console.error("❌ Error creating location treatment:", error)
          throw new Error(`Failed to create treatment assignment: ${error.message}`)
        }
      }
    }

    console.log("✅ Location treatments updated successfully")
  } catch (error) {
    console.error("❌ Error in updateLocationTreatments:", error)
    throw error
  }
}

// Update single location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: {
    is_active?: boolean
    price?: number
    duration_minutes?: number
  },
): Promise<LocationTreatment> {
  try {
    console.log("🔄 Updating single location treatment:", { locationId, treatmentId, updates })

    // First, try to find existing record
    const { data: existing, error: findError } = await supabase
      .from("location_treatments")
      .select("id")
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)
      .single()

    if (findError && findError.code !== "PGRST116") {
      console.error("Error finding existing location treatment:", findError)
      throw new Error(`Failed to find location treatment: ${findError.message}`)
    }

    let result
    if (existing) {
      // Update existing record
      result = await supabase
        .from("location_treatments")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("location_id", locationId)
        .eq("treatment_id", treatmentId)
        .select()
        .single()
    } else {
      // Create new record
      result = await supabase
        .from("location_treatments")
        .insert({
          location_id: locationId,
          treatment_id: treatmentId,
          is_active: updates.is_active ?? false,
          price: updates.price ?? null,
          duration_minutes: updates.duration_minutes ?? null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()
    }

    if (result.error) {
      console.error("Error updating location treatment:", result.error)
      throw new Error(`Failed to update location treatment: ${result.error.message}`)
    }

    return result.data
  } catch (error) {
    console.error("Error in updateLocationTreatment:", error)
    throw error
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<LocationAddon[]> {
  try {
    console.log("🏢🔧 Fetching addons for location:", locationId)

    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        treatment_addons(
          *,
          category:treatment_categories(id, name, color, icon)
        )
      `)
      .eq("location_id", locationId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Error fetching location addons:", error)
      throw new Error(`Failed to fetch location addons: ${error.message}`)
    }

    console.log("✅ Location addons fetched:", data?.length || 0)
    return data || []
  } catch (error) {
    console.error("❌ Error in getLocationAddons:", error)
    throw error
  }
}

// Get available location addons (active only)
export async function getAvailableLocationAddons(locationId: string): Promise<LocationAddon[]> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        treatment_addons(
          *,
          category:treatment_categories(id, name, color, icon)
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("treatment_addons.name", { ascending: true })

    if (error) {
      console.error("Error fetching available location addons:", error)
      throw new Error(`Failed to fetch available addons: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableLocationAddons:", error)
    throw error
  }
}

// Update location addon
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: {
    is_active?: boolean
    price?: number
  },
): Promise<LocationAddon> {
  try {
    console.log("🔄 Updating location addon:", { locationId, addonId, updates })

    // First, try to find existing record
    const { data: existing, error: findError } = await supabase
      .from("location_addons")
      .select("id")
      .eq("location_id", locationId)
      .eq("addon_id", addonId)
      .single()

    if (findError && findError.code !== "PGRST116") {
      console.error("Error finding existing location addon:", findError)
      throw new Error(`Failed to find location addon: ${findError.message}`)
    }

    let result
    if (existing) {
      // Update existing record
      result = await supabase
        .from("location_addons")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("location_id", locationId)
        .eq("addon_id", addonId)
        .select()
        .single()
    } else {
      // Create new record
      result = await supabase
        .from("location_addons")
        .insert({
          location_id: locationId,
          addon_id: addonId,
          is_active: updates.is_active ?? false,
          price: updates.price ?? null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()
    }

    if (result.error) {
      console.error("Error updating location addon:", result.error)
      throw new Error(`Failed to update location addon: ${result.error.message}`)
    }

    return result.data
  } catch (error) {
    console.error("Error in updateLocationAddon:", error)
    throw error
  }
}

// Get location statistics
export async function getLocationStats(locationId: string): Promise<{
  totalTreatments: number
  activeTreatments: number
  inactiveTreatments: number
}> {
  try {
    const locationTreatments = await getLocationTreatments(locationId)

    const totalTreatments = locationTreatments.length
    const activeTreatments = locationTreatments.filter((lt) => lt.is_active).length
    const inactiveTreatments = totalTreatments - activeTreatments

    return {
      totalTreatments,
      activeTreatments,
      inactiveTreatments,
    }
  } catch (error) {
    console.error("Error in getLocationStats:", error)
    throw error
  }
}

// Search locations
export async function searchLocations(query: string): Promise<Location[]> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .or(`name.ilike.%${query}%,address.ilike.%${query}%,slug.ilike.%${query}%`)
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("Error searching locations:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in searchLocations:", error)
    throw error
  }
}

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<
  Array<{
    id: string
    email: string
    full_name: string
    role: string
    is_active: boolean
    locations: Array<{
      location_id: string
      location_name: string
      assignment_role: string
      is_active: boolean
    }>
  }>
> {
  try {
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
        user_location_assignments(
          location_id,
          created_at,
          locations(name)
        )
      `)
      .order("first_name")

    if (error) {
      console.error("Error fetching users with assignments:", error)
      throw new Error(`Failed to fetch users with assignments: ${error.message}`)
    }

    const users = (data || []).map((user) => ({
      id: user.id,
      email: user.email,
      full_name: user.full_name || `${user.first_name} ${user.last_name}`,
      role: user.role,
      is_active: user.is_active,
      locations: (user.user_location_assignments || []).map((assignment: any) => ({
        location_id: assignment.location_id,
        location_name: assignment.locations?.name || "Unknown",
        assignment_role: user.role,
        is_active: true,
      })),
    }))

    return users
  } catch (error) {
    console.error("Error in getAllUsersWithAssignments:", error)
    throw error
  }
}

// Get staff for a specific location
export async function getLocationStaff(locationId: string): Promise<StaffMember[]> {
  try {
    console.log("👥 Fetching staff for location:", locationId)

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        id,
        user_id,
        created_at,
        user_profiles!inner(
          email,
          first_name,
          last_name,
          role,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ Error fetching location staff:", error)
      throw new Error(`Failed to fetch location staff: ${error.message}`)
    }

    const staff = (data || []).map((assignment: any) => ({
      id: assignment.id,
      user_id: assignment.user_id,
      email: assignment.user_profiles?.email || "",
      first_name: assignment.user_profiles?.first_name || "",
      last_name: assignment.user_profiles?.last_name || "",
      role: assignment.user_profiles?.role || "",
      is_active: assignment.user_profiles?.is_active ?? true,
      assigned_at: assignment.created_at,
    }))

    console.log("✅ Location staff fetched:", staff.length)
    return staff
  } catch (error) {
    console.error("❌ Error in getLocationStaff:", error)
    throw error
  }
}

// Get users not assigned to any location
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    // Get all users who are aestheticians or consultants but not assigned to any location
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
        created_at,
        updated_at
      `)
      .in("role", ["aesthetician", "consultant"])
      .eq("is_active", true)
      .not("id", "in", `(SELECT user_id FROM user_location_assignments)`)
      .order("first_name")

    if (error) {
      console.error("Error fetching unassigned users:", error)
      throw new Error(`Failed to fetch unassigned users: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getUnassignedUsers:", error)
    throw error
  }
}

// Assign user to location
export async function assignUserToLocation(userId: string, locationId: string): Promise<UserLocationAssignment> {
  try {
    const { data, error } = await supabase
      .from("user_location_assignments")
      .insert([
        {
          user_id: userId,
          location_id: locationId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error assigning user to location:", error)
      throw new Error(`Failed to assign user to location: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error in assignUserToLocation:", error)
    throw error
  }
}

// Remove user from location
export async function removeUserFromLocation(userId: string, locationId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error removing user from location:", error)
      throw new Error(`Failed to remove user from location: ${error.message}`)
    }
  } catch (error) {
    console.error("Error in removeUserFromLocation:", error)
    throw error
  }
}

// Copy treatments from one location to another
export async function copyTreatmentsToLocation(sourceLocationId: string, targetLocationId: string): Promise<void> {
  try {
    // Get treatments from source location
    const sourceTreatments = await getLocationTreatments(sourceLocationId)
    const sourceAddons = await getLocationAddons(sourceLocationId)

    // Copy each treatment to target location
    for (const treatment of sourceTreatments) {
      const { error } = await supabase.from("location_treatments").upsert({
        location_id: targetLocationId,
        treatment_id: treatment.treatment_id,
        is_active: treatment.is_active,
        price: treatment.price,
        duration_minutes: treatment.duration_minutes,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      if (error) {
        console.error(`Error copying treatment ${treatment.treatment_id}:`, error)
        throw new Error(`Failed to copy treatment: ${error.message}`)
      }
    }

    // Copy each addon to target location
    for (const addon of sourceAddons) {
      const { error } = await supabase.from("location_addons").upsert({
        location_id: targetLocationId,
        addon_id: addon.addon_id,
        is_active: addon.is_active,
        price: addon.price,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      if (error) {
        console.error(`Error copying addon ${addon.addon_id}:`, error)
        throw new Error(`Failed to copy addon: ${error.message}`)
      }
    }
  } catch (error) {
    console.error("Error in copyTreatmentsToLocation:", error)
    throw error
  }
}

// Debug function for location staff assignments
export async function debugLocationStaff(locationId: string): Promise<{
  location: Location | null
  assignments: any[]
  testQuery: any[]
  altQuery: any[]
}> {
  try {
    const location = await getLocationById(locationId)

    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("*")
      .eq("location_id", locationId)

    const { data: testQuery, error: testError } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles(*)
      `)
      .eq("location_id", locationId)

    const { data: altQuery, error: altError } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments!inner(*)
      `)
      .eq("user_location_assignments.location_id", locationId)

    return {
      location: location || null,
      assignments: assignments || [],
      testQuery: testQuery || [],
      altQuery: altQuery || [],
    }
  } catch (error) {
    console.error("Error in debugLocationStaff:", error)
    throw error
  }
}

// Legacy compatibility function
export async function getLocationTreatmentData(locationId: string): Promise<{
  success: boolean
  treatments?: LocationTreatment[]
  error?: string
}> {
  try {
    const treatments = await getLocationTreatments(locationId)
    return { success: true, treatments }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch location treatments" }
  }
}
