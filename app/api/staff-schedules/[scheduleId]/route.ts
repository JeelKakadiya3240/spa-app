import { type NextRequest, NextResponse } from "next/server"
import { updateStaffSchedule, deleteStaffSchedule } from "@/lib/staff-schedules"

export async function PUT(request: NextRequest, { params }: { params: { scheduleId: string } }) {
  try {
    const body = await request.json()
    const schedule = await updateStaffSchedule(params.scheduleId, body)
    return NextResponse.json(schedule)
  } catch (error) {
    console.error("Error updating staff schedule:", error)
    return NextResponse.json({ error: "Failed to update staff schedule" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { scheduleId: string } }) {
  try {
    await deleteStaffSchedule(params.scheduleId)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting staff schedule:", error)
    return NextResponse.json({ error: "Failed to delete staff schedule" }, { status: 500 })
  }
}
