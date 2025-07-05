"use server"

import { createClient } from "@supabase/supabase-js"
import type { UserRole } from "./user"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

interface CreateUserData {
  email: string
  password: string
  firstName: string
  lastName: string
  role: UserRole
  locationIds?: string[]
}

interface UpdateUserData {
  id: string
  email?: string
  firstName?: string
  lastName?: string
  role?: UserRole
  isActive?: boolean
  locationIds?: string[]
}

export async function createUserWithProfile(userData: CreateUserData) {
  try {
    // Create auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (authError || !authData.user) {
      return { error: authError?.message || "Failed to create user" }
    }

    // Create user profile
    const { error: profileError } = await supabaseAdmin.from("user_profiles").insert({
      id: authData.user.id,
      email: userData.email,
      role: userData.role,
      first_name: userData.firstName,
      last_name: userData.lastName,
    })

    if (profileError) {
      // Clean up auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      return { error: `Profile creation failed: ${profileError.message}` }
    }

    // Assign locations if provided (only for aesthetician and consultant)
    if (
      userData.locationIds &&
      userData.locationIds.length > 0 &&
      (userData.role === "aesthetician" || userData.role === "consultant")
    ) {
      const locationAssignments = userData.locationIds.map((locationId) => ({
        user_id: authData.user.id,
        location_id: locationId,
        assigned_by: null, // Could be set to current admin user
      }))

      const { error: assignmentError } = await supabaseAdmin
        .from("user_location_assignments")
        .insert(locationAssignments)

      if (assignmentError) {
        console.warn("Failed to assign locations:", assignmentError.message)
      } else {
        // Set first location as current location
        await supabaseAdmin
          .from("user_profiles")
          .update({ current_location_id: userData.locationIds[0] })
          .eq("id", authData.user.id)
      }
    }

    // Log user creation activity
    await logUserActivity(authData.user.id, null, "user_created", `User account created with role: ${userData.role}`)

    return { success: true, user: authData.user }
  } catch (error) {
    return { error: "An unexpected error occurred" }
  }
}

export async function getAllUsers() {
  try {
    // Get user profiles with explicit location assignments
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("*, view_all_locations")
      .order("created_at", { ascending: false })

    if (profileError) {
      return { error: profileError.message }
    }

    // Get location assignments separately to avoid relationship conflicts
    const { data: assignments, error: assignmentError } = await supabaseAdmin.from("user_location_assignments").select(`
        user_id,
        location_id,
        assigned_at,
        locations!inner(id, name, city, is_active)
      `)

    if (assignmentError) {
      console.warn("Failed to fetch location assignments:", assignmentError.message)
    }

    // Get auth users to check active status
    const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers()

    if (authError) {
      return { error: authError.message }
    }

    // Combine all data
    const usersWithStatus = profiles.map((profile) => {
      const authUser = authUsers.users.find((user) => user.id === profile.id)
      const userAssignments = assignments?.filter((a) => a.user_id === profile.id) || []
      const assignedLocations = userAssignments.map((a) => a.locations).filter(Boolean)

      // Determine effective location access
      let effectiveLocations = assignedLocations
      let locationAccess = "limited"

      // TODO: Fetch all locations
      const locations: any[] = []

      if (profile.role === "admin" || profile.role === "office" || profile.view_all_locations) {
        // Admin/office users have access to all locations
        effectiveLocations = locations || [] // You'll need to fetch all locations too
        locationAccess = "all"
      }

      return {
        ...profile,
        isActive: authUser ? !authUser.banned_until : false,
        lastSignIn: authUser?.last_sign_in_at || null,
        emailConfirmed: authUser?.email_confirmed_at ? true : false,
        assignedLocations: effectiveLocations,
        locationCount: effectiveLocations.length,
        locationAccess,
        hasAllLocationAccess: locationAccess === "all",
      }
    })

    return { success: true, users: usersWithStatus }
  } catch (error) {
    return { error: "Failed to fetch users" }
  }
}

export async function updateUserProfile(userData: UpdateUserData) {
  try {
    const { id, locationIds, ...updateData } = userData

    // Update profile
    const profileUpdates: any = {}
    if (updateData.email) profileUpdates.email = updateData.email
    if (updateData.firstName) profileUpdates.first_name = updateData.firstName
    if (updateData.lastName) profileUpdates.last_name = updateData.lastName
    if (updateData.role) profileUpdates.role = updateData.role

    if (Object.keys(profileUpdates).length > 0) {
      const { error: profileError } = await supabaseAdmin.from("user_profiles").update(profileUpdates).eq("id", id)

      if (profileError) {
        return { error: `Profile update failed: ${profileError.message}` }
      }
    }

    // Update auth user if email changed
    if (updateData.email) {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, {
        email: updateData.email,
      })

      if (authError) {
        return { error: `Auth update failed: ${authError.message}` }
      }
    }

    // Handle user activation/deactivation
    if (typeof updateData.isActive === "boolean") {
      if (updateData.isActive) {
        const { error: unbanError } = await supabaseAdmin.auth.admin.updateUserById(id, {
          ban_duration: "none",
        })
        if (unbanError) {
          return { error: `Failed to activate user: ${unbanError.message}` }
        }
        await logUserActivity(id, null, "user_activated", "User account activated")
      } else {
        const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(id, {
          ban_duration: "876000h", // 100 years
        })
        if (banError) {
          return { error: `Failed to deactivate user: ${banError.message}` }
        }
        await logUserActivity(id, null, "user_deactivated", "User account deactivated")
      }
    }

    // Handle location assignments based on role changes
    if (locationIds !== undefined || updateData.role) {
      const newRole = updateData.role || profileUpdates.role

      // If user is becoming admin/office OR locationIds is explicitly provided
      if (newRole === "admin" || newRole === "office") {
        // Remove all existing location assignments for admin/office users
        await supabaseAdmin.from("user_location_assignments").delete().eq("user_id", id)

        // Set view_all_locations to true and clear current_location_id
        await supabaseAdmin
          .from("user_profiles")
          .update({
            view_all_locations: true,
            current_location_id: null,
          })
          .eq("id", id)

        await logUserActivity(
          id,
          null,
          "role_updated",
          `User role changed to ${newRole} - granted all locations access`,
        )
      } else if (newRole === "aesthetician" || newRole === "consultant") {
        // Handle location assignments for staff users

        // Remove existing assignments first
        await supabaseAdmin.from("user_location_assignments").delete().eq("user_id", id)

        // Set view_all_locations to false
        await supabaseAdmin
          .from("user_profiles")
          .update({
            view_all_locations: false,
          })
          .eq("id", id)

        // Add new assignments if provided
        if (locationIds && locationIds.length > 0) {
          const locationAssignments = locationIds.map((locationId) => ({
            user_id: id,
            location_id: locationId,
            assigned_by: null,
          }))

          const { error: assignmentError } = await supabaseAdmin
            .from("user_location_assignments")
            .insert(locationAssignments)

          if (assignmentError) {
            return { error: `Location assignment failed: ${assignmentError.message}` }
          }

          // Update current location if user doesn't have one or it's not in new assignments
          const { data: currentUser } = await supabaseAdmin
            .from("user_profiles")
            .select("current_location_id")
            .eq("id", id)
            .single()

          if (!currentUser?.current_location_id || !locationIds.includes(currentUser.current_location_id)) {
            await supabaseAdmin.from("user_profiles").update({ current_location_id: locationIds[0] }).eq("id", id)
          }

          await logUserActivity(
            id,
            locationIds[0],
            "locations_updated",
            `Assigned to ${locationIds.length} location(s)`,
          )
        } else {
          // Clear current location if no assignments
          await supabaseAdmin.from("user_profiles").update({ current_location_id: null }).eq("id", id)
          await logUserActivity(id, null, "locations_cleared", "All location assignments removed")
        }
      }
    }

    return { success: true }
  } catch (error) {
    return { error: "An unexpected error occurred" }
  }
}

export async function deleteUser(userId: string) {
  try {
    // Log deletion before removing data
    await logUserActivity(userId, null, "user_deleted", "User account deleted")

    // Delete location assignments first
    await supabaseAdmin.from("user_location_assignments").delete().eq("user_id", userId)

    // Delete profile
    const { error: profileError } = await supabaseAdmin.from("user_profiles").delete().eq("id", userId)

    if (profileError) {
      return { error: `Failed to delete profile: ${profileError.message}` }
    }

    // Delete auth user
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (authError) {
      return { error: `Failed to delete user: ${authError.message}` }
    }

    return { success: true }
  } catch (error) {
    return { error: "An unexpected error occurred" }
  }
}

export async function resetUserPassword(userId: string, newPassword: string) {
  try {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: newPassword,
    })

    if (error) {
      return { error: error.message }
    }

    await logUserActivity(userId, null, "password_reset", "Password reset by administrator")

    return { success: true }
  } catch (error) {
    return { error: "Failed to reset password" }
  }
}

export async function getUserActivity(userId: string, locationId?: string, limit = 50) {
  try {
    let query = supabaseAdmin
      .from("user_activity")
      .select(`
        id,
        user_id,
        location_id,
        activity_type,
        activity_description,
        metadata,
        created_at,
        locations(name, city)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit)

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: activities, error } = await query

    if (error) {
      return { error: error.message }
    }

    // Transform the data to match expected format
    const transformedActivities =
      activities?.map((activity) => ({
        ...activity,
        location: activity.locations,
      })) || []

    return { success: true, activities: transformedActivities }
  } catch (error) {
    return { error: "Failed to fetch user activity" }
  }
}

export async function getLocationActivity(locationId: string, limit = 100) {
  try {
    const { data: activities, error } = await supabaseAdmin
      .from("user_activity")
      .select(`
        id,
        user_id,
        location_id,
        activity_type,
        activity_description,
        metadata,
        created_at,
        user_profiles(first_name, last_name, email, role)
      `)
      .eq("location_id", locationId)
      .order("created_at", { ascending: false })
      .limit(limit)

    if (error) {
      return { error: error.message }
    }

    // Transform the data to match expected format
    const transformedActivities =
      activities?.map((activity) => ({
        ...activity,
        user: activity.user_profiles,
      })) || []

    return { success: true, activities: transformedActivities }
  } catch (error) {
    return { error: "Failed to fetch location activity" }
  }
}

export async function logUserActivity(
  userId: string,
  locationId: string | null,
  activityType: string,
  description: string,
  metadata?: any,
) {
  try {
    await supabaseAdmin.from("user_activity").insert({
      user_id: userId,
      location_id: locationId,
      activity_type: activityType,
      activity_description: description,
      metadata: metadata || null,
    })
  } catch (error) {
    console.error("Failed to log user activity:", error)
  }
}

export async function getUserLocationStats(userId: string) {
  try {
    const { data: activities, error } = await supabaseAdmin
      .from("user_activity")
      .select(`
        location_id,
        activity_type,
        locations(name, city)
      `)
      .eq("user_id", userId)
      .not("location_id", "is", null)

    if (error) {
      return { error: error.message }
    }

    // Group activities by location
    const locationStats = activities?.reduce((acc: any, activity: any) => {
      const locationId = activity.location_id
      if (!locationId || !activity.locations) return acc

      if (!acc[locationId]) {
        acc[locationId] = {
          location: activity.locations,
          totalActivities: 0,
          activityTypes: {},
        }
      }

      acc[locationId].totalActivities++
      acc[locationId].activityTypes[activity.activity_type] =
        (acc[locationId].activityTypes[activity.activity_type] || 0) + 1

      return acc
    }, {})

    return { success: true, stats: Object.values(locationStats || {}) }
  } catch (error) {
    return { error: "Failed to fetch user location stats" }
  }
}

export async function bulkAssignUsersToLocation(userIds: string[], locationId: string, assignedBy?: string) {
  try {
    const assignments = userIds.map((userId) => ({
      user_id: userId,
      location_id: locationId,
      assigned_by: assignedBy || null,
    }))

    const { error } = await supabaseAdmin
      .from("user_location_assignments")
      .upsert(assignments, { onConflict: "user_id,location_id" })

    if (error) {
      return { error: error.message }
    }

    // Log bulk assignment
    for (const userId of userIds) {
      await logUserActivity(userId, locationId, "bulk_location_assigned", `Bulk assigned to location`)
    }

    return { success: true }
  } catch (error) {
    return { error: "Failed to bulk assign users" }
  }
}

export async function exportUserData(locationId?: string) {
  try {
    // Get users with their location assignments
    const { data: users, error: usersError } = await supabaseAdmin.from("user_profiles").select("*")

    if (usersError) {
      return { error: usersError.message }
    }

    // Get location assignments separately
    const { data: assignments, error: assignmentsError } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        user_id,
        locations(name, city)
      `)

    if (assignmentsError) {
      console.warn("Failed to fetch assignments for export:", assignmentsError.message)
    }

    // Combine data
    const usersWithLocations = users?.map((user) => {
      const userAssignments = assignments?.filter((a) => a.user_id === user.id) || []
      const locationNames = userAssignments.map((a) => a.locations?.name).filter(Boolean)

      return {
        ...user,
        locations: locationNames.join(", ") || "None",
      }
    })

    // Filter by location if specified
    let filteredUsers = usersWithLocations
    if (locationId && assignments) {
      const usersInLocation = assignments
        .filter((a) => a.locations && locationId === a.locations.id)
        .map((a) => a.user_id)
      filteredUsers = usersWithLocations?.filter((user) => usersInLocation.includes(user.id)) || []
    }

    // Format for export
    const exportData = filteredUsers?.map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      locations: user.locations,
      createdAt: user.created_at,
    }))

    return { success: true, data: exportData }
  } catch (error) {
    return { error: "Failed to export user data" }
  }
}
