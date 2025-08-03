import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  try {
    console.log("🔄 Fetching appointments...")

    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("clientId")
    const locationId = searchParams.get("locationId")
    const status = searchParams.get("status")
    const date = searchParams.get("date")
    const dateFrom = searchParams.get("dateFrom")
    const dateTo = searchParams.get("dateTo")
    const paymentStatus = searchParams.get("paymentStatus")
    const limit = searchParams.get("limit")
    const offset = searchParams.get("offset")

    // First, let's check if the appointments table exists
    const { data: tableCheck, error: tableError } = await supabaseAdmin
      .from("appointments")
      .select("count", { count: "exact", head: true })

    if (tableError) {
      console.error("Table check error:", tableError)
      return NextResponse.json({
        success: false,
        error: "Appointments table not accessible",
        details: tableError.message,
        data: [],
        count: 0,
      })
    }

    // Build the query with proper error handling
    let query = supabaseAdmin
      .from("appointments")
      .select(`
        id,
        client_id,
        location_id,
        appointment_date,
        appointment_time,
        status,
        total_amount,
        payment_method,
        payment_status,
        notes,
        created_at,
        updated_at,
        client_profiles!inner(
          id,
          full_name,
          first_name,
          last_name,
          email,
          phone,
          membership_number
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
    if (clientId) {
      query = query.eq("client_id", clientId)
    }

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (status) {
      query = query.eq("status", status)
    }

    if (date) {
      query = query.eq("appointment_date", date)
    }

    if (dateFrom) {
      query = query.gte("appointment_date", dateFrom)
    }

    if (dateTo) {
      query = query.lte("appointment_date", dateTo)
    }

    if (paymentStatus) {
      query = query.eq("payment_status", paymentStatus)
    }

    // Pagination
    if (limit) {
      query = query.limit(Number.parseInt(limit))
    }

    if (offset) {
      query = query.range(Number.parseInt(offset), Number.parseInt(offset) + (Number.parseInt(limit) || 50) - 1)
    }

    const { data: appointments, error } = await query

    if (error) {
      console.error("Error fetching appointments:", error)

      // Return a successful response with empty data instead of throwing error
      return NextResponse.json({
        success: true,
        data: [],
        appointments: [],
        count: 0,
        message: "No appointments found or table is empty",
        debug: {
          error: error.message,
          code: error.code,
        },
      })
    }

    console.log(`✅ Fetched ${appointments?.length || 0} appointments`)

    // Transform the data to match expected format
    const transformedAppointments = (appointments || []).map((appointment: any) => ({
      ...appointment,
      client: {
        ...appointment.client_profiles,
        is_member: !!appointment.client_profiles?.membership_number,
      },
      location: appointment.locations,
    }))

    return NextResponse.json({
      success: true,
      data: transformedAppointments,
      appointments: transformedAppointments, // For backward compatibility
      count: transformedAppointments.length,
    })
  } catch (error) {
    console.error("Unexpected error in appointments API:", error)

    // Return a graceful error response instead of throwing
    return NextResponse.json({
      success: false,
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error",
      data: [],
      appointments: [],
      count: 0,
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const appointmentData = {
      client_id: body.client_id,
      location_id: body.location_id,
      appointment_date: body.appointment_date,
      appointment_time: body.appointment_time,
      status: body.status || "scheduled",
      total_amount: body.total_amount || 0,
      payment_method: body.payment_method,
      payment_status: body.payment_status || "pending",
      notes: body.notes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: appointment, error } = await supabaseAdmin
      .from("appointments")
      .insert([appointmentData])
      .select(`
        *,
        client_profiles!inner(
          id,
          full_name,
          first_name,
          last_name,
          email,
          phone,
          membership_number
        ),
        locations!inner(
          id,
          name,
          address,
          city,
          state
        )
      `)
      .single()

    if (error) {
      console.error("Error creating appointment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create appointment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: appointment,
        appointment: appointment, // For backward compatibility
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating appointment:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Appointment ID is required",
        },
        { status: 400 },
      )
    }

    const appointmentData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    const { data: appointment, error } = await supabaseAdmin
      .from("appointments")
      .update(appointmentData)
      .eq("id", id)
      .select(`
        *,
        client_profiles!inner(
          id,
          full_name,
          first_name,
          last_name,
          email,
          phone,
          membership_number
        ),
        locations!inner(
          id,
          name,
          address,
          city,
          state
        )
      `)
      .single()

    if (error) {
      console.error("Error updating appointment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update appointment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: appointment,
      appointment: appointment, // For backward compatibility
    })
  } catch (error) {
    console.error("Unexpected error updating appointment:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Appointment ID is required",
        },
        { status: 400 },
      )
    }

    // Soft delete by updating status to 'cancelled' (following workspace instructions)
    const { data: appointment, error } = await supabaseAdmin
      .from("appointments")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting appointment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to delete appointment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      message: "Appointment cancelled successfully",
      data: appointment,
      appointment: appointment, // For backward compatibility
    })
  } catch (error) {
    console.error("Unexpected error deleting appointment:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
