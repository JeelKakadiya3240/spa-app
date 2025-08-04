import { type NextRequest, NextResponse } from "next/server"
import { updateStaffSchedule, deleteStaffSchedule } from "@/lib/staff-schedules"

export async function PUT(request: NextRequest, { params }: { params: { scheduleId: string } }) {
  try {
    const { scheduleId } = params
    const body = await request.json()

    // Validate time range if both times are provided
    if (body.start_time && body.end_time) {
      const startTime = new Date(`1970-01-01T${body.start_time}`)
      const endTime = new Date(`1970-01-01T${body.end_time}`)

      if (startTime >= endTime) {
        return NextResponse.json({ error: "start_time must be before end_time" }, { status: 400 })
      }
    }

    // Validate day_of_week if provided
    if (body.day_of_week !== undefined && (body.day_of_week < 0 || body.day_of_week > 6)) {
      return NextResponse.json({ error: "day_of_week must be between 0 (Sunday) and 6 (Saturday)" }, { status: 400 })
    }

    const schedule = await updateStaffSchedule(scheduleId, body)

    return NextResponse.json({ schedule })
  } catch (error) {
    console.error("Error updating staff schedule:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { scheduleId: string } }) {
  try {
    const { scheduleId } = params

    await deleteStaffSchedule(scheduleId)

    return NextResponse.json({ message: "Staff schedule deleted successfully" })
  } catch (error) {
    console.error("Error deleting staff schedule:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
