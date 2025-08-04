import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const action = searchParams.get("action")

    if (!locationId) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    const supabase = createClient()

    if (action === "workload") {
      // Get staff workload summary
      const { data: schedules, error } = await supabase
        .from("staff_schedules")
        .select(`
          *,
          user_profiles!staff_schedules_staff_id_fkey(id, full_name, email, role),
          rooms!staff_schedules_room_id_fkey(id, name, room_type)
        `)
        .eq("location_id", locationId)
        .eq("is_active", true)

      if (error) {
        console.error("Error fetching staff schedules:", error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      // Group by staff and calculate workload
      const workloadMap = new Map()

      schedules?.forEach((schedule) => {
        const staffId = schedule.staff_id
        const staffName = schedule.user_profiles?.full_name || "Unknown Staff"

        if (!workloadMap.has(staffId)) {
          workloadMap.set(staffId, {
            staff_id: staffId,
            staff_name: staffName,
            total_hours: 0,
            room_count: 0,
            schedules: [],
            rooms: new Set(),
          })
        }

        const workload = workloadMap.get(staffId)

        // Calculate hours for this schedule
        const startTime = new Date(`2000-01-01T${schedule.start_time}`)
        const endTime = new Date(`2000-01-01T${schedule.end_time}`)
        const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60)

        workload.total_hours += hours
        workload.schedules.push({
          ...schedule,
          staff: schedule.user_profiles,
          room: schedule.rooms,
        })
        workload.rooms.add(schedule.room_id)
        workload.room_count = workload.rooms.size
      })

      const workloads = Array.from(workloadMap.values()).map((workload) => ({
        staff_id: workload.staff_id,
        staff_name: workload.staff_name,
        total_hours: workload.total_hours,
        room_count: workload.room_count,
        schedules: workload.schedules,
      }))

      return NextResponse.json(workloads)
    }

    // Get regular schedules
    const { data: schedules, error } = await supabase
      .from("staff_schedules")
      .select(`
        *,
        user_profiles!staff_schedules_staff_id_fkey(id, full_name, email, role),
        rooms!staff_schedules_room_id_fkey(id, name, room_type),
        locations!staff_schedules_location_id_fkey(id, name, slug)
      `)
      .eq("location_id", locationId)
      .eq("is_active", true)
      .order("day_of_week")
      .order("start_time")

    if (error) {
      console.error("Error fetching staff schedules:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const formattedSchedules =
      schedules?.map((schedule) => ({
        ...schedule,
        staff: schedule.user_profiles,
        room: schedule.rooms,
        location: schedule.locations,
      })) || []

    return NextResponse.json(formattedSchedules)
  } catch (error) {
    console.error("Error in staff schedules API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { location_id, staff_id, room_id, day_of_week, start_time, end_time, start_date, end_date } = body

    if (!location_id || !staff_id || !room_id || day_of_week === undefined || !start_time || !end_time) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const supabase = createClient()

    // Check for conflicts
    const { data: conflicts, error: conflictError } = await supabase
      .from("staff_schedules")
      .select("id")
      .eq("location_id", location_id)
      .eq("staff_id", staff_id)
      .eq("day_of_week", day_of_week)
      .eq("is_active", true)
      .or(`start_time.lte.${end_time},end_time.gte.${start_time}`)

    if (conflictError) {
      console.error("Error checking conflicts:", conflictError)
      return NextResponse.json({ error: conflictError.message }, { status: 500 })
    }

    if (conflicts && conflicts.length > 0) {
      return NextResponse.json({ error: "Staff member already has a conflicting schedule" }, { status: 409 })
    }

    const { data: schedule, error } = await supabase
      .from("staff_schedules")
      .insert({
        location_id,
        staff_id,
        room_id,
        day_of_week,
        start_time,
        end_time,
        start_date: start_date || null,
        end_date: end_date || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating staff schedule:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(schedule, { status: 201 })
  } catch (error) {
    console.error("Error in staff schedules POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
