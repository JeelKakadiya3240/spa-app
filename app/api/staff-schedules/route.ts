import { type NextRequest, NextResponse } from "next/server"
import { getStaffSchedulesByLocation, createStaffSchedule, getStaffWorkloadByLocation } from "@/lib/staff-schedules"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const action = searchParams.get("action")

    if (!locationId) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    if (action === "workload") {
      const workloads = await getStaffWorkloadByLocation(locationId)
      return NextResponse.json(workloads)
    }

    const schedules = await getStaffSchedulesByLocation(locationId)
    return NextResponse.json(schedules)
  } catch (error) {
    console.error("Error fetching staff schedules:", error)
    return NextResponse.json({ error: "Failed to fetch staff schedules" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const schedule = await createStaffSchedule({
      location_id: body.location_id,
      staff_id: body.staff_id,
      room_id: body.room_id,
      day_of_week: body.day_of_week,
      start_time: body.start_time,
      end_time: body.end_time,
      start_date: body.start_date,
      end_date: body.end_date,
      is_active: body.is_active ?? true,
    })

    return NextResponse.json(schedule, { status: 201 })
  } catch (error) {
    console.error("Error creating staff schedule:", error)
    return NextResponse.json({ error: "Failed to create staff schedule" }, { status: 500 })
  }
}
