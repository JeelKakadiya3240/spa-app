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

export interface UserWithAssignments extends UserProfile {
  assignments: Array<{
    location_id: string
    location_name: string
    assigned_at: string
    assigned_by?: string
  }>
  assignment_status: "assigned" | "unassigned"
  primary_location?: string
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

    // Get staff count for each location using a more reliable method
    const locationsWithStats = await Promise.all(
      (locations || []).map(async (location) => {
        try {
          const { data: assignments, error: assignmentError } = await supabaseAdmin
            .from("user_location_assignments")
            .select("user_id")
            .eq("location_id", location.id)

          const staffCount = assignmentError ? 0 : assignments?.length || 0

          return {
            ...location,
            staff_count: staffCount,
          }
        } catch (error) {
          console.error(`Error getting staff count for location ${location.id}:`, error)
          return {
            ...location,
            staff_count: 0,
          }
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
    console.log("=== getLocationStaff called ===")
    console.log("Location ID:", locationId)

    // First, verify the location exists
    const { data: location, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("id, name")
      .eq("id", locationId)
      .single()

    if (locationError) {
      console.error("Location verification error:", locationError)
      return { error: `Location not found: ${locationError.message}` }
    }

    console.log("Location found:", location)

    // Try multiple query approaches to ensure we get the data

    // Approach 1: Direct join with explicit column selection
    const { data: assignments1, error: error1 } = await supabaseAdmin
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

    console.log("Approach 1 - Direct join result:", { data: assignments1, error: error1 })

    // Approach 2: Separate queries if the join fails
    let assignments2 = null
    let error2 = null

    if (error1 || !assignments1 || assignments1.length === 0) {
      console.log("Trying approach 2 - separate queries")

      const { data: assignmentData, error: assignmentError } = await supabaseAdmin
        .from("user_location_assignments")
        .select("*")
        .eq("location_id", locationId)
        .order("assigned_at", { ascending: false })

      if (assignmentError) {
        error2 = assignmentError
        console.error("Assignment query error:", assignmentError)
      } else if (assignmentData && assignmentData.length > 0) {
        const userIds = assignmentData.map((a) => a.user_id)

        const { data: userData, error: userError } = await supabaseAdmin
          .from("user_profiles")
          .select("*")
          .in("id", userIds)

        if (userError) {
          error2 = userError
          console.error("User query error:", userError)
        } else {
          // Combine the data manually
          assignments2 = assignmentData
            .map((assignment) => {
              const userProfile = userData?.find((user) => user.id === assignment.user_id)
              return {
                ...assignment,
                user_profiles: userProfile,
              }
            })
            .filter((a) => a.user_profiles)
        }
      }
    }

    console.log("Approach 2 result:", { data: assignments2, error: error2 })

    // Use whichever approach worked
    const assignments = assignments1 && assignments1.length > 0 ? assignments1 : assignments2
    const finalError = error1 && error2 ? error1 : null

    if (finalError && (!assignments || assignments.length === 0)) {
      console.error("Both approaches failed:", { error1, error2 })
      return { error: `Failed to fetch staff: ${finalError.message}` }
    }

    console.log("Final assignments data:", JSON.stringify(assignments, null, 2))

    // Transform the data to flatten the user profile information
    const staff: StaffMember[] = []

    if (assignments && assignments.length > 0) {
      for (const assignment of assignments) {
        const userProfile = assignment.user_profiles

        if (userProfile) {
          const staffMember: StaffMember = {
            id: userProfile.id,
            user_id: assignment.user_id,
            location_id: assignment.location_id,
            assigned_at: assignment.assigned_at,
            assigned_by: assignment.assigned_by,
            email: userProfile.email,
            first_name: userProfile.first_name,
            last_name: userProfile.last_name,
            role: userProfile.role,
            is_active: userProfile.is_active ?? true, // Default to true if undefined
            created_at: userProfile.created_at,
          }
          staff.push(staffMember)
        } else {
          console.warn("Assignment without user profile:", assignment)
        }
      }
    }

    console.log("Processed staff data:", JSON.stringify(staff, null, 2))
    console.log("Staff count:", staff.length)

    return { success: true, staff }
  } catch (error) {
    console.error("Get location staff exception:", error)
    return { error: "Failed to fetch location staff" }
  }
}

export async function getAllUsersWithAssignments() {
  try {
    console.log("=== getAllUsersWithAssignments called ===")

    // Get all users (aestheticians, consultants, and others)
    const { data: users, error: usersError } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .order("role", { ascending: true })
      .order("first_name", { ascending: true })

    if (usersError) {
      console.error("Get users error:", usersError)
      return { error: usersError.message }
    }

    // Get all assignments with location information
    const { data: assignments, error: assignmentsError } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        user_id,
        location_id,
        assigned_at,
        assigned_by,
        locations!inner (
          id,
          name,
          is_active
        )
      `)

    if (assignmentsError) {
      console.error("Get assignments error:", assignmentsError)
      return { error: assignmentsError.message }
    }

    // Get all locations for reference
    const { data: locations, error: locationsError } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (locationsError) {
      console.error("Get locations error:", locationsError)
      return { error: locationsError.message }
    }

    // Combine users with their assignments
    const usersWithAssignments: UserWithAssignments[] = (users || []).map((user) => {
      const userAssignments = (assignments || [])
        .filter((assignment) => assignment.user_id === user.id)
        .map((assignment) => ({
          location_id: assignment.location_id,
          location_name: assignment.locations?.name || "Unknown Location",
          assigned_at: assignment.assigned_at,
          assigned_by: assignment.assigned_by,
        }))

      const assignmentStatus: "assigned" | "unassigned" = userAssignments.length > 0 ? "assigned" : "unassigned"

      const primaryLocation = userAssignments.length > 0 ? userAssignments[0].location_name : undefined

      return {
        ...user,
        assignments: userAssignments,
        assignment_status: assignmentStatus,
        primary_location: primaryLocation,
      }
    })

    console.log("Users with assignments processed:", usersWithAssignments.length)

    return {
      success: true,
      users: usersWithAssignments,
      locations: locations || [],
    }
  } catch (error) {
    console.error("Get all users with assignments exception:", error)
    return { error: "Failed to fetch users with assignments" }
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
    console.log("=== assignUserToLocation called ===")
    console.log("User ID:", userId)
    console.log("Location ID:", locationId)
    console.log("Assigned by:", assignedBy)

    // Verify user exists and is eligible
    const { data: user, error: userError } = await supabaseAdmin
      .from("user_profiles")
      .select("id, email, first_name, last_name, role, is_active")
      .eq("id", userId)
      .single()

    if (userError) {
      console.error("User verification error:", userError)
      return { error: `User not found: ${userError.message}` }
    }

    // Default is_active to true if it's undefined (for backward compatibility)
    const isUserActive = user.is_active ?? true

    if (!isUserActive) {
      return { error: "Cannot assign inactive user to location" }
    }

    console.log("User found:", user)

    // Verify location exists
    const { data: location, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("id, name, is_active")
      .eq("id", locationId)
      .single()

    if (locationError) {
      console.error("Location verification error:", locationError)
      return { error: `Location not found: ${locationError.message}` }
    }

    if (!location.is_active) {
      return { error: "Cannot assign user to inactive location" }
    }

    console.log("Location found:", location)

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

    // Create the assignment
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

    console.log("Assignment created successfully:", data)
    return { success: true }
  } catch (error) {
    console.error("Assign user to location exception:", error)
    return { error: "Failed to assign user to location" }
  }
}

export async function removeUserFromLocation(userId: string, locationId: string) {
  try {
    console.log("=== removeUserFromLocation called ===")
    console.log("User ID:", userId)
    console.log("Location ID:", locationId)

    const { error } = await supabaseAdmin
      .from("user_location_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Remove user from location error:", error)
      return { error: error.message }
    }

    console.log("User removed from location successfully")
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
    console.log("=== getUnassignedUsers called ===")

    // Get all users who are aesthetician or consultant and active
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("id, email, first_name, last_name, role, created_at, is_active")
      .in("role", ["aesthetician", "consultant"])

    if (profileError) {
      console.error("Get profiles error:", profileError)
      return { error: profileError.message }
    }

    // Filter for active users (default to true if is_active is undefined)
    const activeProfiles = profiles?.filter((user) => user.is_active ?? true) || []

    console.log("All eligible users:", activeProfiles)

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
    const unassignedUsers = activeProfiles?.filter((user) => !assignedUserIds.includes(user.id)) || []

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

    // Test the exact query used in getLocationStaff
    const { data: testQuery, error: testError } = await supabaseAdmin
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

    console.log("Test query result:", testQuery)
    if (testError) console.log("Test query error:", testError)

    // Test alternative query without inner join
    const { data: altQuery, error: altError } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        user_id,
        location_id,
        assigned_at,
        assigned_by,
        user_profiles (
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

    console.log("Alternative query result:", altQuery)
    if (altError) console.log("Alternative query error:", altError)

    return { success: true, debug: { location, assignments, profiles, joinedData, testQuery, altQuery } }
  } catch (error) {
    console.error("Debug exception:", error)
    return { error: "Debug failed" }
  }
}
