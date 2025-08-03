import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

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

    // Validate required fields
    if (!client_id || !treatment_id || !location_id || !appointment_date || !appointment_time) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: client_id, treatment_id, location_id, appointment_date, appointment_time",
        },
        { status: 400 },
      )
    }

    // Check if room is available (if room_id provided)
    if (room_id) {
      const { data: existingBookings, error: availabilityError } = await supabaseAdmin
        .from("room_bookings")
        .select("id")
        .eq("room_id", room_id)
        .eq("booking_date", appointment_date)
        .eq("start_time", appointment_time)
        .eq("status", "confirmed")

      if (availabilityError) {
        console.error("Error checking room availability:", availabilityError)
        return NextResponse.json({ success: false, error: "Failed to check room availability" }, { status: 500 })
      }

      if (existingBookings && existingBookings.length > 0) {
        return NextResponse.json(
          { success: false, error: "Room is not available at the requested time" },
          { status: 409 },
        )
      }
    }

    // Create the booking
    const bookingData = {
      client_id,
      treatment_id,
      location_id,
      room_id,
      staff_id,
      appointment_date,
      appointment_time,
      duration: duration || 60, // Default 60 minutes
      notes,
      status,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("appointments")
      .insert([bookingData])
      .select()
      .single()

    if (bookingError) {
      console.error("Error creating booking:", bookingError)
      return NextResponse.json(
        { success: false, error: "Failed to create booking", details: bookingError.message },
        { status: 500 },
      )
    }

    // If room booking is involved, create room booking record
    if (room_id) {
      const roomBookingData = {
        room_id,
        client_id,
        booking_date: appointment_date,
        start_time: appointment_time,
        end_time: calculateEndTime(appointment_time, duration || 60),
        status: "confirmed",
        purpose: "treatment",
        notes: `Treatment booking: ${booking.id}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      const { error: roomBookingError } = await supabaseAdmin.from("room_bookings").insert([roomBookingData])

      if (roomBookingError) {
        console.error("Error creating room booking:", roomBookingError)
        // Don't fail the main booking, but log the error
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: booking,
        message: "Booking created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating booking:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const client_id = searchParams.get("client_id")
    const location_id = searchParams.get("location_id")
    const date = searchParams.get("date")
    const status = searchParams.get("status")

    let query = supabaseAdmin
      .from("appointments")
      .select(`
        *,
        client_profiles(first_name, last_name, email),
        treatments(name, duration, base_price),
        locations(name, city, state),
        user_profiles(first_name, last_name)
      `)
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true })

    if (client_id) {
      query = query.eq("client_id", client_id)
    }

    if (location_id) {
      query = query.eq("location_id", location_id)
    }

    if (date) {
      query = query.eq("appointment_date", date)
    }

    if (status) {
      query = query.eq("status", status)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching bookings:", error)
      return NextResponse.json({ success: false, error: "Failed to fetch bookings" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: bookings || [],
      count: bookings?.length || 0,
    })
  } catch (error) {
    console.error("Unexpected error fetching bookings:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

function calculateEndTime(startTime: string, durationMinutes: number): string {
  const [hours, minutes] = startTime.split(":").map(Number)
  const startDate = new Date()
  startDate.setHours(hours, minutes, 0, 0)

  const endDate = new Date(startDate.getTime() + durationMinutes * 60000)

  return `${endDate.getHours().toString().padStart(2, "0")}:${endDate.getMinutes().toString().padStart(2, "0")}`
}
