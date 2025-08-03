import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { room_id, client_id, start_time, end_time, title, description, booking_type = "appointment" } = body

    // Basic validation
    if (!room_id || !start_time || !end_time || !title) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          message: "room_id, start_time, end_time, and title are required",
        },
        { status: 400 },
      )
    }

    // Validate time range
    if (new Date(start_time) >= new Date(end_time)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid time range",
          message: "Start time must be before end time",
        },
        { status: 400 },
      )
    }

    // Check room availability
    const { data: existingBookings, error: availabilityError } = await supabase
      .from("room_bookings")
      .select("id")
      .eq("room_id", room_id)
      .neq("status", "cancelled")
      .or(
        `and(start_time.lte.${start_time},end_time.gt.${start_time}),and(start_time.lt.${end_time},end_time.gte.${end_time}),and(start_time.gte.${start_time},end_time.lte.${end_time})`,
      )

    if (availabilityError) {
      console.error("Error checking availability:", availabilityError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to check room availability",
          message: availabilityError.message,
        },
        { status: 500 },
      )
    }

    if (existingBookings && existingBookings.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Room not available",
          message: "The room is already booked for the specified time slot",
        },
        { status: 409 },
      )
    }

    // Create the booking
    const { data: booking, error: createError } = await supabase
      .from("room_bookings")
      .insert({
        room_id,
        client_id,
        start_time,
        end_time,
        title,
        description,
        booking_type,
        status: "scheduled",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        *,
        rooms (
          id,
          name,
          room_type_id,
          location_id
        )
      `)
      .single()

    if (createError) {
      console.error("Error creating booking:", createError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create booking",
          message: createError.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      message: "Booking created successfully",
      data: booking,
    })
  } catch (error) {
    console.error("Booking creation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Booking creation endpoint is available",
    methods: ["POST"],
    requiredFields: ["room_id", "start_time", "end_time", "title"],
    optionalFields: ["client_id", "description", "booking_type"],
  })
}
