import { supabase } from "./supabase"

export interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  timezone: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationStats {
  totalTreatments: number
  activeTreatments: number
  inactiveTreatments: number
  staffCount: number
}

export interface StaffMember {
  id: string
  user_id: string
  first_name: string
  last_name: string
  email: string
  role: string
  is_active: boolean
  assigned_at: string
}

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: string
  is_active: boolean
  location_ids: string[]
  current_location_id: string
  view_all_locations: boolean
  created_at: string
  updated_at: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_active: boolean
  price: number
  duration_minutes: number
  created_at: string
  updated_at: string
  treatment?: Treatment
}

export interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  category_id: string
  is_active: boolean
  created_at: string
  updated_at: string
  category?: TreatmentCategory
}

export interface TreatmentCategory {
  id: string
  name: string
  color: string
  description: string
  is_active: boolean
}

export interface LocationTreatmentUpdate {
  treatment_id: string
  is_active: boolean
  price?: number
  duration_minutes?: number
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_active: boolean
  price: number
  created_at: string
  updated_at: string
  addon?: Addon
}

export interface Addon {
  id: string
  name: string
  description: string
  base_price: number
  category: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Get all locations
export async function getAllLocations(): Promise<{ success: boolean; locations: Location[]; error?: string }> {
  try {
    const { data, error } = await supabase.from("locations").select("*").order("name", { ascending: true })

    if (error) {
      console.error("Error fetching locations:", error)
      return { success: false, error: error.message, locations: [] }
    }

    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("Error in getAllLocations:", error)
    return { success: false, error: "Failed to fetch locations", locations: [] }
  }
}

// Get active locations
export async function getActiveLocations(): Promise<Location[]> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("Error fetching active locations:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getActiveLocations:", error)
    return []
  }
}

// Get location by ID
export async function getLocationById(id: string): Promise<Location | null> {
  try {
    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    if (error) {
      console.error("Error fetching location:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error in getLocationById:", error)
    return null
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<Location | null> {
  try {
    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

    if (error) {
      console.error("Error fetching location by slug:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error in getLocationBySlug:", error)
    return null
  }
}

// Create location
export async function createLocation(locationData: {
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code?: string
  phone?: string
  email?: string
  timezone?: string
}): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .insert({
        name: locationData.name,
        slug: locationData.slug,
        address: locationData.address,
        city: locationData.city,
        state: locationData.state,
        zip_code: locationData.zip_code || "",
        phone: locationData.phone || "",
        email: locationData.email || "",
        timezone: locationData.timezone || "America/New_York",
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in createLocation:", error)
    return { success: false, error: "Failed to create location" }
  }
}

// Update location
export async function updateLocation(
  id: string,
  updates: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating location:", error)
      return { success: false, error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in updateLocation:", error)
    return { success: false, error: "Failed to update location" }
  }
}

// Delete location
export async function deleteLocation(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("locations").update({ is_active: false }).eq("id", id)

    if (error) {
      console.error("Error deleting location:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in deleteLocation:", error)
    return { success: false, error: "Failed to delete location" }
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatment:treatments!inner (
          id,
          name,
          description,
          base_price,
          duration,
          category_id,
          is_active,
          category:treatment_categories (
            id,
            name,
            color,
            description
          )
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error fetching location treatments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getLocationTreatments:", error)
    return []
  }
}

// Get available treatments for location
export async function getAvailableTreatments(): Promise<Treatment[]> {
  try {
    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories (
          id,
          name,
          color,
          description
        )
      `)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching available treatments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableTreatments:", error)
    return []
  }
}

// Get available location treatments (alias for getAvailableTreatments)
export async function getAvailableLocationTreatments(): Promise<Treatment[]> {
  return getAvailableTreatments()
}

// Update location treatments
export async function updateLocationTreatments(
  locationId: string,
  updates: LocationTreatmentUpdate[],
): Promise<{ success: boolean; error?: string }> {
  try {
    for (const update of updates) {
      const { error } = await supabase.from("location_treatments").upsert({
        location_id: locationId,
        treatment_id: update.treatment_id,
        is_active: update.is_active,
        price: update.price,
        duration_minutes: update.duration_minutes,
        updated_at: new Date().toISOString(),
      })

      if (error) {
        console.error("Error updating location treatment:", error)
        return { success: false, error: error.message }
      }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateLocationTreatments:", error)
    return { success: false, error: "Failed to update treatments" }
  }
}

// Update single location treatment
export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: Partial<LocationTreatment>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("location_treatments")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("location_id", locationId)
      .eq("treatment_id", treatmentId)

    if (error) {
      console.error("Error updating location treatment:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateLocationTreatment:", error)
    return { success: false, error: "Failed to update treatment" }
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<LocationAddon[]> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        addon:addons!inner (
          id,
          name,
          description,
          base_price,
          category,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error fetching location addons:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getLocationAddons:", error)
    return []
  }
}

// Get available location addons
export async function getAvailableLocationAddons(locationId: string): Promise<Addon[]> {
  try {
    const { data, error } = await supabase.from("addons").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching available addons:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableLocationAddons:", error)
    return []
  }
}

// Update location addon
export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: Partial<LocationAddon>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("location_addons")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("location_id", locationId)
      .eq("addon_id", addonId)

    if (error) {
      console.error("Error updating location addon:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateLocationAddon:", error)
    return { success: false, error: "Failed to update addon" }
  }
}

// Get location stats
export async function getLocationStats(locationId: string): Promise<LocationStats> {
  try {
    // Get treatment counts
    const { data: treatments } = await supabase
      .from("location_treatments")
      .select("is_active")
      .eq("location_id", locationId)

    const totalTreatments = treatments?.length || 0
    const activeTreatments = treatments?.filter((t) => t.is_active).length || 0
    const inactiveTreatments = totalTreatments - activeTreatments

    // Get staff count
    const { data: assignments } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("location_id", locationId)

    const staffCount = assignments?.length || 0

    return {
      totalTreatments,
      activeTreatments,
      inactiveTreatments,
      staffCount,
    }
  } catch (error) {
    console.error("Error in getLocationStats:", error)
    return {
      totalTreatments: 0,
      activeTreatments: 0,
      inactiveTreatments: 0,
      staffCount: 0,
    }
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<StaffMember[]> {
  try {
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
          role,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error fetching location staff:", error)
      return []
    }

    return (
      data?.map((assignment) => ({
        id: assignment.user_profiles.id,
        user_id: assignment.user_id,
        first_name: assignment.user_profiles.first_name,
        last_name: assignment.user_profiles.last_name,
        email: assignment.user_profiles.email,
        role: assignment.user_profiles.role,
        is_active: assignment.user_profiles.is_active,
        assigned_at: assignment.assigned_at,
      })) || []
    )
  } catch (error) {
    console.error("Error in getLocationStaff:", error)
    return []
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    // Get all users who are staff (aesthetician or consultant) and not admin/office
    const { data: allStaff, error: staffError } = await supabase
      .from("user_profiles")
      .select("*")
      .in("role", ["aesthetician", "consultant"])
      .eq("is_active", true)

    if (staffError) {
      console.error("Error fetching staff users:", staffError)
      return []
    }

    // Get all user assignments
    const { data: assignments, error: assignmentError } = await supabase
      .from("user_location_assignments")
      .select("user_id")

    if (assignmentError) {
      console.error("Error fetching assignments:", assignmentError)
      return []
    }

    const assignedUserIds = new Set(assignments?.map((a) => a.user_id) || [])

    // Filter out assigned users
    const unassignedUsers = allStaff?.filter((user) => !assignedUserIds.has(user.id)) || []

    return unassignedUsers.map((user) => ({
      ...user,
      full_name: `${user.first_name} ${user.last_name}`,
    }))
  } catch (error) {
    console.error("Error in getUnassignedUsers:", error)
    return []
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_at: new Date().toISOString(),
    })

    if (error) {
      console.error("Error assigning user to location:", error)
      return { success: false, error: error.message }
    }

    // Update user's current location if they don't have one
    const { data: user } = await supabase.from("user_profiles").select("current_location_id").eq("id", userId).single()

    if (user && !user.current_location_id) {
      await supabase.from("user_profiles").update({ current_location_id: locationId }).eq("id", userId)
    }

    return { success: true }
  } catch (error) {
    console.error("Error in assignUserToLocation:", error)
    return { success: false, error: "Failed to assign user" }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error removing user from location:", error)
      return { success: false, error: error.message }
    }

    // Clear current location if this was their current location
    const { data: user } = await supabase.from("user_profiles").select("current_location_id").eq("id", userId).single()

    if (user && user.current_location_id === locationId) {
      // Get their remaining locations
      const { data: remainingAssignments } = await supabase
        .from("user_location_assignments")
        .select("location_id")
        .eq("user_id", userId)
        .limit(1)

      const newCurrentLocation = remainingAssignments?.[0]?.location_id || null

      await supabase.from("user_profiles").update({ current_location_id: newCurrentLocation }).eq("id", userId)
    }

    return { success: true }
  } catch (error) {
    console.error("Error in removeUserFromLocation:", error)
    return { success: false, error: "Failed to remove user" }
  }
}

// Get all users with assignments
export async function getAllUsersWithAssignments(): Promise<UserProfile[]> {
  try {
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
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error fetching users with assignments:", error)
      return []
    }

    return (
      data?.map((user) => ({
        ...user,
        full_name: `${user.first_name} ${user.last_name}`,
      })) || []
    )
  } catch (error) {
    console.error("Error in getAllUsersWithAssignments:", error)
    return []
  }
}

// Copy treatments to location
export async function copyTreatmentsToLocation(
  fromLocationId: string,
  toLocationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get treatments from source location
    const { data: sourceTreatments, error: fetchError } = await supabase
      .from("location_treatments")
      .select("treatment_id, price, duration_minutes, is_active")
      .eq("location_id", fromLocationId)

    if (fetchError) {
      console.error("Error fetching source treatments:", fetchError)
      return { success: false, error: fetchError.message }
    }

    if (sourceTreatments && sourceTreatments.length > 0) {
      // Copy treatments to destination location
      const treatmentData = sourceTreatments.map((treatment) => ({
        location_id: toLocationId,
        treatment_id: treatment.treatment_id,
        price: treatment.price,
        duration_minutes: treatment.duration_minutes,
        is_active: treatment.is_active,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error } = await supabase.from("location_treatments").upsert(treatmentData, {
        onConflict: "location_id,treatment_id",
      })

      if (error) {
        console.error("Error copying treatments:", error)
        return { success: false, error: error.message }
      }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in copyTreatmentsToLocation:", error)
    return { success: false, error: "Failed to copy treatments" }
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string): Promise<any> {
  try {
    console.log("🔍 Debugging location staff for:", locationId)

    // Get location info
    const { data: location } = await supabase.from("locations").select("*").eq("id", locationId).single()

    // Get assignments for this location
    const { data: assignments } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles (*)
      `)
      .eq("location_id", locationId)

    // Test query - direct user profiles
    const { data: testQuery } = await supabase.from("user_profiles").select("*").eq("is_active", true)

    // Alternative query
    const { data: altQuery } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("location_id", locationId)

    const debugInfo = {
      location,
      assignments: assignments || [],
      testQuery: testQuery || [],
      altQuery: altQuery || [],
    }

    console.log("🔍 Debug info:", debugInfo)
    return debugInfo
  } catch (error) {
    console.error("Error in debugLocationStaff:", error)
    return { error: error.message }
  }
}
