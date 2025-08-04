import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function PUT(request: NextRequest, { params }: { params: { scheduleId: string } }) {
  try {
    const { scheduleId } = params
    const body = await request.json()
    const { staff_id, room_id, day_of_week, start_time, end_time, start_date, end_date } = body

    const supabase = createClient()

    const { data: schedule, error } = await supabase
      .from("staff_schedules")
      .update({
        staff_id,
        room_id,
        day_of_week,
        start_time,
        end_time,
        start_date: start_date || null,
        end_date: end_date || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", scheduleId)
      .select()
      .single()

    if (error) {
      console.error("Error updating staff schedule:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(schedule)
  } catch (error) {
    console.error("Error in staff schedule PUT:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { scheduleId: string } }) {
  try {
    const { scheduleId } = params
    const supabase = createClient()

    const { error } = await supabase
      .from("staff_schedules")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", scheduleId)

    if (error) {
      console.error("Error deleting staff schedule:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in staff schedule DELETE:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
