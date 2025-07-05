"use server"

import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export interface Location {
  id: string
  name: string
  slug: string
  address: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  custom_price?: number
  custom_duration?: number
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
    description: string
    base_price: number
    duration: number
    treatment_categories: string
  }
}

export interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_available: boolean
  custom_price?: number
  created_at: string
  updated_at: string
  addon?: {
    id: string
    name: string
    description: string
    base_price: number
    treatment_categories: string
  }
}

export interface UserLocationAssignment {
  id: string
  user_id: string
  location_id: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Get all locations
export async function getAllLocations(): Promise<Location[]> {
  const { data, error } = await supabase.from("locations").select("*").order("name")

  if (error) {
    console.error("Error fetching locations:", error)
    throw error
  }

  return data || []
}

// Get active locations only
export async function getActiveLocations(): Promise<Location[]> {
  const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

  if (error) {
    console.error("Error fetching active locations:", error)
    throw error
  }

  return data || []
}

// Get location by ID
export async function getLocationById(locationId: string): Promise<Location | null> {
  const { data, error } = await supabase.from("locations").select("*").eq("id", locationId).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null
    }
    console.error("Error fetching location:", error)
    throw error
  }

  return data
}

// Get location by slug
export async function getLocationBySlug(slug: string): Promise<Location | null> {
  const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null
    }
    console.error("Error fetching location by slug:", error)
    throw error
  }

  return data
}

// Get available treatments for a location
export async function getAvailableLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  const { data, error } = await supabase
    .from("location_treatments")
    .select(`
      *,
      treatment:treatments(*)
    `)
    .eq("location_id", locationId)
    .eq("is_available", true)
    .order("treatment.name")

  if (error) {
    console.error("Error fetching available location treatments:", error)
    throw error
  }

  return data || []
}

// Get available addons for a location
export async function getAvailableLocationAddons(locationId: string): Promise<LocationAddon[]> {
  const { data, error } = await supabase
    .from("location_addons")
    .select(`
      *,
      addon:treatment_addons(*)
    `)
    .eq("location_id", locationId)
    .eq("is_available", true)
    .order("addon.name")

  if (error) {
    console.error("Error fetching available location addons:", error)
    throw error
  }

  return data || []
}

// Get all treatments for a location (available and unavailable)
export async function getLocationTreatments(locationId: string): Promise<LocationTreatment[]> {
  const { data, error } = await supabase
    .from("location_treatments")
    .select(`
      *,
      treatment:treatments(*)
    `)
    .eq("location_id", locationId)
    .order("treatment.name")

  if (error) {
    console.error("Error fetching location treatments:", error)
    throw error
  }

  return data || []
}

// Get all addons for a location (available and unavailable)
export async function getLocationAddons(locationId: string): Promise<LocationAddon[]> {
  const { data, error } = await supabase
    .from("location_addons")
    .select(`
      *,
      addon:treatment_addons(*)
    `)
    .eq("location_id", locationId)
    .order("addon.name")

  if (error) {
    console.error("Error fetching location addons:", error)
    throw error
  }

  return data || []
}

// Update location treatment availability and pricing
export async function updateLocationTreatment(
  locationTreatmentId: string,
  updates: {
    is_available?: boolean
    custom_price?: number | null
    custom_duration?: number | null
  },
): Promise<LocationTreatment> {
  const { data, error } = await supabaseAdmin
    .from("location_treatments")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", locationTreatmentId)
    .select(`
      *,
      treatment:treatments(*)
    `)
    .single()

  if (error) {
    console.error("Error updating location treatment:", error)
    throw error
  }

  return data
}

// Update location addon availability and pricing
export async function updateLocationAddon(
  locationAddonId: string,
  updates: {
    is_available?: boolean
    custom_price?: number | null
  },
): Promise<LocationAddon> {
  const { data, error } = await supabaseAdmin
    .from("location_addons")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", locationAddonId)
    .select(`
      *,
      addon:treatment_addons(*)
    `)
    .single()

  if (error) {
    console.error("Error updating location addon:", error)
    throw error
  }

  return data
}

// Get all users with their location assignments
export async function getAllUsersWithAssignments(): Promise<
  Array<{
    id: string
    email: string
    full_name: string
    role: string
    is_active: boolean
    locations: Array<{
      location_id: string
      location_name: string
      assignment_role: string
      is_active: boolean
    }>
  }>
> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      id,
      email,
      full_name,
      role,
      is_active,
      user_location_assignments(
        location_id,
        role,
        is_active,
        location:locations(name)
      )
    `)
    .order("full_name")

  if (error) {
    console.error("Error fetching users with assignments:", error)
    throw error
  }

  return (data || []).map((user) => ({
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    is_active: user.is_active,
    locations: (user.user_location_assignments || []).map((assignment: any) => ({
      location_id: assignment.location_id,
      location_name: assignment.location?.name || "Unknown",
      assignment_role: assignment.role,
      is_active: assignment.is_active,
    })),
  }))
}

// Get staff for a specific location
export async function getLocationStaff(locationId: string): Promise<
  Array<{
    id: string
    user_id: string
    email: string
    full_name: string
    role: string
    assignment_role: string
    is_active: boolean
  }>
> {
  const { data, error } = await supabase
    .from("user_location_assignments")
    .select(`
      id,
      user_id,
      role,
      is_active,
      user_profile:user_profiles(
        email,
        full_name,
        role
      )
    `)
    .eq("location_id", locationId)
    .eq("is_active", true)
    .order("user_profile.full_name")

  if (error) {
    console.error("Error fetching location staff:", error)
    throw error
  }

  return (data || []).map((assignment: any) => ({
    id: assignment.id,
    user_id: assignment.user_id,
    email: assignment.user_profile?.email || "",
    full_name: assignment.user_profile?.full_name || "",
    role: assignment.user_profile?.role || "",
    assignment_role: assignment.role,
    is_active: assignment.is_active,
  }))
}

// Get users not assigned to any location
export async function getUnassignedUsers(): Promise<
  Array<{
    id: string
    email: string
    full_name: string
    role: string
    is_active: boolean
  }>
> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      id,
      email,
      full_name,
      role,
      is_active
    `)
    .not("id", "in", `(SELECT user_id FROM user_location_assignments WHERE is_active = true)`)
    .eq("is_active", true)
    .order("full_name")

  if (error) {
    console.error("Error fetching unassigned users:", error)
    throw error
  }

  return data || []
}

// Debug function for location staff assignments
export async function debugLocationStaff(locationId: string): Promise<{
  location: Location | null
  assignments: any[]
  users: any[]
}> {
  const [locationResult, assignmentsResult, usersResult] = await Promise.all([
    getLocationById(locationId),
    supabase.from("user_location_assignments").select("*").eq("location_id", locationId),
    supabase.from("user_profiles").select("*").eq("is_active", true),
  ])

  return {
    location: locationResult,
    assignments: assignmentsResult.data || [],
    users: usersResult.data || [],
  }
}

// Copy treatments from one location to another
export async function copyTreatmentsToLocation(sourceLocationId: string, targetLocationId: string): Promise<void> {
  // Get treatments from source location
  const sourceTreatments = await getLocationTreatments(sourceLocationId)

  // Copy each treatment to target location
  for (const treatment of sourceTreatments) {
    const { error } = await supabaseAdmin.from("location_treatments").upsert({
      location_id: targetLocationId,
      treatment_id: treatment.treatment_id,
      is_available: treatment.is_available,
      custom_price: treatment.custom_price,
      custom_duration: treatment.custom_duration,
    })

    if (error) {
      console.error(`Error copying treatment ${treatment.treatment_id}:`, error)
      throw error
    }
  }

  // Get addons from source location
  const sourceAddons = await getLocationAddons(sourceLocationId)

  // Copy each addon to target location
  for (const addon of sourceAddons) {
    const { error } = await supabaseAdmin.from("location_addons").upsert({
      location_id: targetLocationId,
      addon_id: addon.addon_id,
      is_available: addon.is_available,
      custom_price: addon.custom_price,
    })

    if (error) {
      console.error(`Error copying addon ${addon.addon_id}:`, error)
      throw error
    }
  }
}

// Create new location
export async function createLocation(
  locationData: Omit<Location, "id" | "created_at" | "updated_at">,
): Promise<Location> {
  const { data, error } = await supabaseAdmin.from("locations").insert([locationData]).select().single()

  if (error) {
    console.error("Error creating location:", error)
    throw error
  }

  return data
}

// Update location
export async function updateLocation(
  locationId: string,
  locationData: Partial<Omit<Location, "id" | "created_at" | "updated_at">>,
): Promise<Location> {
  const { data, error } = await supabaseAdmin
    .from("locations")
    .update({
      ...locationData,
      updated_at: new Date().toISOString(),
    })
    .eq("id", locationId)
    .select()
    .single()

  if (error) {
    console.error("Error updating location:", error)
    throw error
  }

  return data
}

// Delete location (soft delete)
export async function deleteLocation(locationId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("locations")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", locationId)

  if (error) {
    console.error("Error deleting location:", error)
    throw error
  }
}

// Assign user to location
export async function assignUserToLocation(
  userId: string,
  locationId: string,
  role: string,
): Promise<UserLocationAssignment> {
  const { data, error } = await supabaseAdmin
    .from("user_location_assignments")
    .insert([
      {
        user_id: userId,
        location_id: locationId,
        role: role,
        is_active: true,
      },
    ])
    .select()
    .single()

  if (error) {
    console.error("Error assigning user to location:", error)
    throw error
  }

  return data
}

// Remove user from location
export async function removeUserFromLocation(assignmentId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("user_location_assignments")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", assignmentId)

  if (error) {
    console.error("Error removing user from location:", error)
    throw error
  }
}
