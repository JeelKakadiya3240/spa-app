import { supabase } from "./supabase"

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

    if (authError || !user) {
      return null
    }

    return user
  } catch (error) {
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
      return null
    }

    const { data: profiles, error: profileError } = await supabase.from("user_profiles").select("*").eq("id", user.id)

    if (profileError || !profiles || profiles.length === 0) {
      return null
    }

    const profile = profiles[0] as UserProfile

    // Get available locations based on user role
    let availableLocations: any[] = []
    let needsLocationSelection = false

    if (profile.role === "admin" || profile.role === "office") {
      // Admin and office users have access to all active locations
      const { data: allLocations } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

      availableLocations = allLocations || []
    } else {
      // Aesthetician and consultant users only see their assigned locations
      const { data: assignments } = await supabase
        .from("user_location_assignments")
        .select(`
          location_id,
          location:locations(*)
        `)
        .eq("user_id", user.id)

      availableLocations = assignments?.map((a) => a.location).filter(Boolean) || []
    }

    // Get current location context using the new function
    let currentLocation = null

    const { data: locationContext, error: contextError } = await supabase.rpc("get_user_location_context", {
      target_user_id: user.id,
    })

    if (!contextError && locationContext?.success) {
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

    // Determine if user needs to select a location
    if (availableLocations.length > 1 && !currentLocation) {
      needsLocationSelection = true
    } else if (availableLocations.length === 1 && !currentLocation) {
      // Auto-select single location for staff users
      if (profile.role === "aesthetician" || profile.role === "consultant") {
        const singleLocation = availableLocations[0]
        await setCurrentLocation(singleLocation.id)
        currentLocation = singleLocation
      }
    } else if (availableLocations.length === 0 && (profile.role === "aesthetician" || profile.role === "consultant")) {
      // Staff user with no location assignments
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
      return { error: error.message }
    }

    if (!result?.success) {
      return { error: result?.error || "Failed to set location" }
    }

    return { success: true }
  } catch (error) {
    return { error: "Failed to set current location" }
  }
}
