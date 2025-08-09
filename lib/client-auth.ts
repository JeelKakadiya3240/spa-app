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

// Staff lookup client function
export async function staffLookupClient(query: string): Promise<ClientSearchResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`)
      .eq("is_active", true)
      .limit(10)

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

// Verify client credentials
export async function verifyClientCredentials(email: string, phone?: string): Promise<ClientResult> {
  try {
    const supabase = createClient()

    let query = supabase
      .from("client_profiles")
      .select("*")
      .eq("email", email.toLowerCase().trim())
      .eq("is_active", true)

    if (phone) {
      query = query.eq("phone", phone)
    }

    const { data, error } = await query.single()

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
  id?: string
}): Promise<ClientResult> {
  try {
    const supabase = createClient()

    let query = supabase.from("client_profiles").select("*").eq("is_active", true)

    if (criteria.id) {
      query = query.eq("id", criteria.id)
    } else if (criteria.email) {
      query = query.eq("email", criteria.email.toLowerCase().trim())
    } else if (criteria.phone) {
      query = query.eq("phone", criteria.phone)
    } else {
      return {
        success: false,
        error: "At least one search criteria must be provided",
      }
    }

    const { data, error } = await query.single()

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
      .limit(50)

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

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .eq("id", id)
      .eq("is_active", true)
      .single()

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

// Get client packages (placeholder - would need packages table)
export async function getClientPackages(
  clientId: string,
): Promise<{ success: boolean; packages?: any[]; error?: string }> {
  try {
    // This would query a packages table when implemented
    return {
      success: true,
      packages: [],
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
