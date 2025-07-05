"use client"

import { supabase } from "./supabase"
import { useState, useEffect } from "react"

export type UserRole = "admin" | "office" | "aesthetician" | "consultant"

export interface UserProfile {
  id: string
  email: string
  role: UserRole
  first_name: string
  last_name: string
  current_location_id?: string
  view_all_locations?: boolean
  created_at: string
  updated_at: string
}

export interface UserWithLocationContext {
  user: any
  profile: UserProfile
  availableLocations: any[]
  currentLocation: any | null
  needsLocationSelection: boolean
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

    if (authError) {
      console.error("Auth error in getCurrentUserWithProfile:", authError)
      return null
    }

    if (!user) {
      console.log("No user found in getCurrentUserWithProfile")
      return null
    }

    console.log("Getting profile for user:", user.id)

    const { data: profiles, error: profileError } = await supabase.from("user_profiles").select("*").eq("id", user.id)

    if (profileError) {
      console.error("Profile error:", profileError)
      return null
    }

    if (!profiles || profiles.length === 0) {
      console.error("No profile found for user:", user.id)
      return null
    }

    const profile = profiles[0] as UserProfile
    console.log("Profile found:", profile.role, profile.email)

    // Get available locations based on user role
    let availableLocations: any[] = []
    let needsLocationSelection = false

    if (profile.role === "admin" || profile.role === "office") {
      // Admin and office users have access to all active locations
      const { data: allLocations, error: locationsError } = await supabase
        .from("locations")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        console.error("Error fetching locations:", locationsError)
      } else {
        availableLocations = allLocations || []
      }
    } else {
      // Aesthetician and consultant users only see their assigned locations
      const { data: assignments, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select(`
          location_id,
          location:locations(*)
        `)
        .eq("user_id", user.id)

      if (assignmentsError) {
        console.error("Error fetching location assignments:", assignmentsError)
      } else {
        availableLocations = assignments?.map((a) => a.location).filter(Boolean) || []
      }
    }

    console.log("Available locations:", availableLocations.length)

    // Get current location context using the new function
    let currentLocation = null

    try {
      const { data: locationContext, error: contextError } = await supabase.rpc("get_user_location_context", {
        target_user_id: user.id,
      })

      if (contextError) {
        console.error("Location context error:", contextError)
      } else if (locationContext?.success) {
        if (locationContext.context === "all_locations") {
          currentLocation = {
            id: "all",
            name: "All Locations",
            isAllLocations: true,
          }
        } else if (locationContext.context === "specific_location" && locationContext.location) {
          currentLocation = locationContext.location
        }
      }
    } catch (error) {
      console.error("Error getting location context:", error)
    }

    // Determine if user needs to select a location
    if (availableLocations.length > 1 && !currentLocation) {
      needsLocationSelection = true
      console.log("User needs location selection")
    } else if (availableLocations.length === 1 && !currentLocation) {
      // Auto-select single location for staff users
      if (profile.role === "aesthetician" || profile.role === "consultant") {
        const singleLocation = availableLocations[0]
        console.log("Auto-selecting single location:", singleLocation.name)
        await setCurrentLocation(singleLocation.id)
        currentLocation = singleLocation
      }
    } else if (availableLocations.length === 0 && (profile.role === "aesthetician" || profile.role === "consultant")) {
      // Staff user with no location assignments
      console.error("Staff user with no location assignments")
      return null
    }

    return {
      user,
      profile,
      availableLocations,
      currentLocation,
      needsLocationSelection,
    }
  } catch (error) {
    console.error("Exception in getCurrentUserWithProfile:", error)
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

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data: profile, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    if (error) {
      console.error("Error fetching user profile:", error)
      return null
    }

    return profile as UserProfile
  } catch (error) {
    console.error("Exception in getUserProfile:", error)
    return null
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
          setUser(result.user)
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
