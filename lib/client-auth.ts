import { createClient } from "@/lib/supabase"

export interface ClientProfile {
  id?: string
  email: string
  phone: string
  first_name: string
  last_name: string
  full_name: string
  membership_number: string
  qr_code: string
  date_of_birth?: string
  preferred_location_id?: string
  created_at?: string
  updated_at?: string
  last_visit?: string
  total_visits?: number
  is_active?: boolean
}

export interface ClientSession {
  id: string
  client_id: string
  access_token: string
  expires_at: string
  login_method: "credentials" | "qr_code"
  created_at: string
  last_used_at: string
}

export interface ClientPackage {
  id: string
  client_id: string
  package_id: string
  purchase_date: string
  expiry_date?: string
  sessions_total: number
  sessions_used: number
  sessions_remaining: number
  amount_paid: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ClientAppointment {
  id: string
  client_id: string
  location_id: string
  treatment_id?: string
  package_session_id?: string
  appointment_date: string
  duration: number
  status: "scheduled" | "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show"
  notes?: string
  staff_id?: string
  created_at: string
  updated_at: string
}

export interface ClientAuthResult {
  success: boolean
  client?: ClientProfile
  error?: string
}

// Generate unique membership number
export function generateMembershipNumber(): string {
  const prefix = "JSO"
  const timestamp = Date.now().toString().slice(-6)
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0")
  return `${prefix}${timestamp}${random}`
}

// Generate unique QR code
export function generateQRCode(): string {
  return `QR${Date.now()}${Math.floor(Math.random() * 10000)}`
}

// Create new client profile
export async function createClientProfile(data: Partial<ClientProfile>): Promise<ClientProfile> {
  const supabase = createClient()

  try {
    const clientData = {
      ...data,
      full_name:
        data.first_name && data.last_name
          ? `${data.first_name} ${data.last_name}`.trim()
          : data.full_name || data.email,
      membership_number: data.membership_number || generateMembershipNumber(),
      qr_code: data.qr_code || generateQRCode(),
      is_active: data.is_active !== undefined ? data.is_active : true,
      total_visits: data.total_visits || 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: newClient, error } = await supabase.from("client_profiles").insert([clientData]).select().single()

    if (error) {
      console.error("Error creating client profile:", error)
      throw new Error(error.message || "Failed to create client profile")
    }

    return newClient
  } catch (error) {
    console.error("Error in createClientProfile:", error)
    throw error
  }
}

// Get all clients
export async function getAllClients(): Promise<ClientProfile[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.from("client_profiles").select("*").order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching clients:", error)
      throw new Error(error.message || "Failed to fetch clients")
    }

    return data || []
  } catch (error) {
    console.error("Error in getAllClients:", error)
    throw error
  }
}

// Search clients
export async function searchClients(searchTerm: string): Promise<ClientProfile[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(
        `full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,membership_number.ilike.%${searchTerm}%`,
      )
      .order("created_at", { ascending: false })
      .limit(50)

    if (error) {
      console.error("Error searching clients:", error)
      throw new Error(error.message || "Failed to search clients")
    }

    return data || []
  } catch (error) {
    console.error("Error in searchClients:", error)
    throw error
  }
}

// Get client by ID
export async function getClientById(id: string): Promise<ClientProfile | null> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.from("client_profiles").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // No rows returned
      }
      console.error("Error fetching client:", error)
      throw new Error(error.message || "Failed to fetch client")
    }

    return data
  } catch (error) {
    console.error("Error in getClientById:", error)
    throw error
  }
}

// Update client profile
export async function updateClientProfile(id: string, updates: Partial<ClientProfile>): Promise<ClientProfile> {
  const supabase = createClient()

  try {
    // Calculate full_name if first_name or last_name changed
    if (updates.first_name || updates.last_name) {
      const current = await getClientById(id)
      if (current) {
        const firstName = updates.first_name || current.first_name
        const lastName = updates.last_name || current.last_name
        updates.full_name = `${firstName || ""} ${lastName || ""}`.trim() || updates.email || current.email
      }
    }

    const { data, error } = await supabase
      .from("client_profiles")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating client profile:", error)
      throw new Error(error.message || "Failed to update client profile")
    }

    return data
  } catch (error) {
    console.error("Error in updateClientProfile:", error)
    throw error
  }
}

// Get client packages
export async function getClientPackages(clientId: string): Promise<ClientPackage[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_packages")
      .select("*")
      .eq("client_id", clientId)
      .order("purchase_date", { ascending: false })

    if (error) {
      console.error("Error fetching client packages:", error)
      throw new Error(error.message || "Failed to fetch client packages")
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientPackages:", error)
    throw error
  }
}

// Get client appointments
export async function getClientAppointments(clientId: string): Promise<ClientAppointment[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_appointments")
      .select("*")
      .eq("client_id", clientId)
      .order("appointment_date", { ascending: false })
      .limit(20)

    if (error) {
      console.error("Error fetching client appointments:", error)
      throw new Error(error.message || "Failed to fetch client appointments")
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientAppointments:", error)
    throw error
  }
}

// Create client session
export async function createClientSession(
  clientId: string,
  loginMethod: "credentials" | "qr_code" = "credentials",
): Promise<ClientSession> {
  const supabase = createClient()

  try {
    const accessToken = `token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours

    const { data, error } = await supabase
      .from("client_sessions")
      .insert([
        {
          client_id: clientId,
          access_token: accessToken,
          expires_at: expiresAt,
          login_method: loginMethod,
          created_at: new Date().toISOString(),
          last_used_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating client session:", error)
      throw new Error(error.message || "Failed to create client session")
    }

    return data
  } catch (error) {
    console.error("Error in createClientSession:", error)
    throw error
  }
}

// Get client session
export async function getClientSession(accessToken: string): Promise<ClientSession | null> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_sessions")
      .select("*")
      .eq("access_token", accessToken)
      .gt("expires_at", new Date().toISOString())
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // No rows returned
      }
      console.error("Error fetching client session:", error)
      throw new Error(error.message || "Failed to fetch client session")
    }

    return data
  } catch (error) {
    console.error("Error in getClientSession:", error)
    throw error
  }
}

// Deactivate client
export async function deactivateClient(id: string): Promise<ClientProfile> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deactivating client:", error)
      throw new Error(error.message || "Failed to deactivate client")
    }

    return data
  } catch (error) {
    console.error("Error in deactivateClient:", error)
    throw error
  }
}

// Reactivate client
export async function reactivateClient(id: string): Promise<ClientProfile> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_profiles")
      .update({
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error reactivating client:", error)
      throw new Error(error.message || "Failed to reactivate client")
    }

    return data
  } catch (error) {
    console.error("Error in reactivateClient:", error)
    throw error
  }
}

// Staff lookup function for finding clients
export async function staffLookupClient(searchTerm: string): Promise<ClientProfile[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(
        `full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,membership_number.ilike.%${searchTerm}%`,
      )
      .eq("is_active", true)
      .order("full_name", { ascending: true })
      .limit(10)

    if (error) {
      console.error("Error in staff lookup:", error)
      throw new Error(error.message || "Failed to lookup client")
    }

    return data || []
  } catch (error) {
    console.error("Error in staffLookupClient:", error)
    throw error
  }
}

// Get client by membership number
export async function getClientByMembership(membershipNumber: string): Promise<ClientProfile | null> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .eq("membership_number", membershipNumber)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // No rows returned
      }
      console.error("Error fetching client by membership:", error)
      throw new Error(error.message || "Failed to fetch client by membership")
    }

    return data
  } catch (error) {
    console.error("Error in getClientByMembership:", error)
    throw error
  }
}

// Get client by QR code
export async function getClientByQRCode(qrCode: string): Promise<ClientProfile | null> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.from("client_profiles").select("*").eq("qr_code", qrCode).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // No rows returned
      }
      console.error("Error fetching client by QR code:", error)
      throw new Error(error.message || "Failed to fetch client by QR code")
    }

    return data
  } catch (error) {
    console.error("Error in getClientByQRCode:", error)
    throw error
  }
}

// MISSING EXPORTS - Adding the required functions for client login

// Verify client credentials (email/phone + membership number)
export async function verifyClientCredentials(
  emailOrPhone: string,
  contactType: "email" | "phone",
  membershipNumber: string,
): Promise<ClientAuthResult> {
  const supabase = createClient()

  try {
    console.log("Verifying credentials:", { emailOrPhone, contactType, membershipNumber })

    // Build the query based on contact type
    let query = supabase
      .from("client_profiles")
      .select("*")
      .eq("membership_number", membershipNumber)
      .eq("is_active", true)

    if (contactType === "email") {
      query = query.eq("email", emailOrPhone)
    } else {
      query = query.eq("phone", emailOrPhone)
    }

    const { data, error } = await query.single()

    if (error) {
      console.error("Database error:", error)
      if (error.code === "PGRST116") {
        return {
          success: false,
          error: "Invalid credentials. Please check your information and try again.",
        }
      }
      return {
        success: false,
        error: "An error occurred during login. Please try again.",
      }
    }

    if (!data) {
      return {
        success: false,
        error: "Invalid credentials. Please check your information and try again.",
      }
    }

    console.log("Client found:", data)

    return {
      success: true,
      client: data,
    }
  } catch (error) {
    console.error("Error in verifyClientCredentials:", error)
    return {
      success: false,
      error: "An unexpected error occurred. Please try again.",
    }
  }
}

// Find client by various identifiers
export async function findClientBy(
  identifier: string,
  type: "email" | "phone" | "membership_number" | "qr_code",
): Promise<ClientAuthResult> {
  const supabase = createClient()

  try {
    console.log("Finding client by:", { identifier, type })

    const { data, error } = await supabase
      .from("client_profiles")
      .select("*")
      .eq(type, identifier)
      .eq("is_active", true)
      .single()

    if (error) {
      console.error("Database error:", error)
      if (error.code === "PGRST116") {
        return {
          success: false,
          error: `No active client found with this ${type.replace("_", " ")}.`,
        }
      }
      return {
        success: false,
        error: "An error occurred during lookup. Please try again.",
      }
    }

    if (!data) {
      return {
        success: false,
        error: `No active client found with this ${type.replace("_", " ")}.`,
      }
    }

    console.log("Client found:", data)

    return {
      success: true,
      client: data,
    }
  } catch (error) {
    console.error("Error in findClientBy:", error)
    return {
      success: false,
      error: "An unexpected error occurred. Please try again.",
    }
  }
}
