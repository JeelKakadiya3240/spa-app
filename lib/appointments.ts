import { createClient } from "@/lib/supabase"

const supabase = createClient()

export interface Appointment {
  id: string
  client_id: string
  location_id: string
  appointment_date: string
  appointment_time: string
  status: "scheduled" | "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show"
  total_amount: number
  payment_method?: string
  payment_status: "pending" | "paid" | "refunded" | "failed"
  notes?: string
  created_at: string
  updated_at: string
  // Joined data
  client?: {
    id: string
    full_name: string
    first_name: string
    last_name: string
    email: string
    phone?: string
    membership_number?: string
    is_member?: boolean
  }
  location?: {
    id: string
    name: string
    address: string
    city: string
    state: string
  }
  treatments?: AppointmentTreatment[]
  addons?: AppointmentAddon[]
  packages?: AppointmentPackage[]
}

export interface AppointmentTreatment {
  id: string
  appointment_id: string
  treatment_id: string
  price: number
  duration: number
  created_at: string
  treatment?: {
    id: string
    name: string
    description?: string
  }
}

export interface AppointmentAddon {
  id: string
  appointment_id: string
  treatment_addon_id: string
  price: number
  consent_given: boolean
  created_at: string
  addon?: {
    id: string
    name: string
    description?: string
  }
}

export interface AppointmentPackage {
  id: string
  appointment_id: string
  package_session_id: string
  sessions_used: number
  created_at: string
  package_session?: {
    id: string
    package_id: string
    sessions_remaining: number
    package?: {
      id: string
      name: string
    }
  }
}

export interface CreateAppointmentData {
  client_info: {
    first_name: string
    last_name: string
    email: string
    phone?: string
    notes?: string
  }
  location_id: string
  appointment_date: string
  appointment_time: string
  treatments: Array<{
    treatment_id: string
    addons: Array<{
      addon_id: string
      consent_given: boolean
    }>
  }>
  package_session_id?: string
  payment_method: string
  notes?: string
}

// Generate a unique membership number (only for actual members)
function generateMembershipNumber(): string {
  const timestamp = Date.now().toString().slice(-6) // Last 6 digits of timestamp
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0") // 3 digit random
  return `JSO${timestamp}${random}` // JSO prefix for your spa
}

// Generate a unique QR code for members
function generateQRCode(): string {
  return `QR${Date.now()}${Math.floor(Math.random() * 10000)}`
}

// Create a new appointment
export async function createAppointment(appointmentData: CreateAppointmentData): Promise<Appointment> {
  try {
    console.log("🔄 Creating appointment:", appointmentData)

    // First, create or get the client
    let clientId: string

    // Check if client exists by email
    const { data: existingClient, error: clientSearchError } = await supabase
      .from("client_profiles")
      .select("id")
      .eq("email", appointmentData.client_info.email)
      .maybeSingle()

    if (clientSearchError) {
      console.error("Error searching for client:", clientSearchError)
      throw new Error(`Error searching for client: ${clientSearchError.message}`)
    }

    if (existingClient) {
      clientId = existingClient.id
      console.log("✅ Using existing client:", clientId)
    } else {
      // Create new client as a regular client (NOT a member yet)
      const clientData: any = {
        first_name: appointmentData.client_info.first_name,
        last_name: appointmentData.client_info.last_name,
        full_name: `${appointmentData.client_info.first_name} ${appointmentData.client_info.last_name}`,
        email: appointmentData.client_info.email,
        is_active: true,
      }

      // Only add phone if provided
      if (appointmentData.client_info.phone) {
        clientData.phone = appointmentData.client_info.phone
      }

      // Don't set membership_number or qr_code - they will be null by default
      console.log("Creating regular client (non-member) with data:", clientData)

      const { data: newClient, error: clientCreateError } = await supabase
        .from("client_profiles")
        .insert([clientData])
        .select("id")
        .single()

      if (clientCreateError) {
        console.error("Error creating client:", clientCreateError)
        throw new Error(`Error creating client: ${clientCreateError.message}`)
      }

      clientId = newClient.id
      console.log("✅ Created new regular client:", clientId)
    }

    // Calculate total amount (simplified for testing)
    const totalAmount = appointmentData.treatments.length * 120 // Base price for testing

    // Combine appointment notes with client notes if provided
    let appointmentNotes = appointmentData.notes || ""
    if (appointmentData.client_info.notes) {
      appointmentNotes = appointmentData.client_info.notes + (appointmentNotes ? ` | ${appointmentNotes}` : "")
    }

    // Create the appointment
    const appointmentInsertData = {
      client_id: clientId,
      location_id: appointmentData.location_id,
      appointment_date: appointmentData.appointment_date,
      appointment_time: appointmentData.appointment_time,
      total_amount: totalAmount,
      payment_method: appointmentData.payment_method,
      payment_status: "pending" as const,
      status: "scheduled" as const,
      notes: appointmentNotes || null,
    }

    console.log("Creating appointment with data:", appointmentInsertData)

    const { data: newAppointment, error: appointmentError } = await supabase
      .from("appointments")
      .insert([appointmentInsertData])
      .select()
      .single()

    if (appointmentError) {
      console.error("Error creating appointment:", appointmentError)
      throw new Error(`Error creating appointment: ${appointmentError.message}`)
    }

    console.log("✅ Appointment created:", newAppointment.id)

    // For now, we'll skip the complex treatment/addon associations
    // and just store the appointment with basic info

    console.log("✅ Appointment created successfully")
    return newAppointment as Appointment
  } catch (error) {
    console.error("❌ Error in createAppointment:", error)
    throw error
  }
}

// Convert a regular client to a member (when they purchase a package or sign contract)
export async function convertClientToMember(clientId: string): Promise<{
  membership_number: string
  qr_code: string
}> {
  try {
    console.log("🔄 Converting client to member:", clientId)

    // Check if client is already a member
    const { data: existingClient, error: checkError } = await supabase
      .from("client_profiles")
      .select("membership_number, qr_code")
      .eq("id", clientId)
      .single()

    if (checkError) {
      throw new Error(`Error checking client: ${checkError.message}`)
    }

    // If already has membership number, return existing
    if (existingClient.membership_number) {
      console.log("✅ Client is already a member")
      return {
        membership_number: existingClient.membership_number,
        qr_code: existingClient.qr_code,
      }
    }

    // Generate membership credentials
    const membershipNumber = generateMembershipNumber()
    const qrCode = generateQRCode()

    // Update client to member status
    const { error: updateError } = await supabase
      .from("client_profiles")
      .update({
        membership_number: membershipNumber,
        qr_code: qrCode,
      })
      .eq("id", clientId)

    if (updateError) {
      throw new Error(`Error updating client to member: ${updateError.message}`)
    }

    console.log("✅ Client converted to member:", membershipNumber)

    return {
      membership_number: membershipNumber,
      qr_code: qrCode,
    }
  } catch (error) {
    console.error("❌ Error in convertClientToMember:", error)
    throw error
  }
}

// Get appointments with simplified query
export async function getAppointments(
  filters: {
    location_id?: string
    client_id?: string
    status?: string
    date_from?: string
    date_to?: string
  } = {},
): Promise<Appointment[]> {
  try {
    console.log("🔄 Fetching appointments with filters:", filters)

    // Start with basic appointment query
    let query = supabase
      .from("appointments")
      .select(`
        *,
        client_profiles!inner(
          id,
          full_name,
          first_name,
          last_name,
          email,
          phone,
          membership_number,
          qr_code
        ),
        locations!inner(
          id,
          name,
          address,
          city,
          state
        )
      `)
      .order("appointment_date", { ascending: false })
      .order("appointment_time", { ascending: false })

    // Apply filters
    if (filters.location_id) {
      query = query.eq("location_id", filters.location_id)
    }
    if (filters.client_id) {
      query = query.eq("client_id", filters.client_id)
    }
    if (filters.status) {
      query = query.eq("status", filters.status)
    }
    if (filters.date_from) {
      query = query.gte("appointment_date", filters.date_from)
    }
    if (filters.date_to) {
      query = query.lte("appointment_date", filters.date_to)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching appointments:", error)
      throw new Error(`Database error: ${error.message}`)
    }

    console.log("✅ Fetched appointments:", data?.length || 0)

    // Transform the data to match our interface
    const appointments = (data || []).map((appointment: any) => ({
      ...appointment,
      client: {
        ...appointment.client_profiles,
        is_member: !!appointment.client_profiles.membership_number, // Check if they have a membership number
      },
      location: appointment.locations,
      treatments: [], // Will be populated later when we have the tables
      addons: [],
      packages: [],
    }))

    return appointments
  } catch (error) {
    console.error("Error in getAppointments:", error)
    throw error
  }
}

// Update appointment status
export async function updateAppointmentStatus(appointmentId: string, status: Appointment["status"]): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("appointments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", appointmentId)

    if (error) {
      console.error("Error updating appointment status:", error)
      throw new Error(error.message)
    }

    return true
  } catch (error) {
    console.error("Error in updateAppointmentStatus:", error)
    throw error
  }
}

// Cancel appointment
export async function cancelAppointment(appointmentId: string, reason?: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("appointments")
      .update({
        status: "cancelled",
        notes: reason ? `Cancelled: ${reason}` : "Cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", appointmentId)

    if (error) {
      console.error("Error cancelling appointment:", error)
      throw new Error(error.message)
    }

    return true
  } catch (error) {
    console.error("Error in cancelAppointment:", error)
    throw error
  }
}

// Get appointment by ID
export async function getAppointmentById(appointmentId: string): Promise<Appointment | null> {
  try {
    const { data, error } = await supabase
      .from("appointments")
      .select(`
        *,
        client_profiles!inner(
          id,
          full_name,
          first_name,
          last_name,
          email,
          phone,
          membership_number,
          qr_code
        ),
        locations!inner(
          id,
          name,
          address,
          city,
          state
        )
      `)
      .eq("id", appointmentId)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching appointment:", error)
      throw new Error(error.message)
    }

    // Transform the data
    const appointment = {
      ...data,
      client: {
        ...data.client_profiles,
        is_member: !!data.client_profiles.membership_number,
      },
      location: data.locations,
      treatments: [],
      addons: [],
      packages: [],
    }

    return appointment as Appointment
  } catch (error) {
    console.error("Error in getAppointmentById:", error)
    throw error
  }
}
