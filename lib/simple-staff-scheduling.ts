import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export interface TimeClockEntry {
  id: number
  user_id: number
  location_id: number
  clock_date: string
  clock_in_time: string | null
  clock_out_time: string | null
  break_start_time: string | null
  break_end_time: string | null
  total_break_minutes: number
  total_hours: number | null
  status: "clocked_in" | "on_break" | "clocked_out"
  notes: string | null
  created_at: string
  updated_at: string
}

export interface StaffSchedule {
  id: number
  user_id: number
  location_id: number
  day_of_week: number
  is_scheduled: boolean
  created_at: string
  updated_at: string
}

export interface LocationOperatingHours {
  id: number
  location_id: number
  day_of_week: number
  is_open: boolean
  open_time: string
  close_time: string
  created_at: string
  updated_at: string
}

// Format minutes to "Xh Ym" format
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60

  if (hours === 0) {
    return `${mins}m`
  } else if (mins === 0) {
    return `${hours}h`
  } else {
    return `${hours}h ${mins}m`
  }
}

// Get current time clock entry for a user
export async function getCurrentTimeClockEntry(userId: number): Promise<TimeClockEntry | null> {
  const today = new Date().toISOString().split("T")[0]

  const { data, error } = await supabase
    .from("time_clock_entries")
    .select("*")
    .eq("user_id", userId)
    .eq("clock_date", today)
    .single()

  if (error && error.code !== "PGRST116") {
    throw new Error(`Failed to get current time clock entry: ${error.message}`)
  }

  return data || null
}

// Check if user is scheduled to work today
export async function isScheduledToday(userId: number, locationId: number): Promise<boolean> {
  const today = new Date().getDay() // 0 = Sunday, 6 = Saturday

  const { data, error } = await supabase
    .from("staff_schedules")
    .select("is_scheduled")
    .eq("user_id", userId)
    .eq("location_id", locationId)
    .eq("day_of_week", today)
    .single()

  if (error && error.code !== "PGRST116") {
    throw new Error(`Failed to check schedule: ${error.message}`)
  }

  return data?.is_scheduled || false
}

// Clock in
export async function clockIn(userId: number, locationId: number, notes?: string): Promise<void> {
  // Check if user is scheduled
  const scheduled = await isScheduledToday(userId, locationId)
  if (!scheduled) {
    throw new Error("You are not scheduled to work today at this location")
  }

  // Check if already clocked in
  const existingEntry = await getCurrentTimeClockEntry(userId)
  if (existingEntry && existingEntry.status !== "clocked_out") {
    throw new Error("You are already clocked in")
  }

  const today = new Date().toISOString().split("T")[0]
  const now = new Date().toISOString()

  const entryData = {
    user_id: userId,
    location_id: locationId,
    clock_date: today,
    clock_in_time: now,
    status: "clocked_in" as const,
    notes: notes || null,
    total_break_minutes: 0,
  }

  if (existingEntry) {
    // Update existing entry
    const { error } = await supabase.from("time_clock_entries").update(entryData).eq("id", existingEntry.id)

    if (error) {
      throw new Error(`Failed to clock in: ${error.message}`)
    }
  } else {
    // Create new entry
    const { error } = await supabase.from("time_clock_entries").insert([entryData])

    if (error) {
      throw new Error(`Failed to clock in: ${error.message}`)
    }
  }
}

// Clock out
export async function clockOut(userId: number): Promise<void> {
  const currentEntry = await getCurrentTimeClockEntry(userId)
  if (!currentEntry || currentEntry.status === "clocked_out") {
    throw new Error("You are not currently clocked in")
  }

  const now = new Date().toISOString()
  const clockInTime = new Date(currentEntry.clock_in_time!)
  const clockOutTime = new Date(now)

  // Calculate total hours worked (excluding break time)
  const totalMinutes = Math.floor((clockOutTime.getTime() - clockInTime.getTime()) / (1000 * 60))
  const workingMinutes = Math.max(0, totalMinutes - currentEntry.total_break_minutes)
  const totalHours = Math.round((workingMinutes / 60) * 100) / 100 // Round to 2 decimal places

  const { error } = await supabase
    .from("time_clock_entries")
    .update({
      clock_out_time: now,
      status: "clocked_out",
      total_hours: totalHours,
      break_end_time: currentEntry.status === "on_break" ? now : currentEntry.break_end_time,
    })
    .eq("id", currentEntry.id)

  if (error) {
    throw new Error(`Failed to clock out: ${error.message}`)
  }
}

// Start break
export async function startBreak(userId: number): Promise<void> {
  const currentEntry = await getCurrentTimeClockEntry(userId)
  if (!currentEntry || currentEntry.status !== "clocked_in") {
    throw new Error("You must be clocked in to start a break")
  }

  const now = new Date().toISOString()

  const { error } = await supabase
    .from("time_clock_entries")
    .update({
      break_start_time: now,
      status: "on_break",
    })
    .eq("id", currentEntry.id)

  if (error) {
    throw new Error(`Failed to start break: ${error.message}`)
  }
}

// End break
export async function endBreak(userId: number): Promise<void> {
  const currentEntry = await getCurrentTimeClockEntry(userId)
  if (!currentEntry || currentEntry.status !== "on_break") {
    throw new Error("You are not currently on break")
  }

  const now = new Date().toISOString()
  const breakStartTime = new Date(currentEntry.break_start_time!)
  const breakEndTime = new Date(now)

  // Calculate break duration in minutes
  const breakMinutes = Math.floor((breakEndTime.getTime() - breakStartTime.getTime()) / (1000 * 60))
  const totalBreakMinutes = currentEntry.total_break_minutes + breakMinutes

  const { error } = await supabase
    .from("time_clock_entries")
    .update({
      break_end_time: now,
      status: "clocked_in",
      total_break_minutes: totalBreakMinutes,
    })
    .eq("id", currentEntry.id)

  if (error) {
    throw new Error(`Failed to end break: ${error.message}`)
  }
}

// Get staff schedule for a user at a location
export async function getStaffSchedule(userId: number, locationId: number): Promise<StaffSchedule[]> {
  const { data, error } = await supabase
    .from("staff_schedules")
    .select("*")
    .eq("user_id", userId)
    .eq("location_id", locationId)
    .order("day_of_week")

  if (error) {
    throw new Error(`Failed to get staff schedule: ${error.message}`)
  }

  return data || []
}

// Update staff schedule
export async function updateStaffSchedule(
  userId: number,
  locationId: number,
  dayOfWeek: number,
  isScheduled: boolean,
): Promise<void> {
  const { error } = await supabase.from("staff_schedules").upsert({
    user_id: userId,
    location_id: locationId,
    day_of_week: dayOfWeek,
    is_scheduled: isScheduled,
  })

  if (error) {
    throw new Error(`Failed to update staff schedule: ${error.message}`)
  }
}

// Get location operating hours
export async function getLocationOperatingHours(locationId: number): Promise<LocationOperatingHours[]> {
  const { data, error } = await supabase
    .from("location_operating_hours")
    .select("*")
    .eq("location_id", locationId)
    .order("day_of_week")

  if (error) {
    throw new Error(`Failed to get location operating hours: ${error.message}`)
  }

  return data || []
}
