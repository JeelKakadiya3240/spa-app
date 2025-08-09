import { createClient } from "@/lib/supabase"

export interface ClientProfile {
  id: string
  email: string
  full_name: string
  phone: string | null
  date_of_birth: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ClientSearchResult {
  success: boolean
  clients?: ClientProfile[]
  error?: string
}

export interface ClientResult {
  success: boolean
  client?: ClientProfile
  error?: string
}

// Get all clients
export async function getAllClients(): Promise<ClientSearchResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      clients: data || [],
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Search clients
export async function searchClients(query: string): Promise<ClientSearchResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      clients: data || [],
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get client by ID
export async function getClientById(id: string): Promise<ClientResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase.from("client_profiles").select("*").eq("id", id).single()

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      client: data,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Find client by various criteria
export async function findClientBy(criteria: {
  email?: string
  phone?: string
  full_name?: string
}): Promise<ClientResult> {
  try {
    const supabase = createClient()

    let query = supabase.from("client_profiles").select("*").eq("is_active", true)

    if (criteria.email) {
      query = query.eq("email", criteria.email)
    }
    if (criteria.phone) {
      query = query.eq("phone", criteria.phone)
    }
    if (criteria.full_name) {
      query = query.eq("full_name", criteria.full_name)
    }

    const { data, error } = await query.maybeSingle()

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      client: data || undefined,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Get client packages
export async function getClientPackages(clientId: string) {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("client_packages")
      .select("*")
      .eq("client_id", clientId)
      .eq("is_active", true)

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      packages: data || [],
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Deactivate client (soft delete)
export async function deactivateClient(clientId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()

    const { error } = await supabase
      .from("client_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", clientId)

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Reactivate client
export async function reactivateClient(clientId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()

    const { error } = await supabase
      .from("client_profiles")
      .update({
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", clientId)

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Staff lookup client
export async function staffLookupClient(query: string) {
  return searchClients(query)
}

// Verify client credentials
export async function verifyClientCredentials(email: string, phone?: string) {
  return findClientBy({ email, phone })
}
