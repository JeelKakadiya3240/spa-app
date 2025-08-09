import { createServiceRoleClient } from "./supabase"
import type { Database } from "./supabase"

type Location = Database["public"]["Tables"]["locations"]["Row"]
type LocationInsert = Database["public"]["Tables"]["locations"]["Insert"]
type LocationUpdate = Database["public"]["Tables"]["locations"]["Update"]

export async function createLocation(locationData: LocationInsert): Promise<Location> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from("locations")
    .insert({
      ...locationData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create location: ${error.message}`)
  }

  return data
}

export async function getLocations(): Promise<Location[]> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

  if (error) {
    throw new Error(`Failed to fetch locations: ${error.message}`)
  }

  return data || []
}

export async function getLocationById(id: string): Promise<Location | null> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("locations").select("*").eq("id", id).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // No rows returned
    }
    throw new Error(`Failed to fetch location: ${error.message}`)
  }

  return data
}

export async function getLocationBySlug(slug: string): Promise<Location | null> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // No rows returned
    }
    throw new Error(`Failed to fetch location: ${error.message}`)
  }

  return data
}

export async function updateLocation(id: string, updates: LocationUpdate): Promise<Location> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from("locations")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update location: ${error.message}`)
  }

  return data
}

export async function deleteLocation(id: string): Promise<void> {
  const supabase = createServiceRoleClient()

  const { error } = await supabase
    .from("locations")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    throw new Error(`Failed to delete location: ${error.message}`)
  }
}

export async function getDashboardStats() {
  const supabase = createServiceRoleClient()

  try {
    // Get total locations
    const { count: locationsCount } = await supabase
      .from("locations")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true)

    // Get total users
    const { count: usersCount } = await supabase
      .from("user_profiles")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true)

    // Get total clients
    const { count: clientsCount } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true)

    // Get total appointments
    const { count: appointmentsCount } = await supabase.from("appointments").select("*", { count: "exact", head: true })

    return {
      locations: locationsCount || 0,
      users: usersCount || 0,
      clients: clientsCount || 0,
      appointments: appointmentsCount || 0,
    }
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return {
      locations: 0,
      users: 0,
      clients: 0,
      appointments: 0,
    }
  }
}
