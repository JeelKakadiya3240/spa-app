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
    const date = searchParams.get("date")
    const roomId = searchParams.get("room_id")
    const locationId = searchParams.get("location_id")

    console.log("🔍 Availability check request:", { date, roomId, locationId })

    // Validate date parameter
    if (!date) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required parameter",
          message: "Please provide a date in YYYY-MM-DD format",
        },
        { status: 400 },
      )
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(date)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid date format",
          message: "Please provide a date in YYYY-MM-DD format",
        },
        { status: 400 },
      )
    }

    // First, get all rooms
    let roomsQuery = supabaseAdmin
      .from("rooms")
      .select(`
        id,
        name,
        capacity,
        room_type_id,
        location_id,
        is_active,
        room_types(id, name, color),
        locations(id, name, city, state)
      `)
      .eq("is_active", true)

    if (locationId) {
      roomsQuery = roomsQuery.eq("location_id", locationId)
    }

    if (roomId) {
      roomsQuery = roomsQuery.eq("id", roomId)
    }

    const { data: rooms, error: roomsError } = await roomsQuery

    if (roomsError) {
      console.error("❌ Error fetching rooms:", roomsError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch rooms",
          message: roomsError.message,
          details: roomsError,
        },
        { status: 500 },
      )
    }

    console.log("✅ Found rooms:", rooms?.length || 0)

    // Get existing bookings for the date using the correct column name
    const { data: bookings, error: bookingsError } = await supabaseAdmin
      .from("room_bookings")
      .select("room_id, start_time, end_time, status, booking_date")
      .eq("booking_date", date)
      .neq("status", "cancelled")

    if (bookingsError) {
      console.error("❌ Error fetching bookings:", bookingsError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch bookings",
          message: bookingsError.message,
          details: bookingsError,
        },
        { status: 500 },
      )
    }

    console.log("✅ Found bookings:", bookings?.length || 0)

    // Calculate availability for each room
    const availability =
      rooms?.map((room) => {
        const roomBookings = bookings?.filter((booking) => booking.room_id === room.id) || []

        // Generate time slots (9 AM to 6 PM, 30-minute intervals)
        const timeSlots = []
        for (let hour = 9; hour < 18; hour++) {
          for (let minute = 0; minute < 60; minute += 30) {
            const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
            const isBooked = roomBookings.some((booking) => {
              const startTime = booking.start_time
              const endTime = booking.end_time
              return timeString >= startTime && timeString < endTime
            })

            timeSlots.push({
              time: timeString,
              available: !isBooked,
            })
          }
        }

        return {
          room,
          date,
          timeSlots,
          totalSlots: timeSlots.length,
          availableSlots: timeSlots.filter((slot) => slot.available).length,
          bookings: roomBookings,
        }
      }) || []

    console.log("✅ Calculated availability for", availability.length, "rooms")

    return NextResponse.json({
      success: true,
      data: availability,
      message: `Found availability for ${availability.length} rooms on ${date}`,
      summary: {
        date,
        totalRooms: availability.length,
        roomsWithAvailability: availability.filter((room) => room.availableSlots > 0).length,
        totalBookings: bookings?.length || 0,
      },
    })
  } catch (error) {
    console.error("❌ Availability check error:", error)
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
