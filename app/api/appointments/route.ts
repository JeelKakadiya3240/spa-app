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
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("client_id")
    const locationId = searchParams.get("location_id")
    const date = searchParams.get("date")
    const status = searchParams.get("status")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    console.log("🔍 Fetching appointments with filters:", { clientId, locationId, date, status, limit, offset })

    let query = supabaseAdmin
      .from("appointments")
      .select(`
        *,
        client_profiles!inner(
          id,
          first_name,
          last_name,
          full_name,
          email,
          phone,
          membership_number
        ),
        treatments(
          id,
          name,
          description,
          duration,
          base_price
        ),
        locations(
          id,
          name,
          address,
          city,
          state
        ),
        user_profiles(
          id,
          first_name,
          last_name,
          full_name,
          email
        )
      `)
      .order("appointment_date", { ascending: false })
      .order("appointment_time", { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (clientId) {
      query = query.eq("client_id", clientId)
    }

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (date) {
      query = query.eq("appointment_date", date)
    }

    if (status) {
      query = query.eq("status", status)
    }

    const { data: appointments, error, count } = await query

    if (error) {
      console.error("❌ Error fetching appointments:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch appointments",
          message: error.message,
          details: error,
        },
        { status: 500 },
      )
    }

    console.log("✅ Successfully fetched", appointments?.length || 0, "appointments")

    return NextResponse.json({
      success: true,
      data: appointments || [],
      count: appointments?.length || 0,
      total: count,
      pagination: {
        limit,
        offset,
        hasMore: (appointments?.length || 0) === limit,
      },
    })
  } catch (error) {
    console.error("❌ Unexpected error fetching appointments:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        details: error,
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const {
      client_id,
      treatment_id,
      location_id,
      staff_id,
      appointment_date,
      appointment_time,
      duration = 60,
      notes,
      status = "scheduled",
    } = body

    console.log("🔍 Creating appointment with data:", body)

    // Validate required fields
    if (!client_id || !treatment_id || !location_id || !appointment_date || !appointment_time) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          message: "client_id, treatment_id, location_id, appointment_date, and appointment_time are required",
          received: { client_id, treatment_id, location_id, appointment_date, appointment_time },
        },
        { status: 400 },
      )
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(appointment_date)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid date format",
          message: "appointment_date must be in YYYY-MM-DD format",
        },
        { status: 400 },
      )
    }

    // Validate time format
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
    if (!timeRegex.test(appointment_time)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid time format",
          message: "appointment_time must be in HH:MM format",
        },
        { status: 400 },
      )
    }

    // Verify client exists
    const { data: client, error: clientError } = await supabaseAdmin
      .from("client_profiles")
      .select("id, first_name, last_name, email")
      .eq("id", client_id)
      .single()

    if (clientError || !client) {
      console.error("❌ Client not found:", clientError)
      return NextResponse.json(
        {
          success: false,
          error: "Client not found",
          message: `No client found with ID: ${client_id}`,
        },
        { status: 404 },
      )
    }

    // Get treatment details for pricing
    const { data: treatment, error: treatmentError } = await supabaseAdmin
      .from("treatments")
      .select("id, name, base_price, duration")
      .eq("id", treatment_id)
      .single()

    if (treatmentError || !treatment) {
      console.error("❌ Treatment not found:", treatmentError)
      return NextResponse.json(
        {
          success: false,
          error: "Treatment not found",
          message: `No treatment found with ID: ${treatment_id}`,
        },
        { status: 404 },
      )
    }

    // Create the appointment
    const appointmentData = {
      client_id,
      treatment_id,
      location_id,
      staff_id,
      appointment_date,
      appointment_time,
      duration,
      notes,
      status,
      total_amount: treatment.base_price || 0,
      payment_status: "pending",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log("🔄 Inserting appointment:", appointmentData)

    const { data: appointment, error: appointmentError } = await supabaseAdmin
      .from("appointments")
      .insert([appointmentData])
      .select(`
        *,
        client_profiles!inner(id, first_name, last_name, email, full_name),
        treatments(id, name, duration, base_price),
        locations(id, name, city, state)
      `)
      .single()

    if (appointmentError) {
      console.error("❌ Error creating appointment:", appointmentError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create appointment",
          message: appointmentError.message,
          details: appointmentError,
        },
        { status: 500 },
      )
    }

    console.log("✅ Appointment created successfully:", appointment.id)

    return NextResponse.json(
      {
        success: true,
        data: appointment,
        message: "Appointment created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("❌ Unexpected error creating appointment:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        details: error,
      },
      { status: 500 },
    )
  }
}
