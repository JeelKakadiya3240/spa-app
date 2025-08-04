export interface StaffRoomSchedule {
  id: string
  staff_id: string
  room_id: string
  location_id: string
  day_of_week: number // 0 = Sunday, 6 = Saturday
  start_time: string
  end_time: string
  week_start_date?: string
  week_end_date?: string
  is_active: boolean
  created_at: string
  updated_at: string
  created_by?: string

  // Joined data
  staff?: {
    id: string
    full_name: string
    email: string
    phone?: string
  }
  room?: {
    id: string
    name: string
    room_type?: {
      id: string
      name: string
      color: string
      icon: string
    }
  }
  location?: {
    id: string
    name: string
  }
}

export interface StaffScheduleOverview {
  id: string
  staff_id: string
  staff_name: string
  staff_email: string
  room_id: string
  room_name: string
  room_type: string
  location_id: string
  location_name: string
  day_of_week: number
  day_name: string
  start_time: string
  end_time: string
  week_start_date?: string
  week_end_date?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CreateStaffScheduleData {
  staff_id: string
  room_id: string
  location_id: string
  day_of_week: number
  start_time: string
  end_time: string
  week_start_date?: string
  week_end_date?: string
}

export interface UpdateStaffScheduleData {
  day_of_week?: number
  start_time?: string
  end_time?: string
  week_start_date?: string
  week_end_date?: string
  is_active?: boolean
}

export interface RoomStaffAssignment {
  staff_id: string
  staff_name: string
  staff_email: string
  schedule_id: string
}

export interface StaffAvailabilityQuery {
  staff_id: string
  room_id: string
  appointment_datetime: string
}

export interface WeeklyScheduleTemplate {
  staff_id: string
  room_assignments: Array<{
    room_id: string
    days: Array<{
      day_of_week: number
      start_time: string
      end_time: string
    }>
  }>
  week_start_date?: string
  week_end_date?: string
}

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const

export type DayName = (typeof DAY_NAMES)[number]
