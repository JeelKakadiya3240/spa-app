import { supabase } from "./supabase"

export interface StaffSchedule {
  id: string
  user_id: string
  location_id: string
  day_of_week: number
  start_time: string
  end_time: string
  is_available: boolean
  break_start?: string
  break_end?: string
  notes?: string
  created_at: string
  updated_at: string
  user?: {
    id: string
    email: string
    full_name: string
    role: string
  }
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
  clock_in_time: string
  clock_out_time?: string
  break_start_time?: string
  break_end_time?: string
  total_break_minutes: number
  status: "clocked_in" | "on_break" | "clocked_out"
  notes?: string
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

// Get all locations
export async function getAllLocations(): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from("locations")
      .select("id, name, slug, city, state, is_active")
      .eq("is_active", true)
      .order("name")

    if (error) throw error
    return data || []
  } catch (error) {
    console.error("Error fetching locations:", error)
    throw error
  }
}

// Get all staff members
export async function getAllStaffMembers(): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("id, email, full_name, role, is_active")
      .eq("is_active", true)
      .order("full_name")

    if (error) throw error
    return data || []
  } catch (error) {
    console.error("Error fetching staff members:", error)
    throw error
  }
}

// Staff Schedule Functions
export async function createStaffSchedule(
  userId: string,
  locationId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  options?: {
    isAvailable?: boolean
    breakStart?: string
    breakEnd?: string
    notes?: string
  },
): Promise<StaffSchedule> {
  const { data, error } = await supabase
    .from("staff_schedules")
    .insert({
      user_id: userId,
      location_id: locationId,
      day_of_week: dayOfWeek,
      start_time: startTime + ":00",
      end_time: endTime + ":00",
      is_available: options?.isAvailable ?? true,
      break_start: options?.breakStart ? options.breakStart + ":00" : null,
      break_end: options?.breakEnd ? options.breakEnd + ":00" : null,
      notes: options?.notes,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateStaffSchedule(
  scheduleId: string,
  updates: Partial<Omit<StaffSchedule, "id" | "created_at" | "updated_at">>,
): Promise<StaffSchedule> {
  const { data, error } = await supabase.from("staff_schedules").update(updates).eq("id", scheduleId).select().single()

  if (error) throw error
  return data
}

export async function deleteStaffSchedule(scheduleId: string): Promise<boolean> {
  const { error } = await supabase.from("staff_schedules").delete().eq("id", scheduleId)

  if (error) throw error
  return true
}

export async function getStaffSchedules(locationId: string): Promise<StaffSchedule[]> {
  const { data, error } = await supabase
    .from("staff_schedules")
    .select(`
      *,
      user:user_profiles(id, email, full_name, role)
    `)
    .eq("location_id", locationId)
    .order("day_of_week")
    .order("start_time")

  if (error) throw error
  return data || []
}

export async function getUserSchedule(userId: string, locationId: string): Promise<StaffSchedule[]> {
  const { data, error } = await supabase
    .from("staff_schedules")
    .select(`
      *,
      user:user_profiles(id, email, full_name, role)
    `)
    .eq("user_id", userId)
    .eq("location_id", locationId)
    .order("day_of_week")

  if (error) throw error
  return data || []
}

// Location Hours Functions
export async function createLocationHours(
  locationId: string,
  dayOfWeek: number,
  openTime: string,
  closeTime: string,
  isClosed = false,
): Promise<LocationHours> {
  const { data, error } = await supabase
    .from("location_operating_hours")
    .insert({
      location_id: locationId,
      day_of_week: dayOfWeek,
      open_time: openTime + ":00",
      close_time: closeTime + ":00",
      is_closed: isClosed,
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
  // Check if user is already clocked in
  const currentEntry = await getCurrentTimeClockEntry(userId)
  if (currentEntry) {
    throw new Error("User is already clocked in")
  }

  const { data, error } = await supabase
    .from("time_clock_entries")
    .insert({
      user_id: userId,
      location_id: locationId,
      clock_in_time: new Date().toISOString(),
      status: "clocked_in",
      total_break_minutes: 0,
      notes,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function clockOut(userId: string): Promise<TimeClockEntry> {
  const currentEntry = await getCurrentTimeClockEntry(userId)
  if (!currentEntry) {
    throw new Error("User is not clocked in")
  }

  // If on break, end the break first
  if (currentEntry.status === "on_break" && currentEntry.break_start_time) {
    const breakEndTime = new Date()
    const breakStartTime = new Date(currentEntry.break_start_time)
    const breakMinutes = Math.floor((breakEndTime.getTime() - breakStartTime.getTime()) / (1000 * 60))

    await supabase
      .from("time_clock_entries")
      .update({
        break_end_time: breakEndTime.toISOString(),
        total_break_minutes: currentEntry.total_break_minutes + breakMinutes,
      })
      .eq("id", currentEntry.id)
  }

  const { data, error } = await supabase
    .from("time_clock_entries")
    .update({
      clock_out_time: new Date().toISOString(),
      status: "clocked_out",
    })
    .eq("id", currentEntry.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function startBreak(userId: string): Promise<TimeClockEntry> {
  const currentEntry = await getCurrentTimeClockEntry(userId)
  if (!currentEntry) {
    throw new Error("User is not clocked in")
  }
  if (currentEntry.status === "on_break") {
    throw new Error("User is already on break")
  }

  const { data, error } = await supabase
    .from("time_clock_entries")
    .update({
      break_start_time: new Date().toISOString(),
      status: "on_break",
    })
    .eq("id", currentEntry.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function endBreak(userId: string): Promise<TimeClockEntry> {
  const currentEntry = await getCurrentTimeClockEntry(userId)
  if (!currentEntry) {
    throw new Error("User is not clocked in")
  }
  if (currentEntry.status !== "on_break") {
    throw new Error("User is not on break")
  }

  const breakEndTime = new Date()
  const breakStartTime = new Date(currentEntry.break_start_time!)
  const breakMinutes = Math.floor((breakEndTime.getTime() - breakStartTime.getTime()) / (1000 * 60))

  const { data, error } = await supabase
    .from("time_clock_entries")
    .update({
      break_end_time: breakEndTime.toISOString(),
      total_break_minutes: currentEntry.total_break_minutes + breakMinutes,
      status: "clocked_in",
    })
    .eq("id", currentEntry.id)
    .select()
    .single()

  if (error) throw error
  return data
}

// Coverage Analysis Functions
export async function getStaffCoverageForDate(locationId: string, date: Date): Promise<StaffCoverage[]> {
  const dayOfWeek = date.getDay()

  const { data: schedules, error } = await supabase
    .from("staff_schedules")
    .select(`
      *,
      user:user_profiles(id, email, full_name, role)
    `)
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)

  if (error) throw error

  // Generate hourly coverage from 6 AM to 10 PM
  const coverage: StaffCoverage[] = []
  for (let hour = 6; hour <= 22; hour++) {
    const staffMembers = (schedules || [])
      .filter((schedule) => {
        const startHour = Number.parseInt(schedule.start_time.split(":")[0])
        const endHour = Number.parseInt(schedule.end_time.split(":")[0])
        return hour >= startHour && hour < endHour
      })
      .map((schedule) => ({
        user_id: schedule.user_id,
        name: schedule.user?.full_name || schedule.user?.email || "Unknown",
        start_time: schedule.start_time,
        end_time: schedule.end_time,
      }))

    coverage.push({
      hour,
      staff_count: staffMembers.length,
      staff_members: staffMembers,
    })
  }

  return coverage
}

export async function getLocationStaffCoverage(locationId: string, dateString: string) {
  const date = new Date(dateString)
  const dayOfWeek = date.getDay()

  // Get location hours for this day
  const { data: locationHours } = await supabase
    .from("location_operating_hours")
    .select("*")
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .single()

  if (!locationHours || locationHours.is_closed) {
    return { locationHours: null, staffSchedules: [], coverage: [] }
  }

  // Get staff schedules for this day
  const { data: staffSchedules } = await supabase
    .from("staff_schedules")
    .select(`
      *,
      user:user_profiles(id, email, full_name, role)
    `)
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)

  // Generate hourly coverage
  const coverage = []
  const openHour = Number.parseInt(locationHours.open_time.split(":")[0])
  const closeHour = Number.parseInt(locationHours.close_time.split(":")[0])

  for (let hour = openHour; hour < closeHour; hour++) {
    const staffMembers = (staffSchedules || [])
      .filter((schedule) => {
        const startHour = Number.parseInt(schedule.start_time.split(":")[0])
        const endHour = Number.parseInt(schedule.end_time.split(":")[0])
        return hour >= startHour && hour < endHour
      })
      .map((schedule) => schedule.user?.full_name || schedule.user?.email || "Unknown")

    coverage.push({
      hour,
      staffCount: staffMembers.length,
      staffMembers,
    })
  }

  return {
    locationHours,
    staffSchedules: staffSchedules || [],
    coverage,
  }
}

// Validation Functions
export async function validateStaffSchedule(
  locationId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
): Promise<{ isValid: boolean; errors: string[] }> {
  const errors: string[] = []

  // Get location hours for this day
  const { data: locationHours } = await supabase
    .from("location_operating_hours")
    .select("*")
    .eq("location_id", locationId)
    .eq("day_of_week", dayOfWeek)
    .single()

  if (!locationHours) {
    errors.push("Location operating hours not set for this day")
  } else if (locationHours.is_closed) {
    errors.push("Location is closed on this day")
  } else {
    const locationOpen = locationHours.open_time.slice(0, 5)
    const locationClose = locationHours.close_time.slice(0, 5)

    if (startTime < locationOpen) {
      errors.push(`Start time cannot be before location opens at ${locationOpen}`)
    }
    if (endTime > locationClose) {
      errors.push(`End time cannot be after location closes at ${locationClose}`)
    }
  }

  if (startTime >= endTime) {
    errors.push("Start time must be before end time")
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

// Utility Functions
export function getDayName(dayOfWeek: number): string {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  return days[dayOfWeek] || "Unknown"
}

export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours}h ${mins}m`
}

export function formatTimeRange(startTime: string, endTime: string): string {
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":")
    const hour = Number.parseInt(hours)
    const ampm = hour >= 12 ? "PM" : "AM"
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour
    return `${displayHour}:${minutes} ${ampm}`
  }

  return `${formatTime(startTime)} - ${formatTime(endTime)}`
}
