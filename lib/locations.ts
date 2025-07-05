"use server"

import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export interface Location {
  id: string
  name: string
  timezone: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CreateLocationData {
  name: string
  timezone?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  phone?: string
  email?: string
}

export interface UpdateLocationData extends Partial<CreateLocationData> {
  id: string
  isActive?: boolean
}

export interface UserLocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
  location?: Location
  user?: {
    first_name: string
    last_name: string
    email: string
    role: string
  }
}

export async function createLocation(locationData: CreateLocationData) {
  try {
    const { data, error } = await supabaseAdmin
      .from("locations")
      .insert({
        name: locationData.name,
        timezone: locationData.timezone || "America/New_York",
        address: locationData.address || null,
        city: locationData.city || null,
        state: locationData.state || null,
        zip_code: locationData.zipCode || null,
        phone: locationData.phone || null,
        email: locationData.email || null,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    return { error: "Failed to create location" }
  }
}

export async function getAllLocations() {
  try {
    const { data: locations, error: locationsError } = await supabaseAdmin
      .from("locations")
      .select("*")
      .order("created_at", { ascending: false })

    if (locationsError) {
      return { error: locationsError.message }
    }

    // Get staff count for each location
    const locationsWithStats = await Promise.all(
      locations.map(async (location) => {
        const { data: assignments, error: assignmentError } = await supabaseAdmin
          .from("user_location_assignments")
          .select("id")
          .eq("location_id", location.id)

        return {
          ...location,
          staff_count: assignmentError ? 0 : assignments?.length || 0,
        }
      }),
    )

    return { success: true, locations: locationsWithStats }
  } catch (error) {
    return { error: "Failed to fetch locations" }
  }
}

export async function updateLocation(locationData: UpdateLocationData) {
  try {
    const { id, ...updateData } = locationData

    const updatePayload: any = {}
    if (updateData.name) updatePayload.name = updateData.name
    if (updateData.timezone) updatePayload.timezone = updateData.timezone
    if (updateData.address !== undefined) updatePayload.address = updateData.address || null
    if (updateData.city !== undefined) updatePayload.city = updateData.city || null
    if (updateData.state !== undefined) updatePayload.state = updateData.state || null
    if (updateData.zipCode !== undefined) updatePayload.zip_code = updateData.zipCode || null
    if (updateData.phone !== undefined) updatePayload.phone = updateData.phone || null
    if (updateData.email !== undefined) updatePayload.email = updateData.email || null
    if (typeof updateData.isActive === "boolean") updatePayload.is_active = updateData.isActive

    const { error } = await supabaseAdmin.from("locations").update(updatePayload).eq("id", id)

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    return { error: "Failed to update location" }
  }
}

export async function deactivateLocation(locationId: string) {
  try {
    // Use the safe deactivation function
    const { data, error } = await supabaseAdmin.rpc("safely_deactivate_location", {
      location_id: locationId,
    })

    if (error) {
      return { error: error.message }
    }

    if (!data.success) {
      return { error: data.error }
    }

    return {
      success: true,
      message: `Location "${data.location_name}" deactivated successfully. ${data.affected_users} users were affected.`,
    }
  } catch (error) {
    return { error: "Failed to deactivate location" }
  }
}

export async function getLocationStaff(locationId: string) {
  try {
    const { data: assignments, error } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles(
          id,
          email,
          first_name,
          last_name,
          role,
          created_at
        )
      `)
      .eq("location_id", locationId)
      .order("assigned_at", { ascending: false })

    if (error) {
      return { error: error.message }
    }

    // Transform the data to flatten the user profile information
    const staff =
      assignments
        ?.map((assignment) => ({
          id: assignment.user_profiles?.id,
          user_id: assignment.user_id,
          location_id: assignment.location_id,
          assigned_at: assignment.assigned_at,
          assigned_by: assignment.assigned_by,
          email: assignment.user_profiles?.email,
          first_name: assignment.user_profiles?.first_name,
          last_name: assignment.user_profiles?.last_name,
          role: assignment.user_profiles?.role,
          created_at: assignment.user_profiles?.created_at,
        }))
        .filter((staff) => staff.id) || []

    return { success: true, staff }
  } catch (error) {
    return { error: "Failed to fetch location staff" }
  }
}

export async function getUserLocations(userId: string) {
  try {
    const { data: assignments, error } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        *,
        locations(*)
      `)
      .eq("user_id", userId)

    if (error) {
      return { error: error.message }
    }

    const locations = assignments?.map((assignment) => assignment.locations).filter(Boolean) || []

    return { success: true, locations }
  } catch (error) {
    return { error: "Failed to fetch user locations" }
  }
}

export async function assignUserToLocation(userId: string, locationId: string, assignedBy?: string) {
  try {
    // Check if assignment already exists
    const { data: existing, error: checkError } = await supabaseAdmin
      .from("user_location_assignments")
      .select("id")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      return { error: checkError.message }
    }

    if (existing) {
      return { error: "User is already assigned to this location" }
    }

    const { error } = await supabaseAdmin.from("user_location_assignments").insert({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignedBy || null,
    })

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    return { error: "Failed to assign user to location" }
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
    return { error: "Failed to remove user from location" }
  }
}

export async function setUserCurrentLocation(userId: string, locationId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("user_profiles")
      .update({ current_location_id: locationId })
      .eq("id", userId)

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    return { error: "Failed to set current location" }
  }
}

export async function getAllUsers() {
  try {
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false })

    if (profileError) {
      return { error: profileError.message }
    }

    return { success: true, users: profiles || [] }
  } catch (error) {
    return { error: "Failed to fetch users" }
  }
}

export async function getUnassignedUsers() {
  try {
    // Get users who are aesthetician or consultant but not assigned to any location
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("id, email, first_name, last_name, role, created_at")
      .in("role", ["aesthetician", "consultant"])

    if (profileError) {
      return { error: profileError.message }
    }

    // Get all user assignments
    const { data: assignments, error: assignmentError } = await supabaseAdmin
      .from("user_location_assignments")
      .select("user_id")

    if (assignmentError) {
      return { error: assignmentError.message }
    }

    const assignedUserIds = assignments?.map((a) => a.user_id) || []
    const unassignedUsers = profiles?.filter((user) => !assignedUserIds.includes(user.id)) || []

    return { success: true, users: unassignedUsers }
  } catch (error) {
    return { error: "Failed to fetch unassigned users" }
  }
}

// Legacy function for backward compatibility - now uses the new system
export async function assignStaffToLocation(userId: string, locationId: string) {
  if (!locationId) {
    // Remove all assignments for this user
    const { error } = await supabaseAdmin.from("user_location_assignments").delete().eq("user_id", userId)

    if (error) {
      return { error: error.message }
    }

    // Clear current location
    await supabaseAdmin.from("user_profiles").update({ current_location_id: null }).eq("id", userId)

    return { success: true }
  }

  return assignUserToLocation(userId, locationId)
}
