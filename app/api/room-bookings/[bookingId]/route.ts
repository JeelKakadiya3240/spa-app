import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest, { params }: { params: { bookingId: string } }) {
  try {
    const { bookingId } = params

    const { data: booking, error } = await supabase
      .from("room_bookings")
      .select(`
        *,
        rooms (
          id,
          name,
          capacity,
          room_types (
            id,
            name,
            color,
            icon
          ),
          locations (
            id,
            name,
            address
          )
        ),
        client_profiles (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        user_profiles (
          id,
          first_name,
          last_name,
          email
        ),
        equipment_bookings (
          id,
          quantity_reserved,
          status,
          equipment (
            id,
            name,
            description
          )
        )
      `)
      .eq("id", bookingId)
      .single()

    if (error) {
      console.error("Error fetching room booking:", error)
      return NextResponse.json({ error: "Room booking not found" }, { status: 404 })
    }

    return NextResponse.json(booking)
  } catch (error) {
    console.error("Room booking fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { bookingId: string } }) {
  try {
    const { bookingId } = params
    const body = await request.json()
    const { status, title, description, start_time, end_time } = body

    const updates: any = {
      updated_at: new Date().toISOString(),
    }

    if (status) updates.status = status
    if (title) updates.title = title
    if (description !== undefined) updates.description = description
    if (start_time) updates.start_time = start_time
    if (end_time) updates.end_time = end_time

    const { data: booking, error } = await supabase
      .from("room_bookings")
      .update(updates)
      .eq("id", bookingId)
      .select()
      .single()

    if (error) {
      console.error("Error updating room booking:", error)
      return NextResponse.json({ error: "Failed to update room booking" }, { status: 500 })
    }

    // Update related equipment bookings if status changed to cancelled
    if (status === "cancelled") {
      await supabase.from("equipment_bookings").update({ status: "cancelled" }).eq("room_booking_id", bookingId)
    }

    return NextResponse.json(booking)
  } catch (error) {
    console.error("Room booking update error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { bookingId: string } }) {
  try {
    const { bookingId } = params

    // First delete related equipment bookings
    await supabase.from("equipment_bookings").delete().eq("room_booking_id", bookingId)

    // Then delete the room booking
    const { error } = await supabase.from("room_bookings").delete().eq("id", bookingId)

    if (error) {
      console.error("Error deleting room booking:", error)
      return NextResponse.json({ error: "Failed to delete room booking" }, { status: 500 })
    }

    return NextResponse.json({ message: "Room booking deleted successfully" })
  } catch (error) {
    console.error("Room booking deletion error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
