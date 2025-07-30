import { createClient } from "@/lib/supabase"

const supabase = createClient()

export interface EnhancedClientProfile {
  id: string
  email: string
  phone: string
  first_name: string
  last_name: string
  full_name: string
  membership_number: string | null
  qr_code: string | null
  date_of_birth: string | null
  preferred_location_id: string | null
  address: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  medical_conditions: string | null
  allergies: string | null
  medications: string | null
  marketing_consent: boolean
  notes: string | null
  created_at: string
  updated_at: string
  last_visit: string | null
  total_visits: number
  is_active: boolean
  // Computed fields from view
  preferred_location_name?: string
  client_tier?: "New" | "Regular" | "Frequent" | "VIP"
  visit_status?: "Never visited" | "Recent" | "Inactive" | "Long inactive"
  has_health_considerations?: boolean
}

export interface CreateClientData {
  email: string
  phone: string
  first_name: string
  last_name: string
  date_of_birth?: string
  preferred_location_id?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  marketing_consent?: boolean
  notes?: string
}

export interface UpdateClientData {
  email?: string
  phone?: string
  first_name?: string
  last_name?: string
  date_of_birth?: string
  preferred_location_id?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  marketing_consent?: boolean
  notes?: string
  is_active?: boolean
}

// Get all clients with enhanced data
export async function getAllClients(): Promise<EnhancedClientProfile[]> {
  try {
    const { data, error } = await supabase.from("client_overview").select("*").order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching clients:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getAllClients:", error)
    return []
  }
}

// Get client by ID
export async function getClientById(id: string): Promise<EnhancedClientProfile | null> {
  try {
    const { data, error } = await supabase.from("client_overview").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null
      }
      console.error("Error fetching client:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in getClientById:", error)
    return null
  }
}

// Find client by email, phone, membership number, or QR code
export async function findClient(identifier: string): Promise<EnhancedClientProfile | null> {
  try {
    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`email.eq.${identifier},phone.eq.${identifier},membership_number.eq.${identifier},qr_code.eq.${identifier}`)
      .eq("is_active", true)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null
      }
      console.error("Error finding client:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in findClient:", error)
    return null
  }
}

// Update client visit tracking
export async function updateClientVisit(clientId: string): Promise<void> {
  try {
    const { error } = await supabase.rpc("update_client_visit", {
      client_id: clientId,
    })

    if (error) {
      console.error("Error updating client visit:", error)
      throw new Error(error.message)
    }
  } catch (error) {
    console.error("Error in updateClientVisit:", error)
    throw error
  }
}

// Search clients by name, email, phone, or membership number
export async function searchClients(query: string): Promise<EnhancedClientProfile[]> {
  try {
    const { data, error } = await supabase
      .from("client_overview")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%,membership_number.ilike.%${query}%`)
      .order("full_name")

    if (error) {
      console.error("Error searching clients:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in searchClients:", error)
    return []
  }
}

// Get clients by tier
export async function getClientsByTier(tier: "New" | "Regular" | "Frequent" | "VIP"): Promise<EnhancedClientProfile[]> {
  try {
    const { data, error } = await supabase
      .from("client_overview")
      .select("*")
      .eq("client_tier", tier)
      .order("total_visits", { ascending: false })

    if (error) {
      console.error("Error fetching clients by tier:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientsByTier:", error)
    return []
  }
}

// Get clients with health considerations
export async function getClientsWithHealthConsiderations(): Promise<EnhancedClientProfile[]> {
  try {
    const { data, error } = await supabase
      .from("client_overview")
      .select("*")
      .eq("has_health_considerations", true)
      .order("full_name")

    if (error) {
      console.error("Error fetching clients with health considerations:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientsWithHealthConsiderations:", error)
    return []
  }
}

// Get client statistics
export async function getClientStatistics(): Promise<{
  total_clients: number
  new_clients: number
  regular_clients: number
  frequent_clients: number
  vip_clients: number
  clients_with_health_considerations: number
  marketing_consent_count: number
}> {
  try {
    const { data, error } = await supabase
      .from("client_overview")
      .select("client_tier, has_health_considerations, marketing_consent")

    if (error) {
      console.error("Error fetching client statistics:", error)
      throw new Error(error.message)
    }

    const stats = {
      total_clients: data?.length || 0,
      new_clients: data?.filter((c) => c.client_tier === "New").length || 0,
      regular_clients: data?.filter((c) => c.client_tier === "Regular").length || 0,
      frequent_clients: data?.filter((c) => c.client_tier === "Frequent").length || 0,
      vip_clients: data?.filter((c) => c.client_tier === "VIP").length || 0,
      clients_with_health_considerations: data?.filter((c) => c.has_health_considerations).length || 0,
      marketing_consent_count: data?.filter((c) => c.marketing_consent).length || 0,
    }

    return stats
  } catch (error) {
    console.error("Error in getClientStatistics:", error)
    return {
      total_clients: 0,
      new_clients: 0,
      regular_clients: 0,
      frequent_clients: 0,
      vip_clients: 0,
      clients_with_health_considerations: 0,
      marketing_consent_count: 0,
    }
  }
}

// Authenticate client by membership number or QR code
export async function authenticateClient(identifier: string): Promise<EnhancedClientProfile | null> {
  try {
    const client = await findClient(identifier)

    if (client) {
      // Update last visit when client authenticates
      await updateClientVisit(client.id)

      // Return updated client data
      return await getClientById(client.id)
    }

    return null
  } catch (error) {
    console.error("Error in authenticateClient:", error)
    return null
  }
}
