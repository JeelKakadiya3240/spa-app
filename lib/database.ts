import { createServiceRoleClient } from "./supabase"
import type { Database } from "./supabase"

export type Location = Database["public"]["Tables"]["locations"]["Row"]
export type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"]
export type Client = Database["public"]["Tables"]["clients"]["Row"]
export type Appointment = Database["public"]["Tables"]["appointments"]["Row"]
export type Treatment = Database["public"]["Tables"]["treatments"]["Row"]

export async function getLocations(): Promise<Location[]> {
  try {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error fetching locations:", error)
    throw error
  }
}

export async function getLocationById(id: string): Promise<Location | null> {
  try {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.from("locations").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null
      }
      throw error
    }

    return data
  } catch (error) {
    console.error("Error fetching location:", error)
    return null
  }
}

export async function createLocation(locationData: {
  name: string
  slug: string
  address: string
  phone: string
  email: string
}): Promise<Location> {
  try {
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
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      throw error
    }

    return data
  } catch (error) {
    console.error("Error creating location:", error)
    throw error
  }
}

export async function updateLocation(
  id: string,
  updates: Partial<Database["public"]["Tables"]["locations"]["Update"]>,
): Promise<Location> {
  try {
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
      throw error
    }

    return data
  } catch (error) {
    console.error("Error updating location:", error)
    throw error
  }
}

export async function deleteLocation(id: string): Promise<void> {
  try {
    const supabase = createServiceRoleClient()

    const { error } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      throw error
    }
  } catch (error) {
    console.error("Error deleting location:", error)
    throw error
  }
}

export async function getUserProfiles(): Promise<UserProfile[]> {
  try {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.from("user_profiles").select("*").order("full_name")

    if (error) {
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error fetching user profiles:", error)
    throw error
  }
}

export async function getClients(): Promise<Client[]> {
  try {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.from("clients").select("*").eq("is_active", true).order("first_name")

    if (error) {
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error fetching clients:", error)
    throw error
  }
}

export async function getAppointments(): Promise<Appointment[]> {
  try {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("appointments")
      .select("*")
      .order("appointment_date", { ascending: false })
      .limit(100)

    if (error) {
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error fetching appointments:", error)
    throw error
  }
}

export async function getTreatments(): Promise<Treatment[]> {
  try {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.from("treatments").select("*").eq("is_active", true).order("name")

    if (error) {
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error fetching treatments:", error)
    throw error
  }
}

export async function getDashboardStats() {
  try {
    const supabase = createServiceRoleClient()

    // Get counts for dashboard
    const [locationsResult, usersResult, clientsResult, appointmentsResult] = await Promise.all([
      supabase.from("locations").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("user_profiles").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("clients").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase
        .from("appointments")
        .select("*", { count: "exact", head: true })
        .gte("appointment_date", new Date().toISOString().split("T")[0]),
    ])

    return {
      locations: locationsResult.count || 0,
      users: usersResult.count || 0,
      clients: clientsResult.count || 0,
      upcomingAppointments: appointmentsResult.count || 0,
    }
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return {
      locations: 0,
      users: 0,
      clients: 0,
      upcomingAppointments: 0,
    }
  }
}
