import { type NextRequest, NextResponse } from "next/server"
import {
  getStaffSchedules,
  getStaffScheduleOverview,
  createStaffSchedule,
  getStaffWorkloadSummary,
} from "@/lib/staff-schedules"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const view = searchParams.get("view") || "schedules"
    const staffId = searchParams.get("staff_id")
    const roomId = searchParams.get("room_id")
    const locationId = searchParams.get("location_id")
    const dayOfWeek = searchParams.get("day_of_week")
    const isActive = searchParams.get("is_active")

    const filters = {
      staff_id: staffId || undefined,
      room_id: roomId || undefined,
      location_id: locationId || undefined,
      day_of_week: dayOfWeek ? Number.parseInt(dayOfWeek) : undefined,
      is_active: isActive ? isActive === "true" : undefined,
    }

    let data

    switch (view) {
      case "overview":
        data = await getStaffScheduleOverview(filters)
        break
      case "workload":
        data = await getStaffWorkloadSummary(filters)
        break
      default:
        data = await getStaffSchedules(filters)
        break
    }

    return NextResponse.json({
      [view]: data,
      count: data.length,
      filters,
    })
  } catch (error) {
    console.error("Error in staff schedules API:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { staff_id, room_id, location_id, day_of_week, start_time, end_time, week_start_date, week_end_date } = body

    // Validate required fields
    if (!staff_id || !room_id || !location_id || day_of_week === undefined || !start_time || !end_time) {
      return NextResponse.json(
        { error: "Missing required fields: staff_id, room_id, location_id, day_of_week, start_time, end_time" },
        { status: 400 },
      )
    }

    // Validate day_of_week
    if (day_of_week < 0 || day_of_week > 6) {
      return NextResponse.json({ error: "day_of_week must be between 0 (Sunday) and 6 (Saturday)" }, { status: 400 })
    }

    // Validate time format and range
    const startTime = new Date(`1970-01-01T${start_time}`)
    const endTime = new Date(`1970-01-01T${end_time}`)

    if (startTime >= endTime) {
      return NextResponse.json({ error: "start_time must be before end_time" }, { status: 400 })
    }

    const scheduleData = {
      staff_id,
      room_id,
      location_id,
      day_of_week,
      start_time,
      end_time,
      week_start_date: week_start_date || undefined,
      week_end_date: week_end_date || undefined,
    }

    const schedule = await createStaffSchedule(scheduleData)

    return NextResponse.json({ schedule }, { status: 201 })
  } catch (error) {
    console.error("Error creating staff schedule:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
