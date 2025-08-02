import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

// Generate time slots for a day (9 AM to 6 PM in 30-minute intervals)
const generateTimeSlots = () => {
  const slots = []
  for (let hour = 9; hour < 18; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
      slots.push(timeString)
    }
  }
  return slots
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roomId = searchParams.get("room_id")
    const date = searchParams.get("date")

    if (!roomId || !date) {
      return NextResponse.json({ error: "Missing room_id or date parameter" }, { status: 400 })
    }

    // Get existing bookings for the room on the specified date
    const { data: existingBookings, error: bookingsError } = await supabase
      .from("room_bookings")
      .select("start_time, end_time")
      .eq("room_id", roomId)
      .eq("booking_date", date)
      .eq("status", "confirmed")

    if (bookingsError) {
      console.error("Error fetching bookings:", bookingsError)
      return NextResponse.json({ error: "Failed to fetch existing bookings" }, { status: 500 })
    }

    // Generate time slots (9 AM to 6 PM, 30-minute intervals)
    const timeSlots = []
    const startHour = 9
    const endHour = 18
    const intervalMinutes = 30

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += intervalMinutes) {
        const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`

        // Check if this time slot conflicts with existing bookings
        const isAvailable = !existingBookings?.some((booking) => {
          const bookingStart = booking.start_time
          const bookingEnd = booking.end_time || booking.start_time
          return timeString >= bookingStart && timeString < bookingEnd
        })

        timeSlots.push({
          time: timeString,
          available: isAvailable,
          room_id: roomId,
        })
      }
    }

    return NextResponse.json({
      success: true,
      timeSlots,
      date,
      room_id: roomId,
    })
  } catch (error) {
    console.error("Availability API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { room_ids, date_range, treatment_id } = body

    if (!room_ids || !Array.isArray(room_ids) || room_ids.length === 0) {
      return NextResponse.json({ error: "room_ids array is required" }, { status: 400 })
    }

    if (!date_range || !date_range.start || !date_range.end) {
      return NextResponse.json({ error: "date_range with start and end dates is required" }, { status: 400 })
    }

    // Generate date range
    const startDate = new Date(date_range.start)
    const endDate = new Date(date_range.end)
    const dates = []

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      dates.push(d.toISOString().split("T")[0])
    }

    // Get availability for each date
    const availabilityResults = []

    for (const date of dates) {
      const { data: bookings, error: bookingsError } = await supabase
        .from("room_bookings")
        .select("room_id, start_time, end_time, status")
        .in("room_id", room_ids)
        .eq("booking_date", date)
        .in("status", ["confirmed", "pending"])

      if (bookingsError) {
        console.error(`Error fetching bookings for ${date}:`, bookingsError)
        continue
      }

      const allTimeSlots = generateTimeSlots()
      const dayAvailability = {
        date,
        rooms: room_ids.map((roomId) => {
          const roomBookings = bookings?.filter((b) => b.room_id === roomId) || []
          const availableSlots = allTimeSlots.filter((timeSlot) => {
            return !roomBookings.some((booking) => timeSlot >= booking.start_time && timeSlot < booking.end_time)
          })

          return {
            room_id: roomId,
            total_slots: allTimeSlots.length,
            available_slots: availableSlots.length,
            availability_percentage: Math.round((availableSlots.length / allTimeSlots.length) * 100),
            available_times: availableSlots,
          }
        }),
      }

      availabilityResults.push(dayAvailability)
    }

    return NextResponse.json({
      success: true,
      availability: availabilityResults,
      date_range,
      room_count: room_ids.length,
      date_count: dates.length,
    })
  } catch (error) {
    console.error("Bulk availability check error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
