import { supabase } from "./supabaseClient"

export interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  slug: string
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
  price: number
  duration_minutes: number
  created_at: string
  updated_at: string
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_active: boolean
  price: number
  created_at: string
  updated_at: string
}

export interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  base_duration_minutes: number
  category: string
  is_active: boolean
  created_at: string
  updated_at: string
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
export async function getAllLocations(): Promise<Location[]> {
  try {
    const { data, error } = await supabase.from("locations").select("*").order("name")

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
export async function getLocationById(locationId: string): Promise<Location | null> {
  try {
    const { data, error } = await supabase.from("locations").select("*").eq("id", locationId).single()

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

// Create location
export async function createLocation(
  locationData: Omit<Location, "id" | "created_at" | "updated_at">,
): Promise<Location> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .insert([
        {
          ...locationData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in createLocation:", error)
    throw error
  }
}

// Update location
export async function updateLocation(locationId: string, updates: Partial<Location>): Promise<Location> {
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
      throw error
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
      throw error
    }
  } catch (error) {
    console.error("Error in deleteLocation:", error)
    throw error
  }
}

// Get location treatments
export async function getLocationTreatments(
  locationId: string,
): Promise<(LocationTreatment & { treatment: Treatment })[]> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        *,
        treatments:treatment_id (*)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("Error fetching location treatments:", error)
      throw error
    }

    return (
      data?.map((item) => ({
        ...item,
        treatment: item.treatments,
      })) || []
    )
  } catch (error) {
    console.error("Error in getLocationTreatments:", error)
    throw error
  }
}

// Get available treatments (not assigned to location)
export async function getAvailableTreatments(locationId: string): Promise<Treatment[]> {
  try {
    // Get all treatments
    const { data: allTreatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select("*")
      .eq("is_active", true)

    if (treatmentsError) {
      console.error("Error fetching treatments:", treatmentsError)
      throw treatmentsError
    }

    // Get assigned treatments for this location
    const { data: assignedTreatments, error: assignedError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (assignedError) {
      console.error("Error fetching assigned treatments:", assignedError)
      throw assignedError
    }

    const assignedIds = assignedTreatments?.map((t) => t.treatment_id) || []
    const availableTreatments = allTreatments?.filter((t) => !assignedIds.includes(t.id)) || []

    return availableTreatments
  } catch (error) {
    console.error("Error in getAvailableTreatments:", error)
    throw error
  }
}

// Get available location treatments (active treatments for a location)
export async function getAvailableLocationTreatments(locationId: string): Promise<Treatment[]> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .select(`
        treatments:treatment_id (*)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("Error fetching available location treatments:", error)
      throw error
    }

    return data?.map((item) => item.treatments).filter(Boolean) || []
  } catch (error) {
    console.error("Error in getAvailableLocationTreatments:", error)
    throw error
  }
}

// Update location treatments
export async function updateLocationTreatments(locationId: string, treatmentIds: string[]): Promise<void> {
  try {
    // First, deactivate all current treatments for this location
    const { error: deactivateError } = await supabase
      .from("location_treatments")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("location_id", locationId)

    if (deactivateError) {
      console.error("Error deactivating location treatments:", deactivateError)
      throw deactivateError
    }

    // Then, add/reactivate the selected treatments
    if (treatmentIds.length > 0) {
      const locationTreatments = treatmentIds.map((treatmentId) => ({
        location_id: locationId,
        treatment_id: treatmentId,
        is_active: true,
        price: 0, // Default price, can be updated later
        duration_minutes: 60, // Default duration, can be updated later
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: insertError } = await supabase.from("location_treatments").upsert(locationTreatments, {
        onConflict: "location_id,treatment_id",
      })

      if (insertError) {
        console.error("Error inserting location treatments:", insertError)
        throw insertError
      }
    }
  } catch (error) {
    console.error("Error in updateLocationTreatments:", error)
    throw error
  }
}

// Update individual location treatment
export async function updateLocationTreatment(
  locationTreatmentId: string,
  updates: Partial<LocationTreatment>,
): Promise<LocationTreatment> {
  try {
    const { data, error } = await supabase
      .from("location_treatments")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationTreatmentId)
      .select()
      .single()

    if (error) {
      console.error("Error updating location treatment:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in updateLocationTreatment:", error)
    throw error
  }
}

// Get location addons
export async function getLocationAddons(locationId: string): Promise<(LocationAddon & { addon: Addon })[]> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        *,
        addons:addon_id (*)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("Error fetching location addons:", error)
      throw error
    }

    return (
      data?.map((item) => ({
        ...item,
        addon: item.addons,
      })) || []
    )
  } catch (error) {
    console.error("Error in getLocationAddons:", error)
    throw error
  }
}

// Get available location addons (active addons for a location)
export async function getAvailableLocationAddons(locationId: string): Promise<Addon[]> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .select(`
        addons:addon_id (*)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (error) {
      console.error("Error fetching available location addons:", error)
      throw error
    }

    return data?.map((item) => item.addons).filter(Boolean) || []
  } catch (error) {
    console.error("Error in getAvailableLocationAddons:", error)
    throw error
  }
}

// Update individual location addon
export async function updateLocationAddon(
  locationAddonId: string,
  updates: Partial<LocationAddon>,
): Promise<LocationAddon> {
  try {
    const { data, error } = await supabase
      .from("location_addons")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", locationAddonId)
      .select()
      .single()

    if (error) {
      console.error("Error updating location addon:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in updateLocationAddon:", error)
    throw error
  }
}

// Copy treatments to location
export async function copyTreatmentsToLocation(fromLocationId: string, toLocationId: string): Promise<void> {
  try {
    // Get treatments from source location
    const { data: sourceTreatments, error: sourceError } = await supabase
      .from("location_treatments")
      .select("treatment_id, price, duration_minutes")
      .eq("location_id", fromLocationId)
      .eq("is_active", true)

    if (sourceError) {
      console.error("Error fetching source treatments:", sourceError)
      throw sourceError
    }

    if (!sourceTreatments || sourceTreatments.length === 0) {
      return // Nothing to copy
    }

    // Create location treatments for destination
    const locationTreatments = sourceTreatments.map((treatment) => ({
      location_id: toLocationId,
      treatment_id: treatment.treatment_id,
      is_active: true,
      price: treatment.price,
      duration_minutes: treatment.duration_minutes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    const { error: insertError } = await supabase.from("location_treatments").upsert(locationTreatments, {
      onConflict: "location_id,treatment_id",
    })

    if (insertError) {
      console.error("Error copying treatments:", insertError)
      throw insertError
    }

    // Also copy addons
    const { data: sourceAddons, error: addonError } = await supabase
      .from("location_addons")
      .select("addon_id, price")
      .eq("location_id", fromLocationId)
      .eq("is_active", true)

    if (addonError) {
      console.error("Error fetching source addons:", addonError)
      throw addonError
    }

    if (sourceAddons && sourceAddons.length > 0) {
      const locationAddons = sourceAddons.map((addon) => ({
        location_id: toLocationId,
        addon_id: addon.addon_id,
        is_active: true,
        price: addon.price,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: addonInsertError } = await supabase.from("location_addons").upsert(locationAddons, {
        onConflict: "location_id,addon_id",
      })

      if (addonInsertError) {
        console.error("Error copying addons:", addonInsertError)
        throw addonInsertError
      }
    }
  } catch (error) {
    console.error("Error in copyTreatmentsToLocation:", error)
    throw error
  }
}

// Get location staff
export async function getLocationStaff(locationId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .contains("location_ids", [locationId])
      .eq("is_active", true)
      .in("role", ["aesthetician", "consultant"])
      .order("first_name")

    if (error) {
      console.error("Error fetching location staff:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getLocationStaff:", error)
    throw error
  }
}

// Debug location staff
export async function debugLocationStaff(locationId: string): Promise<any> {
  try {
    // Get all users
    const { data: allUsers, error: usersError } = await supabase.from("user_profiles").select("*").eq("is_active", true)

    if (usersError) {
      console.error("Error fetching all users:", usersError)
      throw usersError
    }

    // Get location details
    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    if (locationError) {
      console.error("Error fetching location:", locationError)
      throw locationError
    }

    // Filter users assigned to this location
    const assignedUsers = allUsers?.filter((user) => user.location_ids && user.location_ids.includes(locationId)) || []

    return {
      location,
      allUsers: allUsers || [],
      assignedUsers,
      totalUsers: allUsers?.length || 0,
      assignedCount: assignedUsers.length,
    }
  } catch (error) {
    console.error("Error in debugLocationStaff:", error)
    throw error
  }
}

// Get unassigned users
export async function getUnassignedUsers(): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)
      .in("role", ["aesthetician", "consultant"])
      .or("location_ids.is.null,location_ids.eq.{}")
      .order("first_name")

    if (error) {
      console.error("Error fetching unassigned users:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getUnassignedUsers:", error)
    throw error
  }
}

// Get all users with assignments
export async function getAllUsersWithAssignments(): Promise<any[]> {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").eq("is_active", true).order("first_name")

    if (error) {
      console.error("Error fetching users with assignments:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getAllUsersWithAssignments:", error)
    throw error
  }
}

// Assign user to location
export async function assignUserToLocation(userId: string, locationId: string): Promise<void> {
  try {
    // Get current user
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("location_ids")
      .eq("id", userId)
      .single()

    if (userError) {
      console.error("Error fetching user:", userError)
      throw userError
    }

    // Add location to user's location_ids if not already present
    const currentLocationIds = user.location_ids || []
    if (!currentLocationIds.includes(locationId)) {
      const updatedLocationIds = [...currentLocationIds, locationId]

      const { error: updateError } = await supabase
        .from("user_profiles")
        .update({
          location_ids: updatedLocationIds,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)

      if (updateError) {
        console.error("Error assigning user to location:", updateError)
        throw updateError
      }
    }
  } catch (error) {
    console.error("Error in assignUserToLocation:", error)
    throw error
  }
}

// Remove user from location
export async function removeUserFromLocation(userId: string, locationId: string): Promise<void> {
  try {
    // Get current user
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("location_ids")
      .eq("id", userId)
      .single()

    if (userError) {
      console.error("Error fetching user:", userError)
      throw userError
    }

    // Remove location from user's location_ids
    const currentLocationIds = user.location_ids || []
    const updatedLocationIds = currentLocationIds.filter((id) => id !== locationId)

    const { error: updateError } = await supabase
      .from("user_profiles")
      .update({
        location_ids: updatedLocationIds,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (updateError) {
      console.error("Error removing user from location:", updateError)
      throw updateError
    }
  } catch (error) {
    console.error("Error in removeUserFromLocation:", error)
    throw error
  }
}

// Get location stats
export async function getLocationStats(locationId: string): Promise<any> {
  try {
    // Get basic location info
    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    if (locationError) {
      console.error("Error fetching location:", locationError)
      throw locationError
    }

    // Get staff count
    const { data: staff, error: staffError } = await supabase
      .from("user_profiles")
      .select("id")
      .contains("location_ids", [locationId])
      .eq("is_active", true)
      .in("role", ["aesthetician", "consultant"])

    if (staffError) {
      console.error("Error fetching staff count:", staffError)
      throw staffError
    }

    // Get treatment count
    const { data: treatments, error: treatmentsError } = await supabase
      .from("location_treatments")
      .select("id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (treatmentsError) {
      console.error("Error fetching treatment count:", treatmentsError)
      throw treatmentsError
    }

    return {
      location,
      staffCount: staff?.length || 0,
      treatmentCount: treatments?.length || 0,
    }
  } catch (error) {
    console.error("Error in getLocationStats:", error)
    throw error
  }
}
