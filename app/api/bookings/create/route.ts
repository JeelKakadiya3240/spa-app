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

    console.log("🔍 Fetching bookings with filters:", { clientId, locationId, date, status, limit, offset })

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
          phone
        ),
        treatments(
          id,
          name,
          duration,
          base_price
        ),
        locations(
          id,
          name,
          city,
          state
        ),
        user_profiles(
          id,
          first_name,
          last_name,
          full_name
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

    const { data: bookings, error, count } = await query

    if (error) {
      console.error("❌ Error fetching bookings:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch bookings",
          message: error.message,
          details: error,
        },
        { status: 500 },
      )
    }

    console.log("✅ Successfully fetched", bookings?.length || 0, "bookings")

    return NextResponse.json({
      success: true,
      data: bookings || [],
      count: bookings?.length || 0,
      total: count,
      pagination: {
        limit,
        offset,
        hasMore: (bookings?.length || 0) === limit,
      },
    })
  } catch (error) {
    console.error("❌ Unexpected error fetching bookings:", error)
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
      room_id,
      staff_id,
      appointment_date,
      appointment_time,
      duration,
      notes,
      status = "scheduled",
    } = body

    console.log("🔍 Creating booking with data:", {
      client_id,
      treatment_id,
      location_id,
      room_id,
      appointment_date,
      appointment_time,
    })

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

    // Check if room is available (if room_id provided)
    if (room_id) {
      const endTime = calculateEndTime(appointment_time, duration || 60)

      const { data: conflictingBookings, error: availabilityError } = await supabaseAdmin
        .from("room_bookings")
        .select("id, start_time, end_time")
        .eq("room_id", room_id)
        .eq("booking_date", appointment_date)
        .neq("status", "cancelled")

      if (availabilityError) {
        console.error("❌ Error checking room availability:", availabilityError)
        return NextResponse.json(
          {
            success: false,
            error: "Failed to check room availability",
            message: availabilityError.message,
          },
          { status: 500 },
        )
      }

      // Check for time conflicts
      const hasConflict = conflictingBookings?.some((booking) => {
        const bookingStart = booking.start_time
        const bookingEnd = booking.end_time
        return (
          (appointment_time >= bookingStart && appointment_time < bookingEnd) ||
          (endTime > bookingStart && endTime <= bookingEnd) ||
          (appointment_time <= bookingStart && endTime >= bookingEnd)
        )
      })

      if (hasConflict) {
        return NextResponse.json(
          {
            success: false,
            error: "Room not available",
            message: "The room is already booked for the specified time slot",
            conflictingBookings,
          },
          { status: 409 },
        )
      }
    }

    // Create the appointment
    const appointmentData = {
      client_id,
      treatment_id,
      location_id,
      staff_id,
      appointment_date,
      appointment_time,
      duration: duration || 60,
      notes,
      status,
      total_amount: 0, // Will be calculated based on treatment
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

    // Create room booking if room_id provided
    if (room_id) {
      const roomBookingData = {
        room_id,
        client_id,
        booking_date: appointment_date,
        start_time: appointment_time,
        end_time: calculateEndTime(appointment_time, duration || 60),
        status: "confirmed",
        title: `Appointment: ${client.first_name} ${client.last_name}`,
        description: `Treatment appointment for ${client.first_name} ${client.last_name}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      const { error: roomBookingError } = await supabaseAdmin.from("room_bookings").insert([roomBookingData])

      if (roomBookingError) {
        console.error("❌ Error creating room booking:", roomBookingError)
        // Don't fail the appointment creation, but log the error
      } else {
        console.log("✅ Room booking created successfully")
      }
    }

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

function calculateEndTime(startTime: string, durationMinutes: number): string {
  const [hours, minutes] = startTime.split(":").map(Number)
  const startDate = new Date()
  startDate.setHours(hours, minutes, 0, 0)

  const endDate = new Date(startDate.getTime() + durationMinutes * 60000)

  return `${endDate.getHours().toString().padStart(2, "0")}:${endDate.getMinutes().toString().padStart(2, "0")}`
}
