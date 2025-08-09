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

    // Safely validate email
    const emailValue = typeof email === "string" ? email.trim() : ""
    const passwordValue = typeof password === "string" ? password : ""

    if (!emailValue) {
      return { success: false, error: "Email is required" }
    }

    if (!passwordValue) {
      return { success: false, error: "Password is required" }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailValue)) {
      return { success: false, error: "Please enter a valid email address" }
    }

    const normalizedEmail = emailValue.toLowerCase()

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: passwordValue,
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

    // Safely handle search term
    const searchValue = typeof searchTerm === "string" ? searchTerm.trim() : ""

    if (!searchValue) {
      return {
        success: false,
        error: "Search term is required",
      }
    }

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`email.ilike.%${searchValue}%,full_name.ilike.%${searchValue}%,phone.ilike.%${searchValue}%`)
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

    // Safely validate email
    const emailValue = typeof email === "string" ? email.trim() : ""

    if (!emailValue) {
      return {
        success: false,
        error: "Email is required",
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailValue)) {
      return {
        success: false,
        error: "Please enter a valid email address",
      }
    }

    const normalizedEmail = emailValue.toLowerCase()

    let query = supabase.from("client_profiles").select("*").eq("email", normalizedEmail).eq("is_active", true)

    if (phone && typeof phone === "string") {
      const phoneValue = phone.trim()
      if (phoneValue) {
        query = query.eq("phone", phoneValue)
      }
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

    if (criteria.id && typeof criteria.id === "string") {
      const idValue = criteria.id.trim()
      if (idValue) {
        query = query.eq("id", idValue)
      }
    } else if (criteria.email && typeof criteria.email === "string") {
      const emailValue = criteria.email.trim()
      if (!emailValue) {
        return {
          success: false,
          error: "Email cannot be empty",
        }
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(emailValue)) {
        return {
          success: false,
          error: "Please enter a valid email address",
        }
      }

      const normalizedEmail = emailValue.toLowerCase()
      query = query.eq("email", normalizedEmail)
    } else if (criteria.phone && typeof criteria.phone === "string") {
      const phoneValue = criteria.phone.trim()
      if (phoneValue) {
        query = query.eq("phone", phoneValue)
      }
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

    // Safely handle search term
    const searchValue = typeof searchTerm === "string" ? searchTerm.trim() : ""

    if (!searchValue) {
      return {
        success: false,
        error: "Search term is required",
      }
    }

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`email.ilike.%${searchValue}%,full_name.ilike.%${searchValue}%,phone.ilike.%${searchValue}%`)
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

    // Safely validate client ID
    const idValue = typeof clientId === "string" ? clientId.trim() : ""

    if (!idValue) {
      return {
        success: false,
        error: "Client ID is required",
      }
    }

    // TODO: Implement package retrieval when packages table is available
    const { data, error } = await supabase
      .from("client_packages")
      .select("*")
      .eq("client_id", idValue)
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

    // Safely validate client ID
    const idValue = typeof clientId === "string" ? clientId.trim() : ""

    if (!idValue) {
      return {
        success: false,
        error: "Client ID is required",
      }
    }

    const { error } = await supabase
      .from("client_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", idValue)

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

    // Safely validate client ID
    const idValue = typeof clientId === "string" ? clientId.trim() : ""

    if (!idValue) {
      return {
        success: false,
        error: "Client ID is required",
      }
    }

    const { error } = await supabase
      .from("client_profiles")
      .update({
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", idValue)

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
