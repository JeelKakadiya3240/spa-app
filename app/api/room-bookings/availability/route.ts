import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const room_id = searchParams.get("room_id")
    const date = searchParams.get("date")
    const duration = Number.parseInt(searchParams.get("duration") || "60")

    if (!room_id || !date) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required parameters: room_id and date",
        },
        { status: 400 },
      )
    }

    // Get existing bookings for the room on the specified date
    const { data: existingBookings, error: bookingsError } = await supabase
      .from("room_bookings")
      .select("start_time, end_time, status")
      .eq("room_id", room_id)
      .gte("start_time", `${date} 00:00:00`)
      .lte("start_time", `${date} 23:59:59`)
      .in("status", ["confirmed", "pending"])

    if (bookingsError) {
      console.error("Error fetching existing bookings:", bookingsError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch existing bookings",
        },
        { status: 500 },
      )
    }

    // Generate time slots for the day (9 AM to 6 PM, 30-minute intervals)
    const timeSlots = []
    const startHour = 9
    const endHour = 18
    const slotInterval = 30 // minutes

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += slotInterval) {
        const slotTime = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
        const slotStart = new Date(`${date} ${slotTime}:00`)
        const slotEnd = new Date(slotStart.getTime() + duration * 60000)

        // Check if this slot conflicts with any existing booking
        const hasConflict = existingBookings?.some((booking) => {
          const bookingStart = new Date(booking.start_time)
          const bookingEnd = new Date(booking.end_time)

          return (
            (slotStart >= bookingStart && slotStart < bookingEnd) ||
            (slotEnd > bookingStart && slotEnd <= bookingEnd) ||
            (slotStart <= bookingStart && slotEnd >= bookingEnd)
          )
        })

        // Don't add slots that would extend beyond business hours
        if (slotEnd.getHours() <= endHour) {
          timeSlots.push({
            time: slotTime,
            available: !hasConflict,
            start_time: slotStart.toISOString(),
            end_time: slotEnd.toISOString(),
          })
        }
      }
    }

    // Filter to only available slots
    const availableSlots = timeSlots.filter((slot) => slot.available).map((slot) => slot.time)

    return NextResponse.json({
      success: true,
      room_id,
      date,
      duration,
      available_slots: availableSlots,
      all_slots: timeSlots,
      existing_bookings: existingBookings || [],
    })
  } catch (error) {
    console.error("Room availability check error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { room_id, date, start_time, duration = 60 } = body

    if (!room_id || !date || !start_time) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: room_id, date, start_time",
        },
        { status: 400 },
      )
    }

    const startDateTime = new Date(`${date} ${start_time}:00`)
    const endDateTime = new Date(startDateTime.getTime() + duration * 60000)

    // Check if the slot is available
    const { data: conflictingBookings, error: conflictError } = await supabase
      .from("room_bookings")
      .select("id, start_time, end_time")
      .eq("room_id", room_id)
      .in("status", ["confirmed", "pending"])
      .gte("start_time", `${date} 00:00:00`)
      .lte("start_time", `${date} 23:59:59`)

    if (conflictError) {
      console.error("Error checking conflicts:", conflictError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to check availability",
        },
        { status: 500 },
      )
    }

    const hasConflict = conflictingBookings?.some((booking) => {
      const bookingStart = new Date(booking.start_time)
      const bookingEnd = new Date(booking.end_time)

      return (
        (startDateTime >= bookingStart && startDateTime < bookingEnd) ||
        (endDateTime > bookingStart && endDateTime <= bookingEnd) ||
        (startDateTime <= bookingStart && endDateTime >= bookingEnd)
      )
    })

    if (hasConflict) {
      return NextResponse.json(
        {
          success: false,
          error: "Time slot is not available",
          available: false,
        },
        { status: 409 },
      )
    }

    return NextResponse.json({
      success: true,
      available: true,
      slot: {
        room_id,
        date,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        duration,
      },
    })
  } catch (error) {
    console.error("Availability check error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
