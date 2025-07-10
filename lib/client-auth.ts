import { createClient } from "@/lib/supabase"

export interface ClientProfile {
  id: string
  email: string
  phone: string
  first_name: string
  last_name: string
  full_name: string
  membership_number: string
  qr_code: string
  date_of_birth?: string
  preferred_location_id?: string
  created_at: string
  updated_at: string
  last_visit?: string
  total_visits: number
  is_active: boolean
}

export interface ClientSession {
  client: ClientProfile
  access_token: string
  expires_at: string
  login_method: "credentials" | "qr_code"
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
export async function createClientProfile(data: {
  email: string
  phone: string
  first_name: string
  last_name: string
  date_of_birth?: string
  preferred_location_id?: string
}): Promise<{ success: boolean; client?: ClientProfile; error?: string }> {
  try {
    const supabase = createClient()

    // Check if client already exists
    const { data: existing, error: existingError } = await supabase
      .from("client_profiles")
      .select("id")
      .or(`email.eq.${data.email},phone.eq.${data.phone}`)
      .maybeSingle()

    if (existingError) {
      console.error("Error checking existing client:", existingError)
      throw existingError
    }

    if (existing) {
      return { success: false, error: "Client already exists with this email or phone" }
    }

    // Create new client
    const clientData = {
      ...data,
      full_name: `${data.first_name} ${data.last_name}`.trim(),
      membership_number: generateMembershipNumber(),
      qr_code: generateQRCode(),
      total_visits: 0,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: client, error } = await supabase.from("client_profiles").insert([clientData]).select().single()

    if (error) {
      console.error("Error creating client:", error)
      throw error
    }

    return { success: true, client }
  } catch (error) {
    console.error("Error creating client profile:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create client profile",
    }
  }
}

// Find client by various identifiers
export async function findClientBy(
  identifier: string,
  type: "email" | "phone" | "membership" | "qr_code",
): Promise<{ success: boolean; client?: ClientProfile; error?: string }> {
  try {
    const supabase = createClient()

    console.log(`🔍 Looking for client by ${type}:`, identifier)

    let query = supabase.from("client_profiles").select("*")

    switch (type) {
      case "email":
        query = query.eq("email", identifier.toLowerCase().trim())
        break
      case "phone":
        // Normalize phone number (remove spaces, dashes, etc.)
        const normalizedPhone = identifier.replace(/\D/g, "")
        console.log(`📱 Normalized phone: ${identifier} -> ${normalizedPhone}`)
        query = query.eq("phone", normalizedPhone)
        break
      case "membership":
        query = query.eq("membership_number", identifier.toUpperCase().trim())
        break
      case "qr_code":
        query = query.eq("qr_code", identifier.trim())
        break
    }

    const { data: client, error } = await query.maybeSingle()

    console.log(`📊 Query result for ${type}:`, {
      client: client ? { id: client.id, email: client.email, membership: client.membership_number } : null,
      error: error ? error.message : null,
    })

    if (error) {
      console.error(`❌ Database error for ${type} lookup:`, error)

      // Check if it's an RLS error
      if (error.message?.includes("RLS") || error.message?.includes("policy") || error.code === "42501") {
        return {
          success: false,
          error: "Database access restricted. Please contact support or try again later.",
        }
      }

      throw error
    }

    if (!client) {
      console.log(`❌ No client found with ${type}: ${identifier}`)
      return { success: false, error: `No client found with this ${type}` }
    }

    if (!client.is_active) {
      console.log(`⚠️ Client found but inactive:`, client.id)
      return { success: false, error: "Client account is inactive" }
    }

    console.log(`✅ Client found:`, { id: client.id, name: client.full_name, email: client.email })
    return { success: true, client }
  } catch (error) {
    console.error(`💥 Error finding client by ${type}:`, error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to find client",
    }
  }
}

// Verify client credentials (email/phone + membership number must match same client)
export async function verifyClientCredentials(
  emailPhone: string,
  emailPhoneType: "email" | "phone",
  membershipNumber: string,
): Promise<{ success: boolean; client?: ClientProfile; error?: string }> {
  try {
    console.log("🔐 Verifying credentials:", {
      emailPhone,
      emailPhoneType,
      membershipNumber: membershipNumber.substring(0, 6) + "...",
    })

    // Find client by email/phone
    const emailPhoneResult = await findClientBy(emailPhone, emailPhoneType)
    if (!emailPhoneResult.success || !emailPhoneResult.client) {
      console.log(`❌ ${emailPhoneType} lookup failed:`, emailPhoneResult.error)
      return { success: false, error: `No client found with this ${emailPhoneType}` }
    }

    // Find client by membership number
    const membershipResult = await findClientBy(membershipNumber, "membership")
    if (!membershipResult.success || !membershipResult.client) {
      console.log("❌ Membership lookup failed:", membershipResult.error)
      return { success: false, error: "No client found with this membership number" }
    }

    // Check if both identifiers belong to the same client
    if (emailPhoneResult.client.id !== membershipResult.client.id) {
      console.log("❌ Credential mismatch:", {
        emailPhoneClientId: emailPhoneResult.client.id,
        emailPhoneClientName: emailPhoneResult.client.full_name,
        membershipClientId: membershipResult.client.id,
        membershipClientName: membershipResult.client.full_name,
      })
      return {
        success: false,
        error: `The ${emailPhoneType} and membership number don't match the same account`,
      }
    }

    // Update last login
    const supabase = createClient()
    const { error: updateError } = await supabase
      .from("client_profiles")
      .update({
        last_visit: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", emailPhoneResult.client.id)

    if (updateError) {
      console.warn("⚠️ Failed to update last visit:", updateError)
      // Don't fail the login for this
    }

    console.log("✅ Credentials verified successfully for:", emailPhoneResult.client.full_name)
    return { success: true, client: emailPhoneResult.client }
  } catch (error) {
    console.error("💥 Error verifying client credentials:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to verify credentials",
    }
  }
}

// Get current client session
export async function getCurrentClientSession(
  accessToken: string,
): Promise<{ success: boolean; session?: ClientSession; error?: string }> {
  try {
    const supabase = createClient()

    // Find valid session
    const { data: sessionData, error: sessionError } = await supabase
      .from("client_sessions")
      .select(`
        *,
        client_profiles (*)
      `)
      .eq("access_token", accessToken)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle()

    if (sessionError || !sessionData) {
      return { success: false, error: "Invalid or expired session" }
    }

    const session: ClientSession = {
      client: sessionData.client_profiles,
      access_token: sessionData.access_token,
      expires_at: sessionData.expires_at,
      login_method: sessionData.login_method,
    }

    return { success: true, session }
  } catch (error) {
    console.error("Error getting client session:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to get session",
    }
  }
}

// Staff lookup client (no authentication required)
export async function staffLookupClient(
  identifier: string,
  type: "email" | "phone" | "membership" | "qr_code",
): Promise<{ success: boolean; client?: ClientProfile; error?: string }> {
  try {
    // Staff can lookup any client without authentication
    const result = await findClientBy(identifier, type)

    if (result.success && result.client) {
      // Update last staff lookup
      const supabase = createClient()
      await supabase
        .from("client_profiles")
        .update({
          updated_at: new Date().toISOString(),
        })
        .eq("id", result.client.id)
    }

    return result
  } catch (error) {
    console.error("Error in staff lookup:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to lookup client",
    }
  }
}

// Search clients (for staff)
export async function searchClients(
  query: string,
  limit = 20,
): Promise<{ success: boolean; clients?: ClientProfile[]; error?: string }> {
  try {
    const supabase = createClient()

    const { data: clients, error } = await supabase
      .from("client_profiles")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%,membership_number.ilike.%${query}%`)
      .eq("is_active", true)
      .order("last_visit", { ascending: false, nullsLast: true })
      .limit(limit)

    if (error) throw error

    return { success: true, clients: clients || [] }
  } catch (error) {
    console.error("Error searching clients:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to search clients",
    }
  }
}

// Logout client
export async function logoutClient(accessToken: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()

    // Delete session
    await supabase.from("client_sessions").delete().eq("access_token", accessToken)

    return { success: true }
  } catch (error) {
    console.error("Error logging out client:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to logout",
    }
  }
}

// Update client profile
export async function updateClientProfile(
  clientId: string,
  updates: Partial<ClientProfile>,
): Promise<{ success: boolean; client?: ClientProfile; error?: string }> {
  try {
    const supabase = createClient()

    // Calculate full_name if first_name or last_name changed
    if (updates.first_name || updates.last_name) {
      const { data: current } = await supabase
        .from("client_profiles")
        .select("first_name, last_name")
        .eq("id", clientId)
        .single()

      if (current) {
        const firstName = updates.first_name || current.first_name
        const lastName = updates.last_name || current.last_name
        updates.full_name = `${firstName} ${lastName}`.trim()
      }
    }

    updates.updated_at = new Date().toISOString()

    const { data: client, error } = await supabase
      .from("client_profiles")
      .update(updates)
      .eq("id", clientId)
      .select()
      .single()

    if (error) throw error

    return { success: true, client }
  } catch (error) {
    console.error("Error updating client profile:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update profile",
    }
  }
}
