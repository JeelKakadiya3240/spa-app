import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const room_id = searchParams.get("room_id")
    const date = searchParams.get("date")
    const start_time = searchParams.get("start_time")
    const end_time = searchParams.get("end_time")

    if (!room_id || !date) {
      return NextResponse.json(
        {
          success: false,
          error: "room_id and date are required parameters",
        },
        { status: 400 },
      )
    }

    // Get all bookings for the specified room and date
    const { data: bookings, error } = await supabase
      .from("room_bookings")
      .select(`
        id,
        start_time,
        end_time,
        status,
        title,
        booking_type
      `)
      .eq("room_id", room_id)
      .gte("start_time", `${date} 00:00:00`)
      .lte("start_time", `${date} 23:59:59`)
      .eq("status", "confirmed")
      .order("start_time")

    if (error) {
      console.error("Error fetching room bookings:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch room availability",
        },
        { status: 500 },
      )
    }

    // Check if a specific time slot is available
    let isAvailable = true
    let conflictingBooking = null

    if (start_time && end_time) {
      const requestStart = new Date(`${date} ${start_time}`).getTime()
      const requestEnd = new Date(`${date} ${end_time}`).getTime()

      for (const booking of bookings || []) {
        const bookingStart = new Date(booking.start_time).getTime()
        const bookingEnd = new Date(booking.end_time).getTime()

        // Check for time overlap
        if (
          (requestStart >= bookingStart && requestStart < bookingEnd) ||
          (requestEnd > bookingStart && requestEnd <= bookingEnd) ||
          (requestStart <= bookingStart && requestEnd >= bookingEnd)
        ) {
          isAvailable = false
          conflictingBooking = booking
          break
        }
      }
    }

    // Generate available time slots for the day (9 AM to 8 PM, 1-hour slots)
    const availableSlots = []
    const startHour = 9
    const endHour = 20

    for (let hour = startHour; hour < endHour; hour++) {
      const slotStart = `${hour.toString().padStart(2, "0")}:00`
      const slotEnd = `${(hour + 1).toString().padStart(2, "0")}:00`
      const slotStartTime = new Date(`${date} ${slotStart}`).getTime()
      const slotEndTime = new Date(`${date} ${slotEnd}`).getTime()

      let slotAvailable = true
      for (const booking of bookings || []) {
        const bookingStart = new Date(booking.start_time).getTime()
        const bookingEnd = new Date(booking.end_time).getTime()

        if (
          (slotStartTime >= bookingStart && slotStartTime < bookingEnd) ||
          (slotEndTime > bookingStart && slotEndTime <= bookingEnd) ||
          (slotStartTime <= bookingStart && slotEndTime >= bookingEnd)
        ) {
          slotAvailable = false
          break
        }
      }

      if (slotAvailable) {
        availableSlots.push({
          start_time: slotStart,
          end_time: slotEnd,
          available: true,
        })
      }
    }

    return NextResponse.json({
      success: true,
      room_id: Number.parseInt(room_id),
      date,
      is_available: isAvailable,
      conflicting_booking: conflictingBooking,
      existing_bookings: bookings || [],
      available_slots: availableSlots,
      total_available_slots: availableSlots.length,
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
    const { room_id, date, time_slots } = body

    if (!room_id || !date || !time_slots || !Array.isArray(time_slots)) {
      return NextResponse.json(
        {
          success: false,
          error: "room_id, date, and time_slots array are required",
        },
        { status: 400 },
      )
    }

    const availability = []

    for (const slot of time_slots) {
      const { start_time, end_time } = slot

      if (!start_time || !end_time) {
        availability.push({
          start_time,
          end_time,
          available: false,
          error: "Invalid time slot",
        })
        continue
      }

      // Check availability for this specific slot
      const response = await fetch(
        `${request.nextUrl.origin}/api/room-bookings/availability?room_id=${room_id}&date=${date}&start_time=${start_time}&end_time=${end_time}`,
      )

      if (response.ok) {
        const data = await response.json()
        availability.push({
          start_time,
          end_time,
          available: data.is_available,
          conflicting_booking: data.conflicting_booking,
        })
      } else {
        availability.push({
          start_time,
          end_time,
          available: false,
          error: "Failed to check availability",
        })
      }
    }

    return NextResponse.json({
      success: true,
      room_id: Number.parseInt(room_id),
      date,
      availability,
    })
  } catch (error) {
    console.error("Bulk availability check error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
