import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { parse, addMinutes } from "date-fns"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")
    const treatmentId = searchParams.get("treatmentId")
    const date = searchParams.get("date")

    if (!locationId || !treatmentId || !date) {
      return NextResponse.json({ error: "Location ID, treatment ID, and date are required" }, { status: 400 })
    }

    // Get treatment details
    const { data: treatment, error: treatmentError } = await supabase
      .from("treatments")
      .select("duration_minutes")
      .eq("id", treatmentId)
      .single()

    if (treatmentError || !treatment) {
      return NextResponse.json({ error: "Treatment not found" }, { status: 404 })
    }

    // Get compatible rooms for this treatment at this location
    const { data: compatibleRooms, error: roomsError } = await supabase
      .from("rooms")
      .select(`
        id,
        name,
        capacity,
        room_types (
          id,
          name,
          color,
          icon
        )
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .in(
        "room_type_id",
        supabase.from("treatment_room_requirements").select("room_type_id").eq("treatment_id", treatmentId),
      )

    if (roomsError) {
      console.error("Error fetching compatible rooms:", roomsError)
      return NextResponse.json({ error: "Failed to fetch compatible rooms" }, { status: 500 })
    }

    if (!compatibleRooms || compatibleRooms.length === 0) {
      return NextResponse.json({
        success: true,
        timeSlots: [],
      })
    }

    // Get existing bookings for this date
    const { data: existingBookings, error: bookingsError } = await supabase
      .from("room_bookings")
      .select("room_id, start_time, end_time")
      .eq("status", "confirmed")
      .gte("start_time", `${date}T00:00:00`)
      .lt("start_time", `${date}T23:59:59`)
      .in(
        "room_id",
        compatibleRooms.map((r) => r.id),
      )

    if (bookingsError) {
      console.error("Error fetching existing bookings:", bookingsError)
      return NextResponse.json({ error: "Failed to fetch existing bookings" }, { status: 500 })
    }

    // Generate time slots (9 AM to 6 PM, every 30 minutes)
    const timeSlots = []
    const startHour = 9
    const endHour = 18
    const slotInterval = 30 // minutes

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += slotInterval) {
        const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
        const startTime = parse(`${date} ${timeString}`, "yyyy-MM-dd HH:mm", new Date())
        const endTime = addMinutes(startTime, treatment.duration_minutes)

        // Check if this time slot conflicts with existing bookings for each room
        for (const room of compatibleRooms) {
          const hasConflict = existingBookings?.some((booking) => {
            if (booking.room_id !== room.id) return false

            const bookingStart = new Date(booking.start_time)
            const bookingEnd = new Date(booking.end_time)

            return (
              (startTime >= bookingStart && startTime < bookingEnd) ||
              (endTime > bookingStart && endTime <= bookingEnd) ||
              (startTime <= bookingStart && endTime >= bookingEnd)
            )
          })

          if (!hasConflict) {
            timeSlots.push({
              time: timeString,
              available: true,
              room: {
                id: room.id,
                name: room.name,
                room_type: room.room_types,
              },
            })
            break // Only need one available room per time slot
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      timeSlots: timeSlots.slice(0, 20), // Limit to first 20 available slots
    })
  } catch (error) {
    console.error("Error in room availability API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
