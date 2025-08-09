import { createClient, createServiceRoleClient } from "./supabase"
import type { Database } from "./supabase"

type Location = Database["public"]["Tables"]["locations"]["Row"]
type LocationInsert = Database["public"]["Tables"]["locations"]["Insert"]
type LocationUpdate = Database["public"]["Tables"]["locations"]["Update"]

type Client = Database["public"]["Tables"]["clients"]["Row"]
type ClientInsert = Database["public"]["Tables"]["clients"]["Insert"]
type ClientUpdate = Database["public"]["Tables"]["clients"]["Update"]

type Appointment = Database["public"]["Tables"]["appointments"]["Row"]
type AppointmentInsert = Database["public"]["Tables"]["appointments"]["Insert"]
type AppointmentUpdate = Database["public"]["Tables"]["appointments"]["Update"]

type Treatment = Database["public"]["Tables"]["treatments"]["Row"]
type TreatmentInsert = Database["public"]["Tables"]["treatments"]["Insert"]
type TreatmentUpdate = Database["public"]["Tables"]["treatments"]["Update"]

type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"]
type UserProfileInsert = Database["public"]["Tables"]["user_profiles"]["Insert"]
type UserProfileUpdate = Database["public"]["Tables"]["user_profiles"]["Update"]

// Location operations
export async function getLocations(): Promise<Location[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

  if (error) {
    throw new Error(`Failed to fetch locations: ${error.message}`)
  }

  return data || []
}

export async function getLocationById(id: string): Promise<Location | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("locations").select("*").eq("id", id).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // Not found
    }
    throw new Error(`Failed to fetch location: ${error.message}`)
  }

  return data
}

export async function createLocation(location: LocationInsert): Promise<Location> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("locations")
    .insert({
      ...location,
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

// Client operations
export async function getClients(): Promise<Client[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("is_active", true)
    .order("last_name", { ascending: true })

  if (error) {
    throw new Error(`Failed to fetch clients: ${error.message}`)
  }

  return data || []
}

export async function getClientById(id: string): Promise<Client | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("clients").select("*").eq("id", id).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // Not found
    }
    throw new Error(`Failed to fetch client: ${error.message}`)
  }

  return data
}

export async function insertClient(client: ClientInsert): Promise<Client> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("clients")
    .insert({
      ...client,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create client: ${error.message}`)
  }

  return data
}

export async function updateClientById(id: string, updates: ClientUpdate): Promise<Client> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("clients")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update client: ${error.message}`)
  }

  return data
}

export async function deactivateClient(id: string): Promise<void> {
  const supabase = createServiceRoleClient()
  const { error } = await supabase
    .from("clients")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    throw new Error(`Failed to delete client: ${error.message}`)
  }
}

// Appointment operations
export async function getAppointments(): Promise<Appointment[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("appointment_date", { ascending: true })
    .order("start_time", { ascending: true })

  if (error) {
    throw new Error(`Failed to fetch appointments: ${error.message}`)
  }

  return data || []
}

export async function getAppointmentById(id: string): Promise<Appointment | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("appointments").select("*").eq("id", id).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // Not found
    }
    throw new Error(`Failed to fetch appointment: ${error.message}`)
  }

  return data
}

export async function createAppointment(appointment: AppointmentInsert): Promise<Appointment> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("appointments")
    .insert({
      ...appointment,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create appointment: ${error.message}`)
  }

  return data
}

export async function updateAppointmentById(id: string, updates: AppointmentUpdate): Promise<Appointment> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("appointments")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update appointment: ${error.message}`)
  }

  return data
}

export async function deleteAppointmentById(id: string): Promise<void> {
  const supabase = createServiceRoleClient()
  const { error } = await supabase.from("appointments").delete().eq("id", id)

  if (error) {
    throw new Error(`Failed to delete appointment: ${error.message}`)
  }
}

// Treatment operations
export async function getTreatments(): Promise<Treatment[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true).order("name")

  if (error) {
    throw new Error(`Failed to fetch treatments: ${error.message}`)
  }

  return data || []
}

export async function getTreatmentById(id: string): Promise<Treatment | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("treatments").select("*").eq("id", id).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // Not found
    }
    throw new Error(`Failed to fetch treatment: ${error.message}`)
  }

  return data
}

export async function createTreatment(treatment: TreatmentInsert): Promise<Treatment> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("treatments")
    .insert({
      ...treatment,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create treatment: ${error.message}`)
  }

  return data
}

export async function updateTreatmentById(id: string, updates: TreatmentUpdate): Promise<Treatment> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("treatments")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update treatment: ${error.message}`)
  }

  return data
}

export async function deactivateTreatment(id: string): Promise<void> {
  const supabase = createServiceRoleClient()
  const { error } = await supabase
    .from("treatments")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    throw new Error(`Failed to delete treatment: ${error.message}`)
  }
}

// User profile operations
export async function getUserProfiles(): Promise<UserProfile[]> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.from("user_profiles").select("*").eq("is_active", true).order("full_name")

  if (error) {
    throw new Error(`Failed to fetch user profiles: ${error.message}`)
  }

  return data || []
}

export async function getUserProfileById(id: string): Promise<UserProfile | null> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.from("user_profiles").select("*").eq("id", id).eq("is_active", true).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // Not found
    }
    throw new Error(`Failed to fetch user profile: ${error.message}`)
  }

  return data
}

export async function createUserProfile(profile: UserProfileInsert): Promise<UserProfile> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("user_profiles")
    .insert({
      ...profile,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create user profile: ${error.message}`)
  }

  return data
}

export async function updateUserProfileById(id: string, updates: UserProfileUpdate): Promise<UserProfile> {
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase
    .from("user_profiles")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update user profile: ${error.message}`)
  }

  return data
}

export async function deactivateUserProfile(id: string): Promise<void> {
  const supabase = createServiceRoleClient()
  const { error } = await supabase
    .from("user_profiles")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    throw new Error(`Failed to delete user profile: ${error.message}`)
  }
}
