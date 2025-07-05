"use server"

import { createClient } from "@supabase/supabase-js"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface UserLocationAssignment {
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by: string
}

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function getAllLocations() {
  try {
    const { data: locations, error } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      return { error: error.message }
    }

    return { success: true, locations }
  } catch (error) {
    console.error("Error fetching locations:", error)
    return { error: "Failed to fetch locations" }
  }
}

export async function getLocationById(locationId: string) {
  try {
    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .eq("is_active", true)
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error fetching location:", error)
    return { error: "Failed to fetch location" }
  }
}

export async function getLocationBySlug(slug: string) {
  try {
    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error fetching location by slug:", error)
    return { error: "Failed to fetch location" }
  }
}

export async function createLocation(locationData: Omit<Location, "id" | "is_active" | "created_at" | "updated_at">) {
  try {
    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .insert({
        ...locationData,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error creating location:", error)
    return { error: "Failed to create location" }
  }
}

export async function updateLocation(locationId: string, locationData: Partial<Location>) {
  try {
    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .update(locationData)
      .eq("id", locationId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error updating location:", error)
    return { error: "Failed to update location" }
  }
}

export async function deleteLocation(locationId: string) {
  try {
    const { data: location, error } = await supabaseAdmin
      .from("locations")
      .update({ is_active: false })
      .eq("id", locationId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location }
  } catch (error) {
    console.error("Error deleting location:", error)
    return { error: "Failed to delete location" }
  }
}

export async function getAllUsersWithAssignments() {
  try {
    const { data: users, error } = await supabaseAdmin
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (
          location_id,
          assigned_at,
          locations (name, city, state)
        )
      `)
      .eq("is_active", true)
      .order("first_name", { ascending: true })

    if (error) {
      return { error: error.message }
    }

    return { success: true, users }
  } catch (error) {
    console.error("Error fetching users with assignments:", error)
    return { error: "Failed to fetch users" }
  }
}

export async function assignUserToLocation(userId: string, locationId: string, assignedBy: string) {
  try {
    // Check if assignment already exists
    const { data: existing } = await supabaseAdmin
      .from("user_location_assignments")
      .select("*")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (existing) {
      return { error: "User is already assigned to this location" }
    }

    const { data: assignment, error } = await supabaseAdmin
      .from("user_location_assignments")
      .insert({
        user_id: userId,
        location_id: locationId,
        assigned_by: assignedBy,
      })
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, assignment }
  } catch (error) {
    console.error("Error assigning user to location:", error)
    return { error: "Failed to assign user" }
  }
}

export async function removeUserFromLocation(userId: string, locationId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error removing user from location:", error)
    return { error: "Failed to remove user" }
  }
}

export async function getLocationStaff(locationId: string) {
  try {
    const { data: staff, error } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles (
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
      return { error: error.message }
    }

    return { success: true, staff }
  } catch (error) {
    console.error("Error fetching location staff:", error)
    return { error: "Failed to fetch staff" }
  }
}

export async function getUnassignedUsers() {
  try {
    const { data: users, error } = await supabaseAdmin
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (location_id)
      `)
      .eq("is_active", true)
      .order("first_name", { ascending: true })

    if (error) {
      return { error: error.message }
    }

    // Filter users who have no location assignments
    const unassignedUsers =
      users?.filter((user) => !user.user_location_assignments || user.user_location_assignments.length === 0) || []

    return { success: true, users: unassignedUsers }
  } catch (error) {
    console.error("Error fetching unassigned users:", error)
    return { error: "Failed to fetch unassigned users" }
  }
}

export async function debugLocationStaff(locationId: string) {
  try {
    console.log("Debug: Fetching staff for location:", locationId)

    const { data: assignments, error: assignmentsError } = await supabaseAdmin
      .from("user_location_assignments")
      .select("*")
      .eq("location_id", locationId)

    console.log("Debug: Raw assignments:", assignments)
    console.log("Debug: Assignments error:", assignmentsError)

    const { data: staff, error } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles (*)
      `)
      .eq("location_id", locationId)

    console.log("Debug: Staff with profiles:", staff)
    console.log("Debug: Staff error:", error)

    if (error) {
      return { error: error.message }
    }

    return { success: true, staff, debug: { assignments } }
  } catch (error) {
    console.error("Error in debug location staff:", error)
    return { error: "Failed to debug staff" }
  }
}

export async function getAvailableLocationTreatments(locationId: string) {
  try {
    const { data: locationTreatments, error } = await supabaseAdmin
      .from("location_treatments")
      .select(`
        *,
        treatments (
          id,
          name,
          description,
          base_price,
          duration,
          category,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)

    if (error) {
      return { error: error.message }
    }

    return { success: true, treatments: locationTreatments }
  } catch (error) {
    console.error("Error fetching available location treatments:", error)
    return { error: "Failed to fetch treatments" }
  }
}

export async function getAvailableLocationAddons(locationId: string) {
  try {
    const { data: locationAddons, error } = await supabaseAdmin
      .from("location_addons")
      .select(`
        *,
        treatment_addons (
          id,
          name,
          description,
          base_price,
          category,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)

    if (error) {
      return { error: error.message }
    }

    return { success: true, addons: locationAddons }
  } catch (error) {
    console.error("Error fetching available location addons:", error)
    return { error: "Failed to fetch addons" }
  }
}

export async function getLocationTreatmentConfiguration(locationId: string) {
  try {
    const [treatmentsResult, addonsResult] = await Promise.all([
      getAvailableLocationTreatments(locationId),
      getAvailableLocationAddons(locationId),
    ])

    if (treatmentsResult.error) {
      return { error: treatmentsResult.error }
    }
    if (addonsResult.error) {
      return { error: addonsResult.error }
    }

    return {
      success: true,
      treatments: treatmentsResult.treatments,
      addons: addonsResult.addons,
    }
  } catch (error) {
    console.error("Error fetching location treatment configuration:", error)
    return { error: "Failed to fetch configuration" }
  }
}

export async function copyTreatmentsToLocation(sourceLocationId: string, targetLocationId: string) {
  try {
    // Get source location treatments
    const { data: sourceTreatments, error: treatmentsError } = await supabaseAdmin
      .from("location_treatments")
      .select("*")
      .eq("location_id", sourceLocationId)

    if (treatmentsError) {
      return { error: treatmentsError.message }
    }

    // Get source location addons
    const { data: sourceAddons, error: addonsError } = await supabaseAdmin
      .from("location_addons")
      .select("*")
      .eq("location_id", sourceLocationId)

    if (addonsError) {
      return { error: addonsError.message }
    }

    // Copy treatments
    if (sourceTreatments && sourceTreatments.length > 0) {
      const treatmentInserts = sourceTreatments.map((treatment) => ({
        location_id: targetLocationId,
        treatment_id: treatment.treatment_id,
        is_available: treatment.is_available,
        price_adjustment: treatment.price_adjustment,
      }))

      const { error: insertTreatmentsError } = await supabaseAdmin
        .from("location_treatments")
        .upsert(treatmentInserts, {
          onConflict: "location_id,treatment_id",
        })

      if (insertTreatmentsError) {
        return { error: insertTreatmentsError.message }
      }
    }

    // Copy addons
    if (sourceAddons && sourceAddons.length > 0) {
      const addonInserts = sourceAddons.map((addon) => ({
        location_id: targetLocationId,
        addon_id: addon.addon_id,
        is_available: addon.is_available,
        price_adjustment: addon.price_adjustment,
      }))

      const { error: insertAddonsError } = await supabaseAdmin.from("location_addons").upsert(addonInserts, {
        onConflict: "location_id,addon_id",
      })

      if (insertAddonsError) {
        return { error: insertAddonsError.message }
      }
    }

    return {
      success: true,
      copiedTreatments: sourceTreatments?.length || 0,
      copiedAddons: sourceAddons?.length || 0,
    }
  } catch (error) {
    console.error("Error copying treatments to location:", error)
    return { error: "Failed to copy treatments" }
  }
}

export async function updateLocationTreatment(
  locationId: string,
  treatmentId: string,
  updates: {
    is_available?: boolean
    price_adjustment?: number
  },
) {
  try {
    const { data: locationTreatment, error } = await supabaseAdmin
      .from("location_treatments")
      .upsert(
        {
          location_id: locationId,
          treatment_id: treatmentId,
          ...updates,
        },
        {
          onConflict: "location_id,treatment_id",
        },
      )
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, locationTreatment }
  } catch (error) {
    console.error("Error updating location treatment:", error)
    return { error: "Failed to update treatment" }
  }
}

export async function updateLocationAddon(
  locationId: string,
  addonId: string,
  updates: {
    is_available?: boolean
    price_adjustment?: number
  },
) {
  try {
    const { data: locationAddon, error } = await supabaseAdmin
      .from("location_addons")
      .upsert(
        {
          location_id: locationId,
          addon_id: addonId,
          ...updates,
        },
        {
          onConflict: "location_id,addon_id",
        },
      )
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, locationAddon }
  } catch (error) {
    console.error("Error updating location addon:", error)
    return { error: "Failed to update addon" }
  }
}

export async function getLocationTreatments(locationId: string) {
  try {
    const { data: locationTreatments, error } = await supabaseAdmin
      .from("location_treatments")
      .select(`
        *,
        treatments (
          id,
          name,
          description,
          base_price,
          duration,
          category,
          is_active
        )
      `)
      .eq("location_id", locationId)

    if (error) {
      return { error: error.message }
    }

    return { success: true, treatments: locationTreatments }
  } catch (error) {
    console.error("Error fetching location treatments:", error)
    return { error: "Failed to fetch location treatments" }
  }
}

export async function getLocationAddons(locationId: string) {
  try {
    const { data: locationAddons, error } = await supabaseAdmin
      .from("location_addons")
      .select(`
        *,
        treatment_addons (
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
      return { error: error.message }
    }

    return { success: true, addons: locationAddons }
  } catch (error) {
    console.error("Error fetching location addons:", error)
    return { error: "Failed to fetch location addons" }
  }
}
