import { supabase } from "./supabase"

export interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string | null
  phone: string | null
  email: string | null
  timezone: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_categories: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  location_id?: string | null
  price?: number
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
}

export interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  duration: number
  price: number
  treatment_categories: string | null
  location_id: string | null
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
  treatment?: Treatment
}

export interface LocationTreatmentUpdate {
  treatment_id: string
  is_active: boolean
  price?: number | null
  duration_minutes?: number | null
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
  location_id: string
  first_name: string
  last_name: string
  email: string
  role: string
  is_active: boolean
  assigned_at: string
}

export interface UserLocationAssignment {
  user_id: string
  location_id: string
  assigned_at: string
  user_profiles?: {
    id: string
    email: string
    first_name: string
    last_name: string
    role: string
    is_active: boolean
  }
}

export interface LocationWithStats extends Location {
  staff_count: number
  treatment_count: number
  addon_count: number
}

// Get all locations
export async function getAllLocations(): Promise<{ success: boolean; locations: Location[]; error?: string }> {
  try {
    const { data, error } = await supabase.from("locations").select("*").order("name")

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
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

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
export async function getLocationById(locationId: string): Promise<Location | null> {
  try {
    const { data, error } = await supabase.from("locations").select("*").eq("id", locationId).single()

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
export async function createLocation(
  locationData: Omit<Location, "id" | "created_at" | "updated_at">,
): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .insert({
        ...locationData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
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
  locationId: string,
  updates: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
): Promise<{ success: boolean; location?: Location; error?: string }> {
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
      return { success: false, error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Error in updateLocation:", error)
    return { success: false, error: "Failed to update location" }
  }
}

// Delete location
export async function deleteLocation(locationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("locations").delete().eq("id", locationId)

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

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<any[]> {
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
      .order("first_name")

    if (error) {
      console.error("Error fetching users with assignments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getAllUsersWithAssignments:", error)
    return []
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<Treatment[]> {
  try {
    const { data, error } = await supabase
      .from("treatments")
      .select("*")
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("name")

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

// Get available treatments for a location
export async function getAvailableLocationTreatments(locationId: string): Promise<Treatment[]> {
  try {
    const { data, error } = await supabase
      .from("treatments")
      .select("*")
      .or(`location_id.eq.${locationId},location_id.is.null`)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching available location treatments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableLocationTreatments:", error)
    return []
  }
}

// Get available treatments (all treatments that can be assigned to locations)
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
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableTreatments:", error)
    return []
  }
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string): Promise<TreatmentAddon[]> {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .or(`location_id.eq.${locationId},location_id.is.null`)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching available location addons:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getAvailableLocationAddons:", error)
    return []
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<TreatmentAddon[]> {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("name")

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

// Update location treatments
export async function updateLocationTreatments(
  locationId: string,
  treatmentIds: string[],
): Promise<{ success: boolean; error?: string }> {
  try {
    // This would typically involve updating a junction table or treatment assignments
    // For now, we'll update the treatments to be associated with this location
    const { error } = await supabase.from("treatments").update({ location_id: locationId }).in("id", treatmentIds)

    if (error) {
      console.error("Error updating location treatments:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateLocationTreatments:", error)
    return { success: false, error: "Failed to update location treatments" }
  }
}

// Copy treatments to location
export async function copyTreatmentsToLocation(
  sourceLocationId: string,
  targetLocationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get treatments from source location
    const { data: sourceTreatments, error: fetchError } = await supabase
      .from("treatments")
      .select("*")
      .eq("location_id", sourceLocationId)
      .eq("is_active", true)

    if (fetchError) {
      console.error("Error fetching source treatments:", fetchError)
      return { success: false, error: fetchError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return { success: true } // Nothing to copy
    }

    // Create new treatments for target location
    const newTreatments = sourceTreatments.map((treatment) => ({
      name: treatment.name,
      description: treatment.description,
      duration: treatment.duration,
      base_price: treatment.base_price,
      treatment_categories: treatment.treatment_categories,
      location_id: targetLocationId,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    const { error: insertError } = await supabase.from("treatments").insert(newTreatments)

    if (insertError) {
      console.error("Error copying treatments:", insertError)
      return { success: false, error: insertError.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in copyTreatmentsToLocation:", error)
    return { success: false, error: "Failed to copy treatments" }
  }
}

// Update location treatment
export async function updateLocationTreatment(
  treatmentId: string,
  updates: Partial<Treatment>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("treatments")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", treatmentId)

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

// Update location addon
export async function updateLocationAddon(
  addonId: string,
  updates: Partial<TreatmentAddon>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from("treatment_addons")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", addonId)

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
export async function getLocationStats(
  locationId: string,
): Promise<{ staff_count: number; treatment_count: number; addon_count: number }> {
  try {
    const [staffResult, treatmentResult, addonResult] = await Promise.all([
      supabase.from("user_location_assignments").select("user_id", { count: "exact" }).eq("location_id", locationId),
      supabase.from("treatments").select("id", { count: "exact" }).eq("location_id", locationId).eq("is_active", true),
      supabase
        .from("treatment_addons")
        .select("id", { count: "exact" })
        .eq("location_id", locationId)
        .eq("is_active", true),
    ])

    return {
      staff_count: staffResult.count || 0,
      treatment_count: treatmentResult.count || 0,
      addon_count: addonResult.count || 0,
    }
  } catch (error) {
    console.error("Error in getLocationStats:", error)
    return { staff_count: 0, treatment_count: 0, addon_count: 0 }
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<StaffMember[]> {
  try {
    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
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
      return []
    }

    // Transform the data to match StaffMember interface
    return (data || []).map((assignment) => ({
      id: assignment.user_profiles.id,
      user_id: assignment.user_id,
      location_id: assignment.location_id,
      first_name: assignment.user_profiles.first_name,
      last_name: assignment.user_profiles.last_name,
      email: assignment.user_profiles.email,
      role: assignment.user_profiles.role,
      is_active: assignment.user_profiles.is_active,
      assigned_at: assignment.assigned_at,
    }))
  } catch (error) {
    console.error("Error in getLocationStaff:", error)
    return []
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    // Get all users
    const { data: allUsers, error: usersError } = await supabase.from("user_profiles").select("*").eq("is_active", true)

    if (usersError) {
      console.error("Error fetching users:", usersError)
      return []
    }

    // Get all user assignments
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("user_id")

    if (assignmentsError) {
      console.error("Error fetching assignments:", assignmentsError)
      return []
    }

    const assignedUserIds = new Set((assignments || []).map((a) => a.user_id))

    // Filter out assigned users
    return (allUsers || []).filter((user) => !assignedUserIds.has(user.id))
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

    return { success: true }
  } catch (error) {
    console.error("Error in assignUserToLocation:", error)
    return { success: false, error: "Failed to assign user to location" }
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

    return { success: true }
  } catch (error) {
    console.error("Error in removeUserFromLocation:", error)
    return { success: false, error: "Failed to remove user from location" }
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string): Promise<any> {
  try {
    const [location, assignments, testQuery, altQuery] = await Promise.all([
      supabase.from("locations").select("*").eq("id", locationId).single(),
      supabase.from("user_location_assignments").select("*").eq("location_id", locationId),
      supabase
        .from("user_location_assignments")
        .select(`
          *,
          user_profiles(*)
        `)
        .eq("location_id", locationId),
      supabase
        .from("user_profiles")
        .select(`
          *,
          user_location_assignments!inner(location_id)
        `)
        .eq("user_location_assignments.location_id", locationId),
    ])

    return {
      location: location.data,
      assignments: assignments.data,
      testQuery: testQuery.data,
      altQuery: altQuery.data,
    }
  } catch (error) {
    console.error("Error in debugLocationStaff:", error)
    return { error: "Failed to debug location staff" }
  }
}
