"use client"

import { supabase } from "./supabaseClient"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: UserRole
  is_active: boolean
  location_ids: string[]
  current_location_id?: string
  view_all_locations: boolean
  created_at: string
  updated_at: string
}

export interface UserWithLocationContext {
  user: any
  profile: UserProfile
  currentLocation: {
    id: string
    name: string
    city?: string
    state?: string
    isAllLocations?: boolean
  } | null
  availableLocations: Array<{
    id: string
    name: string
    city: string
    state: string
  }>
  needsLocationSelection: boolean
}

export interface CreateUserData {
  email: string
  first_name: string
  last_name: string
  role: UserRole
  password: string
  location_ids?: string[]
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: UserRole
  is_active?: boolean
  location_ids?: string[]
  current_location_id?: string
}

// Get current authenticated user
export async function getCurrentUser() {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError) {
      console.error("getCurrentUser error:", authError)
      return null
    }

    return user
  } catch (error) {
    console.error("getCurrentUser exception:", error)
    return null
  }
}

// Get current user with profile and location context
export async function getCurrentUserWithProfile(): Promise<UserWithLocationContext | null> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      console.error("Auth error:", authError)
      return null
    }

    console.log("Looking for profile for user:", user.id, user.email)

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("Profile error:", profileError)

      // If profile doesn't exist, try to create one for admin users
      if (profileError.code === "PGRST116" && user.email === "admin@jsospa.com") {
        console.log("Creating admin profile for:", user.email)

        const adminProfile = {
          id: user.id,
          email: user.email,
          first_name: "Admin",
          last_name: "User",
          full_name: "Admin User",
          role: "admin" as UserRole,
          is_active: true,
          location_ids: [],
          view_all_locations: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }

        const { data: newProfile, error: createError } = await supabase
          .from("user_profiles")
          .insert(adminProfile)
          .select()
          .single()

        if (createError) {
          console.error("Failed to create admin profile:", createError)
          return null
        }

        console.log("Admin profile created successfully:", newProfile)
        return await getCurrentUserWithProfile() // Recursive call to get the newly created profile
      }

      return null
    }

    if (!profile) {
      console.error("No profile found")
      return null
    }

    console.log("Profile found:", profile.role, profile.email)

    // Get available locations based on role
    let availableLocations = []
    let currentLocation = null
    let needsLocationSelection = false

    if (profile.role === "admin" || profile.role === "office" || profile.view_all_locations) {
      // Admin and office users can see all locations
      const { data: locations } = await supabase
        .from("locations")
        .select("id, name, city, state")
        .eq("is_active", true)
        .order("name")

      availableLocations = locations || []

      // Add "All Locations" option for admin/office
      availableLocations.unshift({
        id: "all",
        name: "All Locations",
        city: "System-wide",
        state: "",
      })

      // Default to "All Locations" for admin/office users
      currentLocation = {
        id: "all",
        name: "All Locations",
        isAllLocations: true,
      }
    } else if (profile.role === "aesthetician" || profile.role === "consultant") {
      // Location staff can only see their assigned locations
      if (profile.location_ids && profile.location_ids.length > 0) {
        const { data: locations } = await supabase
          .from("locations")
          .select("id, name, city, state")
          .in("id", profile.location_ids)
          .eq("is_active", true)
          .order("name")

        availableLocations = locations || []

        if (availableLocations.length > 0) {
          currentLocation = {
            id: availableLocations[0].id,
            name: availableLocations[0].name,
            city: availableLocations[0].city,
            state: availableLocations[0].state,
          }
        }
      } else {
        needsLocationSelection = true
      }
    }

    return {
      user,
      profile,
      currentLocation,
      availableLocations,
      needsLocationSelection,
    }
  } catch (error) {
    console.error("Error getting user with profile:", error)
    return null
  }
}

// Set current location for user
export async function setCurrentLocation(locationId: string) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { error: "Not authenticated" }
    }

    // Update the user's current location
    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)

    if (error) {
      console.error("Error setting current location:", error)
      return { error: error.message }
    }

    console.log("Current location set successfully")
    return { success: true }
  } catch (error) {
    console.error("Exception in setCurrentLocation:", error)
    return { error: "Failed to set current location" }
  }
}

// Create new user
export async function createUser(userData: CreateUserData) {
  try {
    console.log("🔄 Creating user:", userData.email)

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (authError) {
      console.error("❌ Auth creation error:", authError)
      return { success: false, error: authError.message }
    }

    if (!authData.user) {
      return { success: false, error: "Failed to create auth user" }
    }

    // Create user profile
    const { data: profileData, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        id: authData.user.id,
        email: userData.email,
        first_name: userData.first_name,
        last_name: userData.last_name,
        full_name: `${userData.first_name} ${userData.last_name}`,
        role: userData.role,
        is_active: true,
        location_ids: userData.location_ids || [],
        view_all_locations: userData.role === "admin" || userData.role === "office",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (profileError) {
      console.error("❌ Profile creation error:", profileError)
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return { success: false, error: profileError.message }
    }

    console.log("✅ User created successfully:", profileData)
    return { success: true, user: profileData }
  } catch (error) {
    console.error("❌ Unexpected error creating user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
    }
  }
}

// Update user
export async function updateUser(userId: string, updates: UpdateUserData) {
  try {
    console.log("🔄 Updating user:", userId, updates)

    const updateData: any = {
      ...updates,
      updated_at: new Date().toISOString(),
    }

    // Update full_name if first_name or last_name changed
    if (updates.first_name || updates.last_name) {
      const { data: currentUser } = await supabase
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", userId)
        .single()

      if (currentUser) {
        const firstName = updates.first_name || currentUser.first_name
        const lastName = updates.last_name || currentUser.last_name
        updateData.full_name = `${firstName} ${lastName}`
      }
    }

    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    if (error) {
      console.error("❌ User update error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ User updated successfully:", data)
    return { success: true, user: data }
  } catch (error) {
    console.error("❌ Unexpected error updating user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
    }
  }
}

// Get user by ID
export async function getUserById(userId: string) {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    if (error) {
      console.error("❌ Error fetching user:", error)
      return { success: false, error: error.message }
    }

    return { success: true, user: data }
  } catch (error) {
    console.error("❌ Unexpected error fetching user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
    }
  }
}

// Get all users
export async function getAllUsers() {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Error fetching users:", error)
      return { success: false, error: error.message, users: [] }
    }

    return { success: true, users: data || [] }
  } catch (error) {
    console.error("❌ Unexpected error fetching users:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
      users: [],
    }
  }
}

// Delete user (soft delete)
export async function deleteUser(userId: string) {
  try {
    console.log("🔄 Deleting user:", userId)

    // Soft delete by setting is_active to false
    const { error } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("❌ User deletion error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ User deleted successfully")
    return { success: true }
  } catch (error) {
    console.error("❌ Unexpected error deleting user:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected error occurred",
    }
  }
}

// Search users
export async function searchUsers(query: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%`)
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error searching users:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in searchUsers:", error)
    throw error
  }
}

// Get users by role
export async function getUsersByRole(role: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("role", role)
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error fetching users by role:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getUsersByRole:", error)
    throw error
  }
}

// Get users by location
export async function getUsersByLocation(locationId: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .contains("location_ids", [locationId])
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error fetching users by location:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getUsersByLocation:", error)
    throw error
  }
}

// Hook for using user data in components (placeholder for React hook)
export function useUser() {
  return {
    user: null,
    profile: null,
    loading: false,
    error: null,
  }
}
