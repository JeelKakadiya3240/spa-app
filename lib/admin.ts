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

    // Create user profile with proper initial settings
    const profileData: any = {
      id: authData.user.id,
      email: userData.email,
      role: userData.role,
      first_name: userData.firstName,
      last_name: userData.lastName,
      view_all_locations: userData.role === "admin" || userData.role === "office",
    }

    const { error: profileError } = await supabaseAdmin.from("user_profiles").insert(profileData)

    if (profileError) {
      // Clean up auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      return { error: `Profile creation failed: ${profileError.message}` }
    }

    // Handle location assignments for staff users
    if (
      userData.locationIds &&
      userData.locationIds.length > 0 &&
      (userData.role === "aesthetician" || userData.role === "consultant")
    ) {
      const locationAssignments = userData.locationIds.map((locationId) => ({
        user_id: authData.user.id,
        location_id: locationId,
        assigned_by: null,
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
    console.error("Error creating user:", error)
    return { error: "An unexpected error occurred" }
  }
}

export async function getAllUsers() {
  try {
    // Get all user profiles
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false })

    if (profileError) {
      return { error: profileError.message }
    }

    // Get all locations for reference
    const { data: allLocations, error: locationsError } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("is_active", true)

    if (locationsError) {
      console.warn("Failed to fetch locations:", locationsError.message)
    }

    // Get all location assignments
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

    // Combine all data with proper location access logic
    const usersWithStatus = profiles.map((profile) => {
      const authUser = authUsers.users.find((user) => user.id === profile.id)
      const userAssignments = assignments?.filter((a) => a.user_id === profile.id) || []
      const assignedLocations = userAssignments.map((a) => a.locations).filter(Boolean)

      // Determine effective location access
      let effectiveLocations = assignedLocations
      let hasAllLocationAccess = false

      if (profile.role === "admin" || profile.role === "office" || profile.view_all_locations) {
        // Admin/office users have access to all locations
        effectiveLocations = allLocations || []
        hasAllLocationAccess = true
      }

      return {
        ...profile,
        isActive: authUser ? !authUser.banned_until : false,
        lastSignIn: authUser?.last_sign_in_at || null,
        emailConfirmed: authUser?.email_confirmed_at ? true : false,
        assignedLocations: effectiveLocations,
        locationCount: effectiveLocations.length,
        hasAllLocationAccess,
        locationAccess: hasAllLocationAccess ? "all" : "limited",
      }
    })

    return { success: true, users: usersWithStatus }
  } catch (error) {
    console.error("Error fetching users:", error)
    return { error: "Failed to fetch users" }
  }
}

export async function updateUserProfile(userData: UpdateUserData) {
  try {
    const { id, locationIds, ...updateData } = userData

    console.log("Updating user profile:", { id, updateData, locationIds })

    // Get current user data to compare changes
    const { data: currentUser, error: fetchError } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .eq("id", id)
      .single()

    if (fetchError || !currentUser) {
      return { error: "User not found" }
    }

    // Prepare profile updates
    const profileUpdates: any = {}
    if (updateData.email && updateData.email !== currentUser.email) {
      profileUpdates.email = updateData.email
    }
    if (updateData.firstName && updateData.firstName !== currentUser.first_name) {
      profileUpdates.first_name = updateData.firstName
    }
    if (updateData.lastName && updateData.lastName !== currentUser.last_name) {
      profileUpdates.last_name = updateData.lastName
    }

    // Handle role changes with proper location access logic
    const roleChanged = updateData.role && updateData.role !== currentUser.role
    if (roleChanged) {
      profileUpdates.role = updateData.role

      // Set view_all_locations based on new role
      if (updateData.role === "admin" || updateData.role === "office") {
        profileUpdates.view_all_locations = true
        profileUpdates.current_location_id = null
      } else {
        profileUpdates.view_all_locations = false
        // current_location_id will be set later based on location assignments
      }
    }

    // Update profile if there are changes
    if (Object.keys(profileUpdates).length > 0) {
      const { error: profileError } = await supabaseAdmin.from("user_profiles").update(profileUpdates).eq("id", id)

      if (profileError) {
        console.error("Profile update error:", profileError)
        return { error: `Profile update failed: ${profileError.message}` }
      }
    }

    // Update auth user if email changed
    if (updateData.email && updateData.email !== currentUser.email) {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, {
        email: updateData.email,
      })

      if (authError) {
        console.error("Auth update error:", authError)
        return { error: `Auth update failed: ${authError.message}` }
      }
    }

    // Handle user activation/deactivation
    if (typeof updateData.isActive === "boolean" && updateData.isActive !== currentUser.isActive) {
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

    // Handle location assignments based on role
    const finalRole = updateData.role || currentUser.role

    if (finalRole === "admin" || finalRole === "office") {
      // Remove all location assignments for admin/office users
      const { error: deleteError } = await supabaseAdmin.from("user_location_assignments").delete().eq("user_id", id)

      if (deleteError) {
        console.error("Failed to remove location assignments:", deleteError)
      }

      await logUserActivity(
        id,
        null,
        "role_updated",
        `User role changed to ${finalRole} - granted all locations access`,
      )
    } else if (finalRole === "aesthetician" || finalRole === "consultant") {
      // Handle location assignments for staff users

      // Always remove existing assignments first to ensure clean state
      await supabaseAdmin.from("user_location_assignments").delete().eq("user_id", id)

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
          console.error("Location assignment error:", assignmentError)
          return { error: `Location assignment failed: ${assignmentError.message}` }
        }

        // Set current location to first assigned location if user doesn't have one
        const shouldUpdateCurrentLocation =
          !currentUser.current_location_id || !locationIds.includes(currentUser.current_location_id)

        if (shouldUpdateCurrentLocation) {
          await supabaseAdmin.from("user_profiles").update({ current_location_id: locationIds[0] }).eq("id", id)
        }

        await logUserActivity(
          id,
          locationIds[0],
          "locations_updated",
          `Assigned to ${locationIds.length} location(s): ${locationIds.join(", ")}`,
        )
      } else {
        // Clear current location if no assignments
        await supabaseAdmin.from("user_profiles").update({ current_location_id: null }).eq("id", id)
        await logUserActivity(id, null, "locations_cleared", "All location assignments removed")
      }
    }

    console.log("User profile update completed successfully")
    return { success: true }
  } catch (error) {
    console.error("Unexpected error in updateUserProfile:", error)
    return { error: "An unexpected error occurred during update" }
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
    const { data: users, error: usersError } = await supabaseAdmin.from("user_profiles").select("*")

    if (usersError) {
      return { error: usersError.message }
    }

    const { data: assignments, error: assignmentsError } = await supabaseAdmin
      .from("user_location_assignments")
      .select(`
        user_id,
        locations(name, city)
      `)

    if (assignmentsError) {
      console.warn("Failed to fetch assignments for export:", assignmentsError.message)
    }

    const usersWithLocations = users?.map((user) => {
      const userAssignments = assignments?.filter((a) => a.user_id === user.id) || []
      const locationNames = userAssignments.map((a) => a.locations?.name).filter(Boolean)

      return {
        ...user,
        locations: locationNames.join(", ") || "None",
      }
    })

    let filteredUsers = usersWithLocations
    if (locationId && assignments) {
      const usersInLocation = assignments
        .filter((a) => a.locations && locationId === a.locations.id)
        .map((a) => a.user_id)
      filteredUsers = usersWithLocations?.filter((user) => usersInLocation.includes(user.id)) || []
    }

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

// New function to verify user location access
export async function verifyUserLocationAccess(userId: string) {
  try {
    const { data: result, error } = await supabaseAdmin.rpc("get_user_effective_locations", {
      target_user_id: userId,
    })

    if (error) {
      return { error: error.message }
    }

    return { success: true, locationAccess: result }
  } catch (error) {
    return { error: "Failed to verify user location access" }
  }
}
