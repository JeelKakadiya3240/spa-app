import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roomId = searchParams.get("room_id")
    const startTime = searchParams.get("start_time")
    const endTime = searchParams.get("end_time")
    const excludeBookingId = searchParams.get("exclude_booking_id")

    if (!roomId || !startTime || !endTime) {
      return NextResponse.json(
        {
          error: "Room ID, start time, and end time are required",
        },
        { status: 400 },
      )
    }

    // Check room availability using the database function
    const { data: isAvailable, error } = await supabase.rpc("check_room_availability", {
      p_room_id: roomId,
      p_start_time: startTime,
      p_end_time: endTime,
      p_exclude_booking_id: excludeBookingId || null,
    })

    if (error) {
      console.error("Error checking room availability:", error)
      return NextResponse.json({ error: "Failed to check availability" }, { status: 500 })
    }

    // Get conflicting bookings for more details
    const { data: conflicts } = await supabase
      .from("room_bookings")
      .select(`
        id,
        title,
        start_time,
        end_time,
        status,
        client_profiles:client_id (
          first_name,
          last_name
        )
      `)
      .eq("room_id", roomId)
      .neq("status", "cancelled")
      .or(
        `and(start_time.lte.${startTime},end_time.gt.${startTime}),and(start_time.lt.${endTime},end_time.gte.${endTime}),and(start_time.gte.${startTime},end_time.lte.${endTime})`,
      )

    return NextResponse.json({
      available: isAvailable,
      conflicts: conflicts || [],
    })
  } catch (error) {
    console.error("Availability check error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
