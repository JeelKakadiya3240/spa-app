import { supabase } from "./supabase"

export interface StaffSchedule {
  id: string
  user_id: string
  location_id: string
  day_of_week: number
  start_time: string
  end_time: string
  is_available: boolean
  created_at: string
  updated_at: string
}

export interface LocationHours {
  id: string
  location_id: string
  day_of_week: number
  open_time: string
  close_time: string
  is_closed: boolean
  created_at: string
  updated_at: string
}

export interface TimeClockEntry {
  id: string
  user_id: string
  location_id: string
  clock_in_time: string | null
  clock_out_time: string | null
  break_start_time: string | null
  total_break_minutes: number
  status: "clocked_out" | "clocked_in" | "on_break"
  notes: string | null
  created_at: string
  updated_at: string
}

export interface StaffCoverage {
  hour: number
  staff_count: number
  staff_members: Array<{
    user_id: string
    name: string
    start_time: string
    end_time: string
  }>
}

// Staff Schedule Management
export async function createStaffSchedule(
  userId: string,
  locationId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
): Promise<StaffSchedule> {
  const { data, error } = await supabase
    .from("staff_schedules")
    .insert({
      user_id: userId,
      location_id: locationId,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      is_available: true,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateStaffSchedule(
  scheduleId: string,
  updates: Partial<Pick<StaffSchedule, "start_time" | "end_time" | "is_available">>,
): Promise<StaffSchedule> {
  const { data, error } = await supabase
    .from("staff_schedules")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", scheduleId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteStaffSchedule(scheduleId: string): Promise<void> {
  const { error } = await supabase.from("staff_schedules").delete().eq("id", scheduleId)

  if (error) throw error
}

export async function getStaffSchedules(
  locationId?: string,
  userId?: string,
  dayOfWeek?: number,
): Promise<StaffSchedule[]> {
  let query = supabase.from("staff_schedules").select("*")

  if (locationId) query = query.eq("location_id", locationId)
  if (userId) query = query.eq("user_id", userId)
  if (dayOfWeek !== undefined) query = query.eq("day_of_week", dayOfWeek)

  const { data, error } = await query.order("day_of_week").order("start_time")

  if (error) throw error
  return data || []
}

// Location Hours Management
export async function createLocationHours(
  locationId: string,
  dayOfWeek: number,
  openTime: string,
  closeTime: string,
): Promise<LocationHours> {
  const { data, error } = await supabase
    .from("location_operating_hours")
    .insert({
      location_id: locationId,
      day_of_week: dayOfWeek,
      open_time: openTime,
      close_time: closeTime,
      is_closed: false,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getLocationHours(locationId: string): Promise<LocationHours[]> {
  const { data, error } = await supabase
    .from("location_operating_hours")
    .select("*")
    .eq("location_id", locationId)
    .order("day_of_week")

  if (error) throw error
  return data || []
}

// Time Clock Functions
export async function getCurrentTimeClockEntry(userId: string): Promise<TimeClockEntry | null> {
  const { data, error } = await supabase
    .from("time_clock_entries")
    .select("*")
    .eq("user_id", userId)
    .is("clock_out_time", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== "PGRST116") throw error
  return data || null
}

export async function clockIn(userId: string, locationId: string, notes?: string): Promise<TimeClockEntry> {
  // Check if already clocked in
  const existing = await getCurrentTimeClockEntry(userId)
  if (existing) {
    throw new Error("Already clocked in")
  }

  const { data, error } = await supabase
    .from("time_clock_entries")
    .insert({
      user_id: userId,
      location_id: locationId,
      clock_in_time: new Date().toISOString(),
      status: "clocked_in",
      notes: notes || null,
      total_break_minutes: 0,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function clockOut(userId: string): Promise<TimeClockEntry> {
  const current = await getCurrentTimeClockEntry(userId)
  if (!current) {
    throw new Error("Not currently clocked in")
  }

  // If on break, end the break first
  if (current.status === "on_break" && current.break_start_time) {
    const breakStartTime = new Date(current.break_start_time)
    const breakEndTime = new Date()
    const breakMinutes = Math.floor((breakEndTime.getTime() - breakStartTime.getTime()) / (1000 * 60))

    const { data, error } = await supabase
      .from("time_clock_entries")
      .update({
        clock_out_time: new Date().toISOString(),
        status: "clocked_out",
        total_break_minutes: current.total_break_minutes + breakMinutes,
        break_start_time: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", current.id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from("time_clock_entries")
    .update({
      clock_out_time: new Date().toISOString(),
      status: "clocked_out",
      updated_at: new Date().toISOString(),
    })
    .eq("id", current.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function startBreak(userId: string): Promise<TimeClockEntry> {
  const current = await getCurrentTimeClockEntry(userId)
  if (!current) {
    throw new Error("Not currently clocked in")
  }
  if (current.status === "on_break") {
    throw new Error("Already on break")
  }

  const { data, error } = await supabase
    .from("time_clock_entries")
    .update({
      status: "on_break",
      break_start_time: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", current.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function endBreak(userId: string): Promise<TimeClockEntry> {
  const current = await getCurrentTimeClockEntry(userId)
  if (!current) {
    throw new Error("Not currently clocked in")
  }
  if (current.status !== "on_break" || !current.break_start_time) {
    throw new Error("Not currently on break")
  }

  const breakStartTime = new Date(current.break_start_time)
  const breakEndTime = new Date()
  const breakMinutes = Math.floor((breakEndTime.getTime() - breakStartTime.getTime()) / (1000 * 60))

  const { data, error } = await supabase
    .from("time_clock_entries")
    .update({
      status: "clocked_in",
      total_break_minutes: current.total_break_minutes + breakMinutes,
      break_start_time: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", current.id)
    .select()
    .single()

  if (error) throw error
  return data
}

// Staff Coverage Analysis
export async function getStaffCoverageForDate(locationId: string, date: Date): Promise<StaffCoverage[]> {
  const dayOfWeek = date.getDay()

  const { data, error } = await supabase
    .from("staff_schedule_details")
    .select("*")
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)

  if (error) throw error

  const coverage: StaffCoverage[] = []

  // Create hourly coverage from 6 AM to 10 PM
  for (let hour = 6; hour <= 22; hour++) {
    const staffMembers = (data || []).filter((schedule) => {
      const startHour = Number.parseInt(schedule.start_time.split(":")[0])
      const endHour = Number.parseInt(schedule.end_time.split(":")[0])
      return hour >= startHour && hour < endHour
    })

    coverage.push({
      hour,
      staff_count: staffMembers.length,
      staff_members: staffMembers.map((s) => ({
        user_id: s.user_id,
        name: s.staff_name || "Unknown",
        start_time: s.start_time,
        end_time: s.end_time,
      })),
    })
  }

  return coverage
}

export async function isStaffAvailable(
  userId: string,
  locationId: string,
  date: Date,
  startTime: string,
  endTime: string,
): Promise<boolean> {
  const dayOfWeek = date.getDay()

  const { data, error } = await supabase
    .from("staff_schedules")
    .select("*")
    .eq("user_id", userId)
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)

  if (error) throw error
  if (!data || data.length === 0) return false

  // Check if requested time falls within any schedule
  return data.some((schedule) => {
    return startTime >= schedule.start_time && endTime <= schedule.end_time
  })
}

export async function getAvailableTimeSlots(locationId: string, date: Date, durationMinutes = 60): Promise<string[]> {
  const dayOfWeek = date.getDay()

  // Get location hours
  const { data: locationHours, error: hoursError } = await supabase
    .from("location_operating_hours")
    .select("*")
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_closed", false)
    .single()

  if (hoursError || !locationHours) return []

  // Get staff schedules
  const { data: staffSchedules, error: scheduleError } = await supabase
    .from("staff_schedules")
    .select("*")
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)

  if (scheduleError) return []

  const slots: string[] = []
  const openTime = locationHours.open_time
  const closeTime = locationHours.close_time

  // Generate time slots every 30 minutes
  let currentTime = openTime
  while (currentTime < closeTime) {
    const endTime = addMinutes(currentTime, durationMinutes)
    if (endTime <= closeTime) {
      // Check if any staff is available for this slot
      const hasAvailableStaff = (staffSchedules || []).some(
        (schedule) => currentTime >= schedule.start_time && endTime <= schedule.end_time,
      )

      if (hasAvailableStaff) {
        slots.push(currentTime)
      }
    }
    currentTime = addMinutes(currentTime, 30)
  }

  return slots
}

// Utility Functions
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours}h ${mins}m`
}

function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(":").map(Number)
  const totalMinutes = hours * 60 + mins + minutes
  const newHours = Math.floor(totalMinutes / 60)
  const newMins = totalMinutes % 60
  return `${newHours.toString().padStart(2, "0")}:${newMins.toString().padStart(2, "0")}`
}

export function getDayName(dayOfWeek: number): string {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  return days[dayOfWeek] || "Unknown"
}

export function formatTimeRange(startTime: string, endTime: string): string {
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number)
    const period = hours >= 12 ? "PM" : "AM"
    const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours
    return `${displayHours}:${minutes.toString().padStart(2, "0")} ${period}`
  }

  return `${formatTime(startTime)} - ${formatTime(endTime)}`
}
