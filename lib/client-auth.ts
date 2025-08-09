import { createClient } from "@/lib/supabase"
import type { User } from "@supabase/supabase-js"

export interface ClientProfile {
  id: string
  email: string
  full_name: string
  phone: string | null
  date_of_birth: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  medical_conditions: string | null
  allergies: string | null
  medications: string | null
  preferred_location_id: string | null
  membership_type: string | null
  membership_start_date: string | null
  membership_end_date: string | null
  total_visits: number
  last_visit_date: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ClientUser {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
}

export interface ClientAuthResult {
  success: boolean
  user?: ClientUser
  client?: ClientProfile
  error?: string
}

export interface ClientSearchResult {
  success: boolean
  clients?: ClientProfile[]
  error?: string
}

// Client-side authentication functions
export async function getClientUser(): Promise<ClientUser | null> {
  try {
    const supabase = createClient()

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return null
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return null
    }

    return profile
  } catch (error) {
    console.error("Error getting client user:", error)
    return null
  }
}

export async function signInWithEmail(email: string, password: string): Promise<ClientAuthResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return { success: false, error: error.message }
    }

    if (!data.user) {
      return { success: false, error: "No user returned" }
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", data.user.id)
      .single()

    if (profileError) {
      return { success: false, error: profileError.message }
    }

    return { success: true, user: profile }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function getCurrentSession() {
  try {
    const supabase = createClient()
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error) {
      return { session: null, error: error.message }
    }

    return { session, error: null }
  } catch (error) {
    return {
      session: null,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Listen to auth state changes
export function onAuthStateChange(callback: (user: User | null) => void) {
  const supabase = createClient()

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    callback(session?.user ?? null)
  })

  return subscription
}

// Staff lookup for clients
export async function staffLookupClient(searchTerm: string): Promise<ClientSearchResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`email.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`)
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
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Verify client credentials
export async function verifyClientCredentials(email: string, phone?: string): Promise<ClientAuthResult> {
  try {
    const supabase = createClient()

    let query = supabase
      .from("client_profiles")
      .select("*")
      .eq("email", email.toLowerCase().trim())
      .eq("is_active", true)

    if (phone) {
      query = query.eq("phone", phone.trim())
    }

    const { data, error } = await query.single()

    if (error || !data) {
      return {
        success: false,
        error: "Client not found or inactive",
      }
    }

    return {
      success: true,
      client: data,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Find client by various criteria
export async function findClientBy(criteria: {
  email?: string
  phone?: string
  id?: string
}): Promise<ClientAuthResult> {
  try {
    const supabase = createClient()

    let query = supabase.from("client_profiles").select("*").eq("is_active", true)

    if (criteria.id) {
      query = query.eq("id", criteria.id)
    } else if (criteria.email) {
      query = query.eq("email", criteria.email.toLowerCase().trim())
    } else if (criteria.phone) {
      query = query.eq("phone", criteria.phone.trim())
    } else {
      return {
        success: false,
        error: "At least one search criteria must be provided",
      }
    }

    const { data, error } = await query.single()

    if (error || !data) {
      return {
        success: false,
        error: "Client not found",
      }
    }

    return {
      success: true,
      client: data,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Search clients
export async function searchClients(searchTerm: string): Promise<ClientSearchResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`email.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`)
      .eq("is_active", true)
      .order("full_name")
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
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Get client by ID
export async function getClientById(clientId: string): Promise<ClientAuthResult> {
  return findClientBy({ id: clientId })
}

// Get client packages (placeholder)
export async function getClientPackages(clientId: string): Promise<{
  success: boolean
  packages?: any[]
  error?: string
}> {
  try {
    const supabase = createClient()

    // TODO: Implement package retrieval when packages table is available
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
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Deactivate client (soft delete)
export async function deactivateClient(
  clientId: string,
  deactivatedBy?: string,
): Promise<{
  success: boolean
  error?: string
}> {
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
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Reactivate client
export async function reactivateClient(
  clientId: string,
  reactivatedBy?: string,
): Promise<{
  success: boolean
  error?: string
}> {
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
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Get all clients
export async function getAllClients(): Promise<ClientSearchResult> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase.from("client_profiles").select("*").eq("is_active", true).order("full_name")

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
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}
