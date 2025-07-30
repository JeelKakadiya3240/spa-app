import { createClient } from "@/lib/supabase"

const supabase = createClient()

export interface SimpleAppointment {
  id: string
  client_name: string
  client_email: string
  client_phone?: string
  location_id: string
  appointment_date: string
  appointment_time: string
  treatment_names: string
  total_amount: number
  status: "scheduled" | "confirmed" | "completed" | "cancelled" | "no_show"
  payment_status: "pending" | "paid" | "refunded"
  notes?: string
  created_at: string
  updated_at: string
  // Joined data
  location?: {
    id: string
    name: string
    address: string
    city: string
    state: string
  }
}

export interface CreateSimpleAppointmentData {
  client_name: string
  client_email: string
  client_phone?: string
  location_id: string
  appointment_date: string
  appointment_time: string
  treatment_names: string // e.g., "Deep Tissue Massage, Facial Treatment"
  total_amount: number
  notes?: string
}

// Create a new appointment
export async function createSimpleAppointment(
  appointmentData: CreateSimpleAppointmentData,
): Promise<SimpleAppointment> {
  try {
    console.log("🔄 Creating simple appointment:", appointmentData)

    const { data: newAppointment, error } = await supabase
      .from("appointments")
      .insert([
        {
          client_name: appointmentData.client_name,
          client_email: appointmentData.client_email,
          client_phone: appointmentData.client_phone,
          location_id: appointmentData.location_id,
          appointment_date: appointmentData.appointment_date,
          appointment_time: appointmentData.appointment_time,
          treatment_names: appointmentData.treatment_names,
          total_amount: appointmentData.total_amount,
          notes: appointmentData.notes,
          status: "scheduled",
          payment_status: "pending",
        },
      ])
      .select()
      .single()

    if (error) {
      throw new Error(`Error creating appointment: ${error.message}`)
    }

    console.log("✅ Simple appointment created:", newAppointment.id)
    return newAppointment as SimpleAppointment
  } catch (error) {
    console.error("❌ Error in createSimpleAppointment:", error)
    throw error
  }
}

// Get appointments with basic filters
export async function getSimpleAppointments(
  filters: {
    location_id?: string
    status?: string
    date_from?: string
    date_to?: string
  } = {},
): Promise<SimpleAppointment[]> {
  try {
    let query = supabase
      .from("appointments")
      .select(`
        *,
        location:locations(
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
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getSimpleAppointments:", error)
    throw error
  }
}

// Update appointment status
export async function updateAppointmentStatus(
  appointmentId: string,
  status: SimpleAppointment["status"],
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("appointments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", appointmentId)

    if (error) {
      throw new Error(error.message)
    }

    return true
  } catch (error) {
    console.error("Error in updateAppointmentStatus:", error)
    throw error
  }
}

// Update payment status
export async function updatePaymentStatus(
  appointmentId: string,
  paymentStatus: SimpleAppointment["payment_status"],
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("appointments")
      .update({ payment_status: paymentStatus, updated_at: new Date().toISOString() })
      .eq("id", appointmentId)

    if (error) {
      throw new Error(error.message)
    }

    return true
  } catch (error) {
    console.error("Error in updatePaymentStatus:", error)
    throw error
  }
}

// Get appointment by ID
export async function getSimpleAppointmentById(appointmentId: string): Promise<SimpleAppointment | null> {
  try {
    const { data, error } = await supabase
      .from("appointments")
      .select(`
        *,
        location:locations(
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
      throw new Error(error.message)
    }

    return data as SimpleAppointment
  } catch (error) {
    console.error("Error in getSimpleAppointmentById:", error)
    throw error
  }
}

// Cancel appointment
export async function cancelAppointment(appointmentId: string, reason?: string): Promise<boolean> {
  try {
    const updateData: any = {
      status: "cancelled",
      updated_at: new Date().toISOString(),
    }

    if (reason) {
      updateData.notes = reason
    }

    const { error } = await supabase.from("appointments").update(updateData).eq("id", appointmentId)

    if (error) {
      throw new Error(error.message)
    }

    return true
  } catch (error) {
    console.error("Error in cancelAppointment:", error)
    throw error
  }
}
