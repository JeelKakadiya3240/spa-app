import { type NextRequest, NextResponse } from "next/server"
import { getRoomStaffForDateTime } from "@/lib/staff-schedules"

export async function GET(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { roomId } = params
    const { searchParams } = new URL(request.url)
    const appointmentDateTime = searchParams.get("appointment_datetime")

    if (!appointmentDateTime) {
      return NextResponse.json({ error: "appointment_datetime parameter is required" }, { status: 400 })
    }

    // Validate datetime format
    const dateTime = new Date(appointmentDateTime)
    if (isNaN(dateTime.getTime())) {
      return NextResponse.json({ error: "Invalid appointment_datetime format. Use ISO 8601 format." }, { status: 400 })
    }

    const staffAssignment = await getRoomStaffForDateTime(roomId, appointmentDateTime)

    if (!staffAssignment) {
      return NextResponse.json(
        {
          message: "No staff assigned to this room at the specified time",
          staff_assignment: null,
        },
        { status: 200 },
      )
    }

    return NextResponse.json({
      staff_assignment: staffAssignment,
      room_id: roomId,
      appointment_datetime: appointmentDateTime,
    })
  } catch (error) {
    console.error("Error getting room staff assignment:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
