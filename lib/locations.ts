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

// Get all locations (alias for getAllLocations for compatibility)
export async function getLocations(): Promise<Location[]> {
  try {
    console.log("🔍 getLocations: Fetching all locations...")
    const { data, error } = await supabase.from("locations").select("*").order("name")

    if (error) {
      console.error("❌ getLocations: Error fetching locations:", error)
      return []
    }

    console.log("✅ getLocations: Successfully fetched", data?.length || 0, "locations")
    return data || []
  } catch (error) {
    console.error("❌ getLocations: Exception in getLocations:", error)
    return []
  }
}

// Get all locations
export async function getAllLocations(): Promise<{ success: boolean; locations: Location[]; error?: string }> {
  try {
    console.log("🔍 getAllLocations: Fetching all locations...")
    const { data, error } = await supabase.from("locations").select("*").order("name")

    if (error) {
      console.error("❌ getAllLocations: Error fetching locations:", error)
      return { success: false, error: error.message, locations: [] }
    }

    console.log("✅ getAllLocations: Successfully fetched", data?.length || 0, "locations")
    return { success: true, locations: data || [] }
  } catch (error) {
    console.error("❌ getAllLocations: Exception in getAllLocations:", error)
    return { success: false, error: "Failed to fetch locations", locations: [] }
  }
}

// Get active locations
export async function getActiveLocations(): Promise<Location[]> {
  try {
    console.log("🔍 getActiveLocations: Fetching active locations...")
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("❌ getActiveLocations: Error fetching active locations:", error)
      return []
    }

    console.log("✅ getActiveLocations: Successfully fetched", data?.length || 0, "active locations")
    return data || []
  } catch (error) {
    console.error("❌ getActiveLocations: Exception in getActiveLocations:", error)
    return []
  }
}

// Get location by ID
export async function getLocationById(locationId: string): Promise<Location | null> {
  try {
    console.log("🔍 getLocationById: Fetching location with ID:", locationId)
    const { data, error } = await supabase.from("locations").select("*").eq("id", locationId).single()

    if (error) {
      console.error("❌ getLocationById: Error fetching location:", error)
      return null
    }

    console.log("✅ getLocationById: Successfully fetched location:", data?.name)
    return data
  } catch (error) {
    console.error("❌ getLocationById: Exception in getLocationById:", error)
    return null
  }
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<Location | null> {
  try {
    console.log("🔍 getLocationBySlug: Fetching location with slug:", slug)
    const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

    if (error) {
      console.error("❌ getLocationBySlug: Error fetching location by slug:", error)
      return null
    }

    console.log("✅ getLocationBySlug: Successfully fetched location:", data?.name)
    return data
  } catch (error) {
    console.error("❌ getLocationBySlug: Exception in getLocationBySlug:", error)
    return null
  }
}

// Create location
export async function createLocation(
  locationData: Omit<Location, "id" | "created_at" | "updated_at">,
): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    console.log("🔍 createLocation: Creating location with data:", locationData)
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
      console.error("❌ createLocation: Error creating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ createLocation: Successfully created location:", data?.name)
    return { success: true, location: data }
  } catch (error) {
    console.error("❌ createLocation: Exception in createLocation:", error)
    return { success: false, error: "Failed to create location" }
  }
}

// Update location
export async function updateLocation(
  locationId: string,
  updates: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
): Promise<{ success: boolean; location?: Location; error?: string }> {
  try {
    console.log("🔍 updateLocation: Updating location", locationId, "with data:", updates)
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
      console.error("❌ updateLocation: Error updating location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ updateLocation: Successfully updated location:", data?.name)
    return { success: true, location: data }
  } catch (error) {
    console.error("❌ updateLocation: Exception in updateLocation:", error)
    return { success: false, error: "Failed to update location" }
  }
}

// Delete location
export async function deleteLocation(locationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 deleteLocation: Deleting location:", locationId)
    const { error } = await supabase.from("locations").delete().eq("id", locationId)

    if (error) {
      console.error("❌ deleteLocation: Error deleting location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ deleteLocation: Successfully deleted location")
    return { success: true }
  } catch (error) {
    console.error("❌ deleteLocation: Exception in deleteLocation:", error)
    return { success: false, error: "Failed to delete location" }
  }
}

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<any[]> {
  try {
    console.log("🔍 getAllUsersWithAssignments: Fetching users with assignments...")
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
      console.error("❌ getAllUsersWithAssignments: Error fetching users with assignments:", error)
      return []
    }

    console.log("✅ getAllUsersWithAssignments: Successfully fetched", data?.length || 0, "users with assignments")
    return data || []
  } catch (error) {
    console.error("❌ getAllUsersWithAssignments: Exception in getAllUsersWithAssignments:", error)
    return []
  }
}

// Get location treatments
export async function getLocationTreatments(locationId: string): Promise<Treatment[]> {
  try {
    console.log("🔍 getLocationTreatments: Fetching treatments for location:", locationId)
    const { data, error } = await supabase
      .from("treatments")
      .select("*")
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ getLocationTreatments: Error fetching location treatments:", error)
      return []
    }

    console.log("✅ getLocationTreatments: Successfully fetched", data?.length || 0, "treatments")
    return data || []
  } catch (error) {
    console.error("❌ getLocationTreatments: Exception in getLocationTreatments:", error)
    return []
  }
}

// Get available treatments for a location
export async function getAvailableLocationTreatments(locationId: string): Promise<Treatment[]> {
  try {
    console.log("🔍 getAvailableLocationTreatments: Fetching available treatments for location:", locationId)
    const { data, error } = await supabase
      .from("treatments")
      .select("*")
      .or(`location_id.eq.${locationId},location_id.is.null`)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ getAvailableLocationTreatments: Error fetching available location treatments:", error)
      return []
    }

    console.log("✅ getAvailableLocationTreatments: Successfully fetched", data?.length || 0, "available treatments")
    return data || []
  } catch (error) {
    console.error("❌ getAvailableLocationTreatments: Exception in getAvailableLocationTreatments:", error)
    return []
  }
}

// Get available treatments (all treatments that can be assigned to locations)
export async function getAvailableTreatments(): Promise<Treatment[]> {
  try {
    console.log("🔍 getAvailableTreatments: Fetching all available treatments...")
    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories(id, name, color, icon)
      `)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ getAvailableTreatments: Error fetching available treatments:", error)
      return []
    }

    console.log("✅ getAvailableTreatments: Successfully fetched", data?.length || 0, "available treatments")
    return data || []
  } catch (error) {
    console.error("❌ getAvailableTreatments: Exception in getAvailableTreatments:", error)
    return []
  }
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string): Promise<TreatmentAddon[]> {
  try {
    console.log("🔍 getAvailableLocationAddons: Fetching available addons for location:", locationId)
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .or(`location_id.eq.${locationId},location_id.is.null`)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ getAvailableLocationAddons: Error fetching available location addons:", error)
      return []
    }

    console.log("✅ getAvailableLocationAddons: Successfully fetched", data?.length || 0, "available addons")
    return data || []
  } catch (error) {
    console.error("❌ getAvailableLocationAddons: Exception in getAvailableLocationAddons:", error)
    return []
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<TreatmentAddon[]> {
  try {
    console.log("🔍 getLocationAddons: Fetching addons for location:", locationId)
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ getLocationAddons: Error fetching location addons:", error)
      return []
    }

    console.log("✅ getLocationAddons: Successfully fetched", data?.length || 0, "addons")
    return data || []
  } catch (error) {
    console.error("❌ getLocationAddons: Exception in getLocationAddons:", error)
    return []
  }
}

// Update location treatments
export async function updateLocationTreatments(
  locationId: string,
  treatmentIds: string[],
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 updateLocationTreatments: Updating treatments for location:", locationId, "with IDs:", treatmentIds)
    // This would typically involve updating a junction table or treatment assignments
    // For now, we'll update the treatments to be associated with this location
    const { error } = await supabase.from("treatments").update({ location_id: locationId }).in("id", treatmentIds)

    if (error) {
      console.error("❌ updateLocationTreatments: Error updating location treatments:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ updateLocationTreatments: Successfully updated location treatments")
    return { success: true }
  } catch (error) {
    console.error("❌ updateLocationTreatments: Exception in updateLocationTreatments:", error)
    return { success: false, error: "Failed to update location treatments" }
  }
}

// Copy treatments to location
export async function copyTreatmentsToLocation(
  sourceLocationId: string,
  targetLocationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 copyTreatmentsToLocation: Copying treatments from", sourceLocationId, "to", targetLocationId)
    // Get treatments from source location
    const { data: sourceTreatments, error: fetchError } = await supabase
      .from("treatments")
      .select("*")
      .eq("location_id", sourceLocationId)
      .eq("is_active", true)

    if (fetchError) {
      console.error("❌ copyTreatmentsToLocation: Error fetching source treatments:", fetchError)
      return { success: false, error: fetchError.message }
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      console.log("ℹ️ copyTreatmentsToLocation: No treatments to copy")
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
      console.error("❌ copyTreatmentsToLocation: Error copying treatments:", insertError)
      return { success: false, error: insertError.message }
    }

    console.log("✅ copyTreatmentsToLocation: Successfully copied", newTreatments.length, "treatments")
    return { success: true }
  } catch (error) {
    console.error("❌ copyTreatmentsToLocation: Exception in copyTreatmentsToLocation:", error)
    return { success: false, error: "Failed to copy treatments" }
  }
}

// Update location treatment
export async function updateLocationTreatment(
  treatmentId: string,
  updates: Partial<Treatment>,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 updateLocationTreatment: Updating treatment", treatmentId, "with data:", updates)
    const { error } = await supabase
      .from("treatments")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", treatmentId)

    if (error) {
      console.error("❌ updateLocationTreatment: Error updating location treatment:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ updateLocationTreatment: Successfully updated treatment")
    return { success: true }
  } catch (error) {
    console.error("❌ updateLocationTreatment: Exception in updateLocationTreatment:", error)
    return { success: false, error: "Failed to update treatment" }
  }
}

// Update location addon
export async function updateLocationAddon(
  addonId: string,
  updates: Partial<TreatmentAddon>,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 updateLocationAddon: Updating addon", addonId, "with data:", updates)
    const { error } = await supabase
      .from("treatment_addons")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", addonId)

    if (error) {
      console.error("❌ updateLocationAddon: Error updating location addon:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ updateLocationAddon: Successfully updated addon")
    return { success: true }
  } catch (error) {
    console.error("❌ updateLocationAddon: Exception in updateLocationAddon:", error)
    return { success: false, error: "Failed to update addon" }
  }
}

// Get location stats
export async function getLocationStats(
  locationId: string,
): Promise<{ staff_count: number; treatment_count: number; addon_count: number }> {
  try {
    console.log("🔍 getLocationStats: Fetching stats for location:", locationId)
    const [staffResult, treatmentResult, addonResult] = await Promise.all([
      supabase.from("user_location_assignments").select("user_id", { count: "exact" }).eq("location_id", locationId),
      supabase.from("treatments").select("id", { count: "exact" }).eq("location_id", locationId).eq("is_active", true),
      supabase
        .from("treatment_addons")
        .select("id", { count: "exact" })
        .eq("location_id", locationId)
        .eq("is_active", true),
    ])

    const stats = {
      staff_count: staffResult.count || 0,
      treatment_count: treatmentResult.count || 0,
      addon_count: addonResult.count || 0,
    }

    console.log("✅ getLocationStats: Successfully fetched stats:", stats)
    return stats
  } catch (error) {
    console.error("❌ getLocationStats: Exception in getLocationStats:", error)
    return { staff_count: 0, treatment_count: 0, addon_count: 0 }
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<StaffMember[]> {
  try {
    console.log("🔍 getLocationStaff: Fetching staff for location:", locationId)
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
      console.error("❌ getLocationStaff: Error fetching location staff:", error)
      return []
    }

    // Transform the data to match StaffMember interface
    const staff = (data || []).map((assignment) => ({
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

    console.log("✅ getLocationStaff: Successfully fetched", staff.length, "staff members")
    return staff
  } catch (error) {
    console.error("❌ getLocationStaff: Exception in getLocationStaff:", error)
    return []
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  try {
    console.log("🔍 getUnassignedUsers: Fetching unassigned users...")
    // Get all users
    const { data: allUsers, error: usersError } = await supabase.from("user_profiles").select("*").eq("is_active", true)

    if (usersError) {
      console.error("❌ getUnassignedUsers: Error fetching users:", usersError)
      return []
    }

    // Get all user assignments
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("user_id")

    if (assignmentsError) {
      console.error("❌ getUnassignedUsers: Error fetching assignments:", assignmentsError)
      return []
    }

    const assignedUserIds = new Set((assignments || []).map((a) => a.user_id))

    // Filter out assigned users
    const unassignedUsers = (allUsers || []).filter((user) => !assignedUserIds.has(user.id))
    console.log("✅ getUnassignedUsers: Successfully fetched", unassignedUsers.length, "unassigned users")
    return unassignedUsers
  } catch (error) {
    console.error("❌ getUnassignedUsers: Exception in getUnassignedUsers:", error)
    return []
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 assignUserToLocation: Assigning user", userId, "to location", locationId)
    const { error } = await supabase.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_at: new Date().toISOString(),
    })

    if (error) {
      console.error("❌ assignUserToLocation: Error assigning user to location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ assignUserToLocation: Successfully assigned user to location")
    return { success: true }
  } catch (error) {
    console.error("❌ assignUserToLocation: Exception in assignUserToLocation:", error)
    return { success: false, error: "Failed to assign user to location" }
  }
}

// Remove user from location
export async function removeUserFromLocation(
  userId: string,
  locationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("🔍 removeUserFromLocation: Removing user", userId, "from location", locationId)
    const { error } = await supabase
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ removeUserFromLocation: Error removing user from location:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ removeUserFromLocation: Successfully removed user from location")
    return { success: true }
  } catch (error) {
    console.error("❌ removeUserFromLocation: Exception in removeUserFromLocation:", error)
    return { success: false, error: "Failed to remove user from location" }
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string): Promise<any> {
  try {
    console.log("🔍 debugLocationStaff: Debugging staff for location:", locationId)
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

    const debugData = {
      location: location.data,
      assignments: assignments.data,
      testQuery: testQuery.data,
      altQuery: altQuery.data,
    }

    console.log("✅ debugLocationStaff: Debug data:", debugData)
    return debugData
  } catch (error) {
    console.error("❌ debugLocationStaff: Exception in debugLocationStaff:", error)
    return { error: "Failed to debug location staff" }
  }
}
