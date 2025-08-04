"use server"

import { createServiceRoleClient } from "@/lib/supabase"
import type {
  StaffRoomSchedule,
  StaffScheduleOverview,
  CreateStaffScheduleData,
  UpdateStaffScheduleData,
  RoomStaffAssignment,
  WeeklyScheduleTemplate,
} from "@/types/staff-schedules"

const supabase = createServiceRoleClient()

// Get staff schedules
export async function getStaffSchedules(
  filters: {
    staff_id?: string
    room_id?: string
    location_id?: string
    day_of_week?: number
    is_active?: boolean
  } = {},
): Promise<StaffRoomSchedule[]> {
  try {
    let query = supabase
      .from("staff_room_schedules")
      .select(`
        *,
        staff:user_profiles(id, full_name, email, phone),
        room:rooms(
          id,
          name,
          room_type:room_types(id, name, color, icon)
        ),
        location:locations(id, name)
      `)
      .order("day_of_week")
      .order("start_time")

    if (filters.staff_id) {
      query = query.eq("staff_id", filters.staff_id)
    }

    if (filters.room_id) {
      query = query.eq("room_id", filters.room_id)
    }

    if (filters.location_id) {
      query = query.eq("location_id", filters.location_id)
    }

    if (filters.day_of_week !== undefined) {
      query = query.eq("day_of_week", filters.day_of_week)
    }

    if (filters.is_active !== undefined) {
      query = query.eq("is_active", filters.is_active)
    }

    const { data: schedules, error } = await query

    if (error) {
      console.error("Error fetching staff schedules:", error)
      throw new Error("Failed to fetch staff schedules")
    }

    return schedules || []
  } catch (error) {
    console.error("Error in getStaffSchedules:", error)
    throw error
  }
}

// Get staff schedule overview (using the view)
export async function getStaffScheduleOverview(
  filters: {
    location_id?: string
    staff_id?: string
    room_id?: string
  } = {},
): Promise<StaffScheduleOverview[]> {
  try {
    let query = supabase
      .from("staff_schedule_overview")
      .select("*")
      .order("location_name")
      .order("room_name")
      .order("day_of_week")
      .order("start_time")

    if (filters.location_id) {
      query = query.eq("location_id", filters.location_id)
    }

    if (filters.staff_id) {
      query = query.eq("staff_id", filters.staff_id)
    }

    if (filters.room_id) {
      query = query.eq("room_id", filters.room_id)
    }

    const { data: overview, error } = await query

    if (error) {
      console.error("Error fetching staff schedule overview:", error)
      throw new Error("Failed to fetch staff schedule overview")
    }

    return overview || []
  } catch (error) {
    console.error("Error in getStaffScheduleOverview:", error)
    throw error
  }
}

// Get staff assigned to a room for a specific date/time
export async function getRoomStaffForDateTime(
  roomId: string,
  appointmentDateTime: string,
): Promise<RoomStaffAssignment | null> {
  try {
    const { data: staffAssignment, error } = await supabase.rpc("get_room_staff_for_datetime", {
      p_room_id: roomId,
      p_appointment_datetime: appointmentDateTime,
    })

    if (error) {
      console.error("Error getting room staff assignment:", error)
      throw new Error("Failed to get room staff assignment")
    }

    if (!staffAssignment || staffAssignment.length === 0) {
      return null
    }

    return staffAssignment[0] as RoomStaffAssignment
  } catch (error) {
    console.error("Error in getRoomStaffForDateTime:", error)
    throw error
  }
}

// Check if staff is available for a room at specific time
export async function checkStaffRoomAvailability(
  staffId: string,
  roomId: string,
  appointmentDateTime: string,
): Promise<boolean> {
  try {
    const { data: isAvailable, error } = await supabase.rpc("check_staff_room_availability", {
      p_staff_id: staffId,
      p_room_id: roomId,
      p_appointment_datetime: appointmentDateTime,
    })

    if (error) {
      console.error("Error checking staff room availability:", error)
      throw new Error("Failed to check staff room availability")
    }

    return isAvailable as boolean
  } catch (error) {
    console.error("Error in checkStaffRoomAvailability:", error)
    throw error
  }
}

// Create staff schedule
export async function createStaffSchedule(scheduleData: CreateStaffScheduleData): Promise<StaffRoomSchedule> {
  try {
    const { data: schedule, error } = await supabase
      .from("staff_room_schedules")
      .insert([scheduleData])
      .select(`
        *,
        staff:user_profiles(id, full_name, email, phone),
        room:rooms(
          id,
          name,
          room_type:room_types(id, name, color, icon)
        ),
        location:locations(id, name)
      `)
      .single()

    if (error) {
      console.error("Error creating staff schedule:", error)
      if (error.code === "23505") {
        throw new Error("Staff schedule conflict: This time slot is already assigned")
      }
      throw new Error("Failed to create staff schedule")
    }

    return schedule
  } catch (error) {
    console.error("Error in createStaffSchedule:", error)
    throw error
  }
}

// Update staff schedule
export async function updateStaffSchedule(
  scheduleId: string,
  updates: UpdateStaffScheduleData,
): Promise<StaffRoomSchedule> {
  try {
    const { data: schedule, error } = await supabase
      .from("staff_room_schedules")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", scheduleId)
      .select(`
        *,
        staff:user_profiles(id, full_name, email, phone),
        room:rooms(
          id,
          name,
          room_type:room_types(id, name, color, icon)
        ),
        location:locations(id, name)
      `)
      .single()

    if (error) {
      console.error("Error updating staff schedule:", error)
      if (error.code === "23505") {
        throw new Error("Staff schedule conflict: This time slot is already assigned")
      }
      throw new Error("Failed to update staff schedule")
    }

    return schedule
  } catch (error) {
    console.error("Error in updateStaffSchedule:", error)
    throw error
  }
}

// Delete staff schedule
export async function deleteStaffSchedule(scheduleId: string): Promise<boolean> {
  try {
    const { error } = await supabase.from("staff_room_schedules").delete().eq("id", scheduleId)

    if (error) {
      console.error("Error deleting staff schedule:", error)
      throw new Error("Failed to delete staff schedule")
    }

    return true
  } catch (error) {
    console.error("Error in deleteStaffSchedule:", error)
    throw error
  }
}

// Create weekly schedule template for a staff member
export async function createWeeklyScheduleTemplate(template: WeeklyScheduleTemplate): Promise<StaffRoomSchedule[]> {
  try {
    const schedules: CreateStaffScheduleData[] = []

    for (const roomAssignment of template.room_assignments) {
      for (const day of roomAssignment.days) {
        schedules.push({
          staff_id: template.staff_id,
          room_id: roomAssignment.room_id,
          location_id: "", // Will be filled from room data
          day_of_week: day.day_of_week,
          start_time: day.start_time,
          end_time: day.end_time,
          week_start_date: template.week_start_date,
          week_end_date: template.week_end_date,
        })
      }
    }

    // Get location_id for each room
    for (const schedule of schedules) {
      const { data: room } = await supabase.from("rooms").select("location_id").eq("id", schedule.room_id).single()

      if (room) {
        schedule.location_id = room.location_id
      }
    }

    const { data: createdSchedules, error } = await supabase
      .from("staff_room_schedules")
      .insert(schedules)
      .select(`
        *,
        staff:user_profiles(id, full_name, email, phone),
        room:rooms(
          id,
          name,
          room_type:room_types(id, name, color, icon)
        ),
        location:locations(id, name)
      `)

    if (error) {
      console.error("Error creating weekly schedule template:", error)
      throw new Error("Failed to create weekly schedule template")
    }

    return createdSchedules || []
  } catch (error) {
    console.error("Error in createWeeklyScheduleTemplate:", error)
    throw error
  }
}

// Get staff workload summary
export async function getStaffWorkloadSummary(
  filters: {
    location_id?: string
    week_start_date?: string
    week_end_date?: string
  } = {},
): Promise<
  Array<{
    staff_id: string
    staff_name: string
    total_hours: number
    room_count: number
    schedule_count: number
  }>
> {
  try {
    let query = supabase.from("staff_schedule_overview").select("staff_id, staff_name, start_time, end_time, room_id")

    if (filters.location_id) {
      query = query.eq("location_id", filters.location_id)
    }

    const { data: schedules, error } = await query

    if (error) {
      console.error("Error fetching staff workload data:", error)
      throw new Error("Failed to fetch staff workload data")
    }

    if (!schedules) return []

    // Calculate workload summary
    const workloadMap = new Map()

    for (const schedule of schedules) {
      const key = schedule.staff_id
      if (!workloadMap.has(key)) {
        workloadMap.set(key, {
          staff_id: schedule.staff_id,
          staff_name: schedule.staff_name,
          total_hours: 0,
          room_count: new Set(),
          schedule_count: 0,
        })
      }

      const workload = workloadMap.get(key)

      // Calculate hours for this schedule
      const startTime = new Date(`1970-01-01T${schedule.start_time}`)
      const endTime = new Date(`1970-01-01T${schedule.end_time}`)
      const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60)

      workload.total_hours += hours
      workload.room_count.add(schedule.room_id)
      workload.schedule_count += 1
    }

    // Convert to array and format
    return Array.from(workloadMap.values()).map((workload) => ({
      staff_id: workload.staff_id,
      staff_name: workload.staff_name,
      total_hours: Math.round(workload.total_hours * 100) / 100,
      room_count: workload.room_count.size,
      schedule_count: workload.schedule_count,
    }))
  } catch (error) {
    console.error("Error in getStaffWorkloadSummary:", error)
    throw error
  }
}
