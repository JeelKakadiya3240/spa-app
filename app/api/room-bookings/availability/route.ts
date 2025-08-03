import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get("date")
    const locationId = searchParams.get("location_id")
    const roomId = searchParams.get("room_id")

    if (!date) {
      return NextResponse.json(
        {
          success: false,
          error: "date parameter is required",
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
          message: "Date must be in YYYY-MM-DD format",
        },
        { status: 400 },
      )
    }

    // Build query
    let query = supabase
      .from("room_bookings")
      .select(`
        id,
        start_time,
        end_time,
        status,
        room_id,
        rooms (
          id,
          name,
          room_type_id,
          location_id
        )
      `)
      .gte("start_time", `${date}T00:00:00`)
      .lt("start_time", `${date}T23:59:59`)
      .neq("status", "cancelled")

    if (locationId) {
      query = query.eq("rooms.location_id", locationId)
    }

    if (roomId) {
      query = query.eq("room_id", roomId)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching room availability:", error)
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          message: "Failed to check room availability",
        },
        { status: 500 },
      )
    }

    // Get all rooms for the location if specified
    let availableRooms = []
    if (locationId) {
      const { data: rooms, error: roomsError } = await supabase
        .from("rooms")
        .select("*")
        .eq("location_id", locationId)
        .eq("is_active", true)

      if (!roomsError && rooms) {
        availableRooms = rooms.filter((room) => !bookings?.some((booking) => booking.room_id === room.id))
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        date,
        bookings: bookings || [],
        availableRooms,
        totalBookings: bookings?.length || 0,
        availableRoomsCount: availableRooms.length,
      },
    })
  } catch (error) {
    console.error("Unexpected error:", error)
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
