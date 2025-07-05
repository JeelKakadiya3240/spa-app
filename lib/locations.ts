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

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active?: boolean
  created_at: string
  current_location_id?: string
}

export interface StaffMember extends UserProfile {
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
}

export interface UserLocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
  location?: Location
  user?: UserProfile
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
      console.error("Create location error:", error)
      return { error: error.message }
    }

    return { success: true, location: data }
  } catch (error) {
    console.error("Create location exception:", error)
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
      console.error("Get locations error:", locationsError)
      return { error: locationsError.message }
    }

    // Get staff count for each location
    const locationsWithStats = await Promise.all(
      (locations || []).map(async (location) => {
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
    console.error("Get locations exception:", error)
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
      console.error("Update location error:", error)
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Update location exception:", error)
    return { error: "Failed to update location" }
  }
}

export async function deactivateLocation(locationId: string) {
  try {
    // First try to use the safe deactivation function if it exists
    const { data, error } = await supabaseAdmin.rpc("safely_deactivate_location", {
      location_id: locationId,
    })

    if (error) {
      // If the function doesn't exist, fall back to manual deactivation
      if (error.code === "42883") {
        const { error: updateError } = await supabaseAdmin
          .from("locations")
          .update({ is_active: false })
          .eq("id", locationId)

        if (updateError) {
          return { error: updateError.message }
        }

        return { success: true, message: "Location deactivated successfully" }
      }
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
    console.error("Deactivate location exception:", error)
    return { error: "Failed to deactivate location" }
  }
}

export async function getLocationStaff(locationId: string) {
  try {
    console.log("Getting staff for location:", locationId)

    // Use a more explicit query to ensure we get the data
    const { data: assignments, error } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        user_id,
        location_id,
        assigned_at,
        assigned_by,
        user_profiles!inner (
          id,
          email,
          first_name,
          last_name,
          role,
          created_at,
          is_active
        )
      `)
      .eq("location_id", locationId)
      .order("assigned_at", { ascending: false })

    if (error) {
      console.error("Get location staff error:", error)
      return { error: error.message }
    }

    console.log("Raw assignments data:", assignments)

    // Transform the data to flatten the user profile information
    const staff: StaffMember[] =
      assignments
        ?.map((assignment) => {
          const userProfile = assignment.user_profiles
          if (!userProfile) {
            console.warn("Assignment without user profile:", assignment)
            return null
          }

          return {
            id: userProfile.id,
            user_id: assignment.user_id,
            location_id: assignment.location_id,
            assigned_at: assignment.assigned_at,
            assigned_by: assignment.assigned_by,
            email: userProfile.email,
            first_name: userProfile.first_name,
            last_name: userProfile.last_name,
            role: userProfile.role,
            is_active: userProfile.is_active,
            created_at: userProfile.created_at,
          }
        })
        .filter((staff): staff is StaffMember => staff !== null) || []

    console.log("Processed staff data:", staff)

    return { success: true, staff }
  } catch (error) {
    console.error("Get location staff exception:", error)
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
      console.error("Get user locations error:", error)
      return { error: error.message }
    }

    const locations = assignments?.map((assignment) => assignment.locations).filter(Boolean) || []

    return { success: true, locations }
  } catch (error) {
    console.error("Get user locations exception:", error)
    return { error: "Failed to fetch user locations" }
  }
}

export async function assignUserToLocation(userId: string, locationId: string, assignedBy?: string) {
  try {
    console.log("Assigning user to location:", { userId, locationId, assignedBy })

    // Check if assignment already exists
    const { data: existing, error: checkError } = await supabaseAdmin
      .from("user_location_assignments")
      .select("id")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Check existing assignment error:", checkError)
      return { error: checkError.message }
    }

    if (existing) {
      return { error: "User is already assigned to this location" }
    }

    const { data, error } = await supabaseAdmin
      .from("user_location_assignments")
      .insert({
        user_id: userId,
        location_id: locationId,
        assigned_by: assignedBy || null,
        assigned_at: new Date().toISOString(),
      })
      .select()

    if (error) {
      console.error("Assign user to location error:", error)
      return { error: error.message }
    }

    console.log("Assignment created:", data)
    return { success: true }
  } catch (error) {
    console.error("Assign user to location exception:", error)
    return { error: "Failed to assign user to location" }
  }
}

export async function removeUserFromLocation(userId: string, locationId: string) {
  try {
    console.log("Removing user from location:", { userId, locationId })

    const { error } = await supabaseAdmin
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Remove user from location error:", error)
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Remove user from location exception:", error)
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
      console.error("Set user current location error:", error)
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Set user current location exception:", error)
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
      console.error("Get all users error:", profileError)
      return { error: profileError.message }
    }

    return { success: true, users: profiles || [] }
  } catch (error) {
    console.error("Get all users exception:", error)
    return { error: "Failed to fetch users" }
  }
}

export async function getUnassignedUsers() {
  try {
    console.log("Getting unassigned users...")

    // Get all users who are aesthetician or consultant
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("id, email, first_name, last_name, role, created_at, is_active")
      .in("role", ["aesthetician", "consultant"])
      .eq("is_active", true)

    if (profileError) {
      console.error("Get profiles error:", profileError)
      return { error: profileError.message }
    }

    console.log("All aestheticians and consultants:", profiles)

    // Get all user assignments
    const { data: assignments, error: assignmentError } = await supabaseAdmin
      .from("user_location_assignments")
      .select("user_id")

    if (assignmentError) {
      console.error("Get assignments error:", assignmentError)
      return { error: assignmentError.message }
    }

    console.log("All assignments:", assignments)

    const assignedUserIds = assignments?.map((a) => a.user_id) || []
    const unassignedUsers = profiles?.filter((user) => !assignedUserIds.includes(user.id)) || []

    console.log("Assigned user IDs:", assignedUserIds)
    console.log("Unassigned users:", unassignedUsers)

    return { success: true, users: unassignedUsers }
  } catch (error) {
    console.error("Get unassigned users exception:", error)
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

// Debug function to check database state
export async function debugLocationStaff(locationId: string) {
  try {
    console.log("=== DEBUG: Location Staff ===")
    console.log("Location ID:", locationId)

    // Check if location exists
    const { data: location, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("id", locationId)
      .single()

    console.log("Location:", location)
    if (locationError) console.log("Location error:", locationError)

    // Check assignments
    const { data: assignments, error: assignmentError } = await supabaseAdmin
      .from("user_location_assignments")
      .select("*")
      .eq("location_id", locationId)

    console.log("Assignments:", assignments)
    if (assignmentError) console.log("Assignment error:", assignmentError)

    // Check user profiles
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .in("role", ["aesthetician", "consultant"])

    console.log("All aestheticians/consultants:", profiles)
    if (profileError) console.log("Profile error:", profileError)

    // Check joined data
    const { data: joinedData, error: joinError } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles!inner (*)
      `)
      .eq("location_id", locationId)

    console.log("Joined data:", joinedData)
    if (joinError) console.log("Join error:", joinError)

    return { success: true, debug: { location, assignments, profiles, joinedData } }
  } catch (error) {
    console.error("Debug exception:", error)
    return { error: "Debug failed" }
  }
}
