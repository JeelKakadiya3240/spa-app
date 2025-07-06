import { supabase } from "./supabaseClient"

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
  timezone: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationStats {
  totalAppointments: number
  totalRevenue: number
  activeStaff: number
  popularTreatments: Array<{
    name: string
    count: number
  }>
}

export interface LocationStaff {
  id: string
  full_name: string
  email: string
  role: string
  is_active: boolean
  assigned_at: string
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
  email?: string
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
  location_ids?: string[]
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
export async function getAllLocations(): Promise<Location[]> {
  try {
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching locations:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getAllLocations:", error)
    throw error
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
    const { data, error } = await supabase
      .from("locations")
      .insert([
        {
          ...locationData,
          timezone: locationData.timezone || "America/New_York",
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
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
export async function updateLocation(locationId: string, updates: UpdateLocationData): Promise<Location> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationId)
      .select()
      .single()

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
export async function deleteLocation(locationId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationId)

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
    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories(id, name, color, icon)
      `)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching available treatments:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableTreatments:", error)
    throw error
  }
}

// Get treatments for a specific location
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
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
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching location treatments:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getLocationTreatments:", error)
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
      console.error("Error fetching available location treatments:", error)
      throw new Error(`Failed to fetch available treatments: ${error.message}`)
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
          console.error("Error updating location treatment:", error)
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
          console.error("Error creating location treatment:", error)
          throw new Error(`Failed to create treatment assignment: ${error.message}`)
        }
      }
    }
  } catch (error) {
    console.error("Error in updateLocationTreatments:", error)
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

// Get location statistics
export async function getLocationStats(locationId: string): Promise<LocationStats> {
  try {
    // Mock data for now - replace with actual queries
    return {
      totalAppointments: 150,
      totalRevenue: 25000,
      activeStaff: 8,
      popularTreatments: [
        { name: "Facial Treatment", count: 45 },
        { name: "Massage Therapy", count: 32 },
        { name: "Body Treatment", count: 28 },
      ],
    }
  } catch (error) {
    console.error("Error in getLocationStats:", error)
    throw error
  }
}

// Get staff for a specific location
export async function getLocationStaff(locationId: string): Promise<LocationStaff[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .contains("location_ids", [locationId])
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error fetching location staff:", error)
      throw error
    }

    return (data || []).map((user) => ({
      id: user.id,
      full_name: user.full_name || `${user.first_name} ${user.last_name}`,
      email: user.email,
      role: user.role,
      is_active: user.is_active,
      assigned_at: user.created_at,
    }))
  } catch (error) {
    console.error("Error in getLocationStaff:", error)
    throw error
  }
}

// Get users not assigned to any location
export async function getUnassignedUsers(): Promise<LocationStaff[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or("location_ids.is.null,location_ids.eq.{}")
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error fetching unassigned users:", error)
      throw error
    }

    return (data || []).map((user) => ({
      id: user.id,
      full_name: user.full_name || `${user.first_name} ${user.last_name}`,
      email: user.email,
      role: user.role,
      is_active: user.is_active,
      assigned_at: user.created_at,
    }))
  } catch (error) {
    console.error("Error in getUnassignedUsers:", error)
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
    const { data: users, error: usersError } = await supabase.from("user_profiles").select("*").order("first_name")

    if (usersError) {
      console.error("Error fetching users:", usersError)
      throw new Error(`Failed to fetch users: ${usersError.message}`)
    }

    const { data: locations, error: locationsError } = await supabase
      .from("locations")
      .select("id, name")
      .eq("is_active", true)

    if (locationsError) {
      console.error("Error fetching locations:", locationsError)
      throw new Error(`Failed to fetch locations: ${locationsError.message}`)
    }

    const locationMap = new Map(locations?.map((loc) => [loc.id, loc.name]) || [])

    const usersWithAssignments = (users || []).map((user) => ({
      id: user.id,
      email: user.email,
      full_name: user.full_name || `${user.first_name} ${user.last_name}`,
      role: user.role,
      is_active: user.is_active,
      locations: (user.location_ids || []).map((locationId: string) => ({
        location_id: locationId,
        location_name: locationMap.get(locationId) || "Unknown Location",
        assignment_role: user.role,
        is_active: true,
      })),
    }))

    return usersWithAssignments
  } catch (error) {
    console.error("Error in getAllUsersWithAssignments:", error)
    throw error
  }
}

// Assign user to location
export async function assignUserToLocation(userId: string, locationId: string): Promise<void> {
  try {
    // Get current user data
    const { data: user, error: fetchError } = await supabase
      .from("user_profiles")
      .select("location_ids")
      .eq("id", userId)
      .single()

    if (fetchError) {
      console.error("Error fetching user:", fetchError)
      throw fetchError
    }

    // Add location to user's location_ids array
    const currentLocationIds = user.location_ids || []
    const updatedLocationIds = [...new Set([...currentLocationIds, locationId])]

    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_ids: updatedLocationIds,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("Error assigning user to location:", error)
      throw error
    }
  } catch (error) {
    console.error("Error in assignUserToLocation:", error)
    throw error
  }
}

// Remove user from location
export async function removeUserFromLocation(userId: string, locationId: string): Promise<void> {
  try {
    // Get current user data
    const { data: user, error: fetchError } = await supabase
      .from("user_profiles")
      .select("location_ids")
      .eq("id", userId)
      .single()

    if (fetchError) {
      console.error("Error fetching user:", fetchError)
      throw fetchError
    }

    // Remove location from user's location_ids array
    const currentLocationIds = user.location_ids || []
    const updatedLocationIds = currentLocationIds.filter((id: string) => id !== locationId)

    const { error } = await supabase
      .from("user_profiles")
      .update({
        location_ids: updatedLocationIds,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("Error removing user from location:", error)
      throw error
    }
  } catch (error) {
    console.error("Error in removeUserFromLocation:", error)
    throw error
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<LocationAddon[]> {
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
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching location addons:", error)
      throw new Error(`Failed to fetch location addons: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getLocationAddons:", error)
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
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch location treatments",
    }
  }
}
