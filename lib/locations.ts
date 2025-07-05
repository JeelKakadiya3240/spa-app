import { createClient } from "@/lib/supabase"

export interface Location {
  id: string
  name: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  timezone?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LocationFormData {
  name: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  timezone?: string
  is_active: boolean
}

export interface LocationStats {
  total_locations: number
  active_locations: number
  inactive_locations: number
  locations_with_staff: number
  total_staff_assigned: number
}

export interface UserProfile {
  id: string
  email: string
  full_name?: string
  role: string
  is_active: boolean
  created_at: string
}

export interface LocationStaff {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
  user_profiles: UserProfile
}

// Get all locations
export async function getAllLocations(): Promise<Location[]> {
  const supabase = createClient()

  const { data, error } = await supabase.from("locations").select("*").order("name")

  if (error) {
    console.error("Error fetching locations:", error)
    throw new Error(`Failed to fetch locations: ${error.message}`)
  }

  return data || []
}

// Get locations (alias for getAllLocations for backward compatibility)
export async function getLocations(): Promise<Location[]> {
  return getAllLocations()
}

export async function getLocationById(id: string): Promise<Location | null> {
  const supabase = createClient()

  const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // Location not found
    }
    console.error("Error fetching location:", error)
    throw new Error(`Failed to fetch location: ${error.message}`)
  }

  return data
}

export async function createLocation(locationData: LocationFormData): Promise<Location> {
  const supabase = createClient()

  // Validate required fields
  if (!locationData.name?.trim()) {
    throw new Error("Location name is required")
  }

  // Clean and validate data
  const cleanData = {
    name: locationData.name.trim(),
    address: locationData.address?.trim() || null,
    city: locationData.city?.trim() || null,
    state: locationData.state?.trim().toUpperCase() || null,
    zip_code: locationData.zip_code?.trim() || null,
    phone: locationData.phone?.trim() || null,
    email: locationData.email?.trim() || null,
    timezone: locationData.timezone || "America/New_York",
    is_active: locationData.is_active ?? true,
  }

  // Validate email format if provided
  if (cleanData.email && !isValidEmail(cleanData.email)) {
    throw new Error("Invalid email format")
  }

  // Validate state format if provided
  if (cleanData.state && cleanData.state.length !== 2) {
    throw new Error("State must be exactly 2 characters")
  }

  // Validate ZIP code format if provided
  if (cleanData.zip_code && !isValidZipCode(cleanData.zip_code)) {
    throw new Error("Invalid ZIP code format (use 12345 or 12345-6789)")
  }

  const { data, error } = await supabase.from("locations").insert([cleanData]).select().single()

  if (error) {
    console.error("Error creating location:", error)
    throw new Error(`Failed to create location: ${error.message}`)
  }

  return data
}

export async function updateLocation(id: string, locationData: LocationFormData): Promise<Location> {
  const supabase = createClient()

  // Validate required fields
  if (!locationData.name?.trim()) {
    throw new Error("Location name is required")
  }

  // Clean and validate data
  const cleanData = {
    name: locationData.name.trim(),
    address: locationData.address?.trim() || null,
    city: locationData.city?.trim() || null,
    state: locationData.state?.trim().toUpperCase() || null,
    zip_code: locationData.zip_code?.trim() || null,
    phone: locationData.phone?.trim() || null,
    email: locationData.email?.trim() || null,
    timezone: locationData.timezone || "America/New_York",
    is_active: locationData.is_active ?? true,
    updated_at: new Date().toISOString(),
  }

  // Validate email format if provided
  if (cleanData.email && !isValidEmail(cleanData.email)) {
    throw new Error("Invalid email format")
  }

  // Validate state format if provided
  if (cleanData.state && cleanData.state.length !== 2) {
    throw new Error("State must be exactly 2 characters")
  }

  // Validate ZIP code format if provided
  if (cleanData.zip_code && !isValidZipCode(cleanData.zip_code)) {
    throw new Error("Invalid ZIP code format (use 12345 or 12345-6789)")
  }

  const { data, error } = await supabase.from("locations").update(cleanData).eq("id", id).select().single()

  if (error) {
    console.error("Error updating location:", error)
    throw new Error(`Failed to update location: ${error.message}`)
  }

  return data
}

export async function deleteLocation(id: string): Promise<void> {
  const supabase = createClient()

  // Check if location has assigned staff
  const { data: assignments, error: assignmentError } = await supabase
    .from("user_location_assignments")
    .select("id")
    .eq("location_id", id)
    .limit(1)

  if (assignmentError) {
    console.error("Error checking location assignments:", assignmentError)
    throw new Error("Failed to check location assignments")
  }

  if (assignments && assignments.length > 0) {
    throw new Error("Cannot delete location with assigned staff. Please reassign staff first.")
  }

  const { error } = await supabase.from("locations").delete().eq("id", id)

  if (error) {
    console.error("Error deleting location:", error)
    throw new Error(`Failed to delete location: ${error.message}`)
  }
}

export async function getLocationStats(): Promise<LocationStats> {
  const supabase = createClient()

  const { data, error } = await supabase.rpc("get_location_statistics")

  if (error) {
    console.error("Error fetching location statistics:", error)
    // Return default stats if function doesn't exist
    const locations = await getLocations()
    return {
      total_locations: locations.length,
      active_locations: locations.filter((l) => l.is_active).length,
      inactive_locations: locations.filter((l) => !l.is_active).length,
      locations_with_staff: 0,
      total_staff_assigned: 0,
    }
  }

  return (
    data || {
      total_locations: 0,
      active_locations: 0,
      inactive_locations: 0,
      locations_with_staff: 0,
      total_staff_assigned: 0,
    }
  )
}

export async function searchLocations(query: string): Promise<Location[]> {
  const supabase = createClient()

  if (!query.trim()) {
    return getLocations()
  }

  const { data, error } = await supabase
    .from("locations")
    .select("*")
    .or(`name.ilike.%${query}%,city.ilike.%${query}%,state.ilike.%${query}%`)
    .order("name")

  if (error) {
    console.error("Error searching locations:", error)
    throw new Error(`Failed to search locations: ${error.message}`)
  }

  return data || []
}

// Get staff assigned to a specific location
export async function getLocationStaff(locationId: string): Promise<LocationStaff[]> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("user_location_assignments")
    .select(`
      *,
      user_profiles (
        id,
        email,
        full_name,
        role,
        is_active,
        created_at
      )
    `)
    .eq("location_id", locationId)
    .order("assigned_at", { ascending: false })

  if (error) {
    console.error("Error fetching location staff:", error)
    throw new Error(`Failed to fetch location staff: ${error.message}`)
  }

  return data || []
}

// Assign a user to a location
export async function assignUserToLocation(userId: string, locationId: string, assignedBy?: string): Promise<void> {
  const supabase = createClient()

  // Check if assignment already exists
  const { data: existing, error: checkError } = await supabase
    .from("user_location_assignments")
    .select("id")
    .eq("user_id", userId)
    .eq("location_id", locationId)
    .single()

  if (checkError && checkError.code !== "PGRST116") {
    console.error("Error checking existing assignment:", checkError)
    throw new Error("Failed to check existing assignment")
  }

  if (existing) {
    throw new Error("User is already assigned to this location")
  }

  const { error } = await supabase.from("user_location_assignments").insert({
    user_id: userId,
    location_id: locationId,
    assigned_by: assignedBy || null,
    assigned_at: new Date().toISOString(),
  })

  if (error) {
    console.error("Error assigning user to location:", error)
    throw new Error(`Failed to assign user to location: ${error.message}`)
  }
}

// Remove a user from a location
export async function removeUserFromLocation(userId: string, locationId: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase
    .from("user_location_assignments")
    .delete()
    .eq("user_id", userId)
    .eq("location_id", locationId)

  if (error) {
    console.error("Error removing user from location:", error)
    throw new Error(`Failed to remove user from location: ${error.message}`)
  }
}

// Get users not assigned to any location
export async function getUnassignedUsers(): Promise<UserProfile[]> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("user_profiles")
    .select(`
      id,
      email,
      full_name,
      role,
      is_active,
      created_at
    `)
    .eq("is_active", true)
    .not("id", "in", `(SELECT user_id FROM user_location_assignments)`)
    .order("full_name")

  if (error) {
    console.error("Error fetching unassigned users:", error)
    throw new Error(`Failed to fetch unassigned users: ${error.message}`)
  }

  return data || []
}

// Utility functions
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

function isValidZipCode(zipCode: string): boolean {
  const zipRegex = /^\d{5}(-\d{4})?$/
  return zipRegex.test(zipCode)
}
