"use client"

import { supabase } from "./supabase"
import { useState, useEffect } from "react"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: UserRole
  location_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
  location?: {
    id: string
    name: string
    city: string
    state: string
    address: string
    phone: string
    is_active: boolean
  }
}

export interface UserWithLocationContext {
  profile: UserProfile
  currentLocation: {
    id: string
    name: string
    city?: string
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
  location_id?: string
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: UserRole
  is_active?: boolean
  location_id?: string
}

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

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        *,
        location:locations(*)
      `)
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      console.error("Profile error:", profileError)
      return null
    }

    // Get available locations based on role
    let availableLocations = []
    let currentLocation = null
    let needsLocationSelection = false

    if (profile.role === "admin" || profile.role === "office") {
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
      // Location staff can only see their assigned location
      if (profile.location) {
        availableLocations = [profile.location]
        currentLocation = {
          id: profile.location.id,
          name: profile.location.name,
          city: profile.location.city,
        }
      } else {
        needsLocationSelection = true
      }
    }

    return {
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

export async function setCurrentLocation(locationId: string) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { error: "Not authenticated" }
    }

    // Get user profile to check role
    const { data: profile } = await supabase.from("user_profiles").select("role").eq("id", user.id).single()

    if (!profile) {
      return { error: "User profile not found" }
    }

    // Use the new function to handle location context
    const { data: result, error } = await supabase.rpc("set_user_location_context", {
      target_user_id: user.id,
      target_location_id: locationId,
      user_role: profile.role,
    })

    if (error) {
      console.error("Error setting location context:", error)
      return { error: error.message }
    }

    if (!result?.success) {
      return { error: result?.error || "Failed to set location" }
    }

    console.log("Location context set successfully")
    return { success: true }
  } catch (error) {
    console.error("Exception in setCurrentLocation:", error)
    return { error: "Failed to set current location" }
  }
}

export async function getUserProfile(
  userId?: string,
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    let targetUserId = userId

    if (!targetUserId) {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()
      if (authError || !user) {
        return { success: false, error: "Not authenticated" }
      }
      targetUserId = user.id
    }

    const { data: profile, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        location:locations(*)
      `)
      .eq("id", targetUserId)
      .single()

    if (error) {
      console.error("Error fetching user profile:", error)
      return { success: false, error: error.message }
    }

    return { success: true, user: profile }
  } catch (error) {
    console.error("Error in getUserProfile:", error)
    return { success: false, error: "Failed to fetch user profile" }
  }
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("user_profiles").update(updates).eq("id", userId)

    if (error) {
      console.error("Error updating user profile:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateUserProfile:", error)
    return { success: false, error: "Failed to update user profile" }
  }
}

export async function createUserProfile(userData: {
  email: string
  first_name: string
  last_name: string
  role: string
  location_id?: string
}): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    const { data: profile, error } = await supabase.from("user_profiles").insert([userData]).select().single()

    if (error) {
      console.error("Error creating user profile:", error)
      return { success: false, error: error.message }
    }

    return { success: true, user: profile }
  } catch (error) {
    console.error("Error in createUserProfile:", error)
    return { success: false, error: "Failed to create user profile" }
  }
}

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
        location_id: userData.location_id,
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

export async function updateUser(userId: string, updates: UpdateUserData) {
  try {
    console.log("🔄 Updating user:", userId, updates)

    const updateData: any = { ...updates }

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

export async function deleteUser(userId: string) {
  try {
    console.log("🔄 Deleting user:", userId)

    // Delete user profile first
    const { error: profileError } = await supabase.from("user_profiles").delete().eq("id", userId)

    if (profileError) {
      console.error("❌ Profile deletion error:", profileError)
      return { success: false, error: profileError.message }
    }

    // Delete auth user
    const { error: authError } = await supabase.auth.admin.deleteUser(userId)

    if (authError) {
      console.error("❌ Auth deletion error:", authError)
      return { success: false, error: authError.message }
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

// Hook for using user data in components
export function useUser() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    async function loadUser() {
      try {
        const result = await getCurrentUserWithProfile()

        if (!isMounted) return

        if (result) {
          setUser(result.profile)
          setProfile(result.profile)
          setError(null)
        } else {
          setError("No user found")
        }
      } catch (err) {
        if (isMounted) {
          setError("Failed to load user")
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadUser()

    return () => {
      isMounted = false
    }
  }, [])

  return { user, profile, loading, error }
}

// Helper functions for state management
export function setError(error: string) {
  console.error("User error:", error)
}

export function setLoading(loading: boolean) {
  console.log("User loading:", loading)
}
