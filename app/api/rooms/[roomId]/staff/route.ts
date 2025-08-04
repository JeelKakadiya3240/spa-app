import { type NextRequest, NextResponse } from "next/server"
import { getRoomStaffForDateTime } from "@/lib/staff-schedules"

export async function GET(request: NextRequest, { params }: { params: { roomId: string } }) {
  try {
    const { searchParams } = new URL(request.url)
    const dateTimeParam = searchParams.get("datetime")

    if (!dateTimeParam) {
      return NextResponse.json({ error: "datetime parameter is required" }, { status: 400 })
    }

    const dateTime = new Date(dateTimeParam)
    if (isNaN(dateTime.getTime())) {
      return NextResponse.json({ error: "Invalid datetime format" }, { status: 400 })
    }

    const staffId = await getRoomStaffForDateTime(params.roomId, dateTime)

    if (!staffId) {
      return NextResponse.json({ staff_id: null, message: "No staff assigned for this time slot" })
    }

    return NextResponse.json({ staff_id: staffId })
  } catch (error) {
    console.error("Error getting room staff:", error)
    return NextResponse.json({ error: "Failed to get room staff assignment" }, { status: 500 })
  }
}
