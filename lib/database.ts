import { createServiceRoleClient, createServerSupabase } from "./supabase"
import type { Database } from "./supabase"

type Location = Database["public"]["Tables"]["locations"]["Row"]
type Client = Database["public"]["Tables"]["clients"]["Row"]
type Appointment = Database["public"]["Tables"]["appointments"]["Row"]
type Treatment = Database["public"]["Tables"]["treatments"]["Row"]
type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"]

// Location operations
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
    console.error("Error fetching location:", error)
    return null
  }

  return data
}

export async function getLocationBySlug(slug: string): Promise<Location | null> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("locations").select("*").eq("slug", slug).eq("is_active", true).single()

  if (error) {
    console.error("Error fetching location by slug:", error)
    return null
  }

  return data
}

export async function createLocation(locationData: {
  name: string
  slug: string
  address: string
  phone: string
  email: string
}): Promise<Location> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from("locations")
    .insert({
      name: locationData.name,
      slug: locationData.slug,
      address: locationData.address,
      phone: locationData.phone,
      email: locationData.email,
      is_active: true,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create location: ${error.message}`)
  }

  return data
}

export async function updateLocation(
  id: string,
  updates: Partial<Database["public"]["Tables"]["locations"]["Update"]>,
): Promise<Location> {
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

// Client operations
export async function getClients(locationId?: string): Promise<Client[]> {
  const supabase = createServerSupabase()

  let query = supabase.from("clients").select("*").eq("is_active", true).order("last_name")

  if (locationId) {
    query = query.eq("preferred_location_id", locationId)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to fetch clients: ${error.message}`)
  }

  return data || []
}

export async function getClientById(clientId: string): Promise<Client | null> {
  const supabase = createServerSupabase()

  const { data, error } = await supabase.from("clients").select("*").eq("id", clientId).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null
    }
    throw new Error(`Failed to fetch client: ${error.message}`)
  }

  return data
}

export async function createClient(clientData: Database["public"]["Tables"]["clients"]["Insert"]): Promise<Client> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("clients").insert(clientData).select().single()

  if (error) {
    throw new Error(`Failed to create client: ${error.message}`)
  }

  return data
}

// Appointment operations
export async function getAppointments(locationId?: string, date?: string): Promise<Appointment[]> {
  const supabase = createServerSupabase()

  let query = supabase
    .from("appointments")
    .select(`
      *,
      clients (first_name, last_name, email, phone),
      treatments (name, duration),
      locations (name)
    `)
    .order("appointment_date", { ascending: true })
    .order("start_time", { ascending: true })

  if (locationId) {
    query = query.eq("location_id", locationId)
  }

  if (date) {
    query = query.eq("appointment_date", date)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to fetch appointments: ${error.message}`)
  }

  return data || []
}

export async function createAppointment(
  appointmentData: Database["public"]["Tables"]["appointments"]["Insert"],
): Promise<Appointment> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("appointments").insert(appointmentData).select().single()

  if (error) {
    throw new Error(`Failed to create appointment: ${error.message}`)
  }

  return data
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: Appointment["status"],
): Promise<Appointment> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from("appointments")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", appointmentId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update appointment status: ${error.message}`)
  }

  return data
}

// Treatment operations
export async function getTreatments(): Promise<Treatment[]> {
  const supabase = createServerSupabase()

  const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true).order("name")

  if (error) {
    throw new Error(`Failed to fetch treatments: ${error.message}`)
  }

  return data || []
}

// User operations
export async function getUsers(): Promise<UserProfile[]> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("user_profiles").select("*").eq("is_active", true).order("full_name")

  if (error) {
    throw new Error(`Failed to fetch users: ${error.message}`)
  }

  return data || []
}

export async function getUserById(id: string): Promise<UserProfile | null> {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase.from("user_profiles").select("*").eq("id", id).single()

  if (error) {
    console.error("Error fetching user:", error)
    return null
  }

  return data
}

// Dashboard statistics
export async function getDashboardStats() {
  const supabase = createServiceRoleClient()

  try {
    // Get total locations
    const { count: locationCount } = await supabase
      .from("locations")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true)

    // Get total users
    const { count: userCount } = await supabase
      .from("user_profiles")
      .select("*", { count: "exact", head: true })
      .eq("is_active", true)

    return {
      totalLocations: locationCount || 0,
      totalUsers: userCount || 0,
      totalAppointments: 0, // TODO: Implement when appointments table is ready
      totalRevenue: 0, // TODO: Implement when revenue tracking is ready
    }
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return {
      totalLocations: 0,
      totalUsers: 0,
      totalAppointments: 0,
      totalRevenue: 0,
    }
  }
}
