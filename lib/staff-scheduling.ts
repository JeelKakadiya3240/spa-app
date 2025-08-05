import { createClient } from "@/lib/supabase"

export interface StaffSchedule {
  id: string
  user_id: string
  location_id: string
  day_of_week: number // 0 = Sunday, 1 = Monday, etc.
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
    full_name: string
    role: string
    email: string
  }
  location?: {
    id: string
    name: string
    city: string
    state: string
  }
}

export interface LocationHours {
  location_id: string
  day_of_week: number
  open_time: string
  close_time: string
  is_closed: boolean
}

export interface StaffAvailability {
  user_id: string
  location_id: string
  date: string
  available_slots: TimeSlot[]
  booked_slots: TimeSlot[]
  break_slots: TimeSlot[]
}

export interface TimeSlot {
  start_time: string
  end_time: string
  duration_minutes: number
}

// Get location operating hours
export async function getLocationHours(locationId: string): Promise<LocationHours[]> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("location_hours")
      .select("*")
      .eq("location_id", locationId)
      .order("day_of_week")

    if (error) throw error
    return data || []
  } catch (error) {
    console.error("Error fetching location hours:", error)
    return []
  }
}

// Get staff schedules for a location
export async function getStaffSchedules(locationId: string): Promise<StaffSchedule[]> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("staff_schedules")
      .select(`
        *,
        user:user_profiles(id, full_name, role, email),
        location:locations(id, name, city, state)
      `)
      .eq("location_id", locationId)
      .eq("is_available", true)
      .order("day_of_week")
      .order("start_time")

    if (error) throw error
    return data || []
  } catch (error) {
    console.error("Error fetching staff schedules:", error)
    return []
  }
}

// Get staff schedule for a specific user
export async function getUserSchedule(userId: string, locationId?: string): Promise<StaffSchedule[]> {
  try {
    const supabase = createClient()

    let query = supabase
      .from("staff_schedules")
      .select(`
        *,
        user:user_profiles(id, full_name, role, email),
        location:locations(id, name, city, state)
      `)
      .eq("user_id", userId)
      .eq("is_available", true)

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data, error } = await query.order("day_of_week").order("start_time")

    if (error) throw error
    return data || []
  } catch (error) {
    console.error("Error fetching user schedule:", error)
    return []
  }
}

// Create or update staff schedule
export async function createStaffSchedule(
  schedule: Omit<StaffSchedule, "id" | "created_at" | "updated_at">,
): Promise<StaffSchedule | null> {
  try {
    const supabase = createClient()

    // Check if schedule already exists for this user/location/day
    const { data: existing } = await supabase
      .from("staff_schedules")
      .select("id")
      .eq("user_id", schedule.user_id)
      .eq("location_id", schedule.location_id)
      .eq("day_of_week", schedule.day_of_week)
      .single()

    if (existing) {
      // Update existing schedule
      const { data, error } = await supabase
        .from("staff_schedules")
        .update({
          start_time: schedule.start_time,
          end_time: schedule.end_time,
          is_available: schedule.is_available,
          break_start: schedule.break_start,
          break_end: schedule.break_end,
          notes: schedule.notes,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select()
        .single()

      if (error) throw error
      return data
    } else {
      // Create new schedule
      const { data, error } = await supabase
        .from("staff_schedules")
        .insert({
          ...schedule,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error
      return data
    }
  } catch (error) {
    console.error("Error creating/updating staff schedule:", error)
    return null
  }
}

// Delete staff schedule
export async function deleteStaffSchedule(scheduleId: string): Promise<boolean> {
  try {
    const supabase = createClient()

    const { error } = await supabase.from("staff_schedules").delete().eq("id", scheduleId)

    if (error) throw error
    return true
  } catch (error) {
    console.error("Error deleting staff schedule:", error)
    return false
  }
}

// Check if staff member is available at specific time
export async function isStaffAvailable(
  userId: string,
  locationId: string,
  date: string,
  startTime: string,
  endTime: string,
): Promise<boolean> {
  try {
    const supabase = createClient()
    const dayOfWeek = new Date(date).getDay()

    // Check if staff has a schedule for this day
    const { data: schedule } = await supabase
      .from("staff_schedules")
      .select("*")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .eq("day_of_week", dayOfWeek)
      .eq("is_available", true)
      .single()

    if (!schedule) return false

    // Check if requested time is within scheduled hours
    if (startTime < schedule.start_time || endTime > schedule.end_time) {
      return false
    }

    // Check if requested time conflicts with break time
    if (schedule.break_start && schedule.break_end) {
      if (!(endTime <= schedule.break_start || startTime >= schedule.break_end)) {
        return false
      }
    }

    // Check for existing appointments (if appointments table exists)
    const { data: appointments } = await supabase
      .from("appointments")
      .select("id")
      .eq("staff_user_id", userId)
      .eq("appointment_date", date)
      .eq("status", "confirmed")
      .or(
        `and(start_time.lte.${startTime},end_time.gt.${startTime}),and(start_time.lt.${endTime},end_time.gte.${endTime}),and(start_time.gte.${startTime},end_time.lte.${endTime})`,
      )

    return !appointments || appointments.length === 0
  } catch (error) {
    console.error("Error checking staff availability:", error)
    return false
  }
}

// Get available time slots for staff member on a specific date
export async function getStaffAvailableSlots(
  userId: string,
  locationId: string,
  date: string,
  treatmentDuration = 60,
): Promise<TimeSlot[]> {
  try {
    const supabase = createClient()
    const dayOfWeek = new Date(date).getDay()

    // Get staff schedule for the day
    const { data: schedule } = await supabase
      .from("staff_schedules")
      .select("*")
      .eq("user_id", userId)
      .eq("location_id", locationId)
      .eq("day_of_week", dayOfWeek)
      .eq("is_available", true)
      .single()

    if (!schedule) return []

    // Get existing appointments
    const { data: appointments } = await supabase
      .from("appointments")
      .select("start_time, end_time")
      .eq("staff_user_id", userId)
      .eq("appointment_date", date)
      .eq("status", "confirmed")
      .order("start_time")

    // Generate available slots
    const slots: TimeSlot[] = []
    const startMinutes = timeToMinutes(schedule.start_time)
    const endMinutes = timeToMinutes(schedule.end_time)
    const breakStartMinutes = schedule.break_start ? timeToMinutes(schedule.break_start) : null
    const breakEndMinutes = schedule.break_end ? timeToMinutes(schedule.break_end) : null

    // Create blocked periods (appointments + break)
    const blockedPeriods: { start: number; end: number }[] = []

    if (appointments) {
      appointments.forEach((apt) => {
        blockedPeriods.push({
          start: timeToMinutes(apt.start_time),
          end: timeToMinutes(apt.end_time),
        })
      })
    }

    if (breakStartMinutes && breakEndMinutes) {
      blockedPeriods.push({
        start: breakStartMinutes,
        end: breakEndMinutes,
      })
    }

    // Sort blocked periods
    blockedPeriods.sort((a, b) => a.start - b.start)

    // Generate available slots
    let currentTime = startMinutes

    for (const blocked of blockedPeriods) {
      // Add slots before this blocked period
      while (currentTime + treatmentDuration <= blocked.start) {
        slots.push({
          start_time: minutesToTime(currentTime),
          end_time: minutesToTime(currentTime + treatmentDuration),
          duration_minutes: treatmentDuration,
        })
        currentTime += 15 // 15-minute intervals
      }
      currentTime = Math.max(currentTime, blocked.end)
    }

    // Add remaining slots after last blocked period
    while (currentTime + treatmentDuration <= endMinutes) {
      slots.push({
        start_time: minutesToTime(currentTime),
        end_time: minutesToTime(currentTime + treatmentDuration),
        duration_minutes: treatmentDuration,
      })
      currentTime += 15
    }

    return slots
  } catch (error) {
    console.error("Error getting staff available slots:", error)
    return []
  }
}

// Utility functions
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:00`
}

// Get staff coverage for a location on a specific date
export async function getLocationStaffCoverage(
  locationId: string,
  date: string,
): Promise<{
  dayOfWeek: number
  locationHours: LocationHours | null
  staffSchedules: StaffSchedule[]
  coverage: {
    hour: number
    staffCount: number
    staffMembers: string[]
  }[]
}> {
  try {
    const dayOfWeek = new Date(date).getDay()

    // Get location hours for this day
    const locationHours = await getLocationHours(locationId)
    const dayHours = locationHours.find((h) => h.day_of_week === dayOfWeek)

    // Get staff schedules for this day
    const allSchedules = await getStaffSchedules(locationId)
    const daySchedules = allSchedules.filter((s) => s.day_of_week === dayOfWeek)

    // Calculate hourly coverage
    const coverage: { hour: number; staffCount: number; staffMembers: string[] }[] = []

    if (dayHours && !dayHours.is_closed) {
      const openHour = Number.parseInt(dayHours.open_time.split(":")[0])
      const closeHour = Number.parseInt(dayHours.close_time.split(":")[0])

      for (let hour = openHour; hour < closeHour; hour++) {
        const staffAtHour = daySchedules.filter((schedule) => {
          const scheduleStart = Number.parseInt(schedule.start_time.split(":")[0])
          const scheduleEnd = Number.parseInt(schedule.end_time.split(":")[0])
          return hour >= scheduleStart && hour < scheduleEnd
        })

        coverage.push({
          hour,
          staffCount: staffAtHour.length,
          staffMembers: staffAtHour.map((s) => s.user?.full_name || "Unknown"),
        })
      }
    }

    return {
      dayOfWeek,
      locationHours: dayHours || null,
      staffSchedules: daySchedules,
      coverage,
    }
  } catch (error) {
    console.error("Error getting location staff coverage:", error)
    return {
      dayOfWeek: new Date(date).getDay(),
      locationHours: null,
      staffSchedules: [],
      coverage: [],
    }
  }
}

// Validate staff schedule against location hours
export async function validateStaffSchedule(
  locationId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
): Promise<{ isValid: boolean; errors: string[] }> {
  const errors: string[] = []

  try {
    // Get location hours for this day
    const locationHours = await getLocationHours(locationId)
    const dayHours = locationHours.find((h) => h.day_of_week === dayOfWeek)

    if (!dayHours) {
      errors.push("Location hours not configured for this day")
      return { isValid: false, errors }
    }

    if (dayHours.is_closed) {
      errors.push("Location is closed on this day")
      return { isValid: false, errors }
    }

    // Check if staff schedule is within location hours
    if (startTime < dayHours.open_time) {
      errors.push(`Staff start time (${startTime}) is before location opens (${dayHours.open_time})`)
    }

    if (endTime > dayHours.close_time) {
      errors.push(`Staff end time (${endTime}) is after location closes (${dayHours.close_time})`)
    }

    // Check if start time is before end time
    if (startTime >= endTime) {
      errors.push("Start time must be before end time")
    }

    return { isValid: errors.length === 0, errors }
  } catch (error) {
    console.error("Error validating staff schedule:", error)
    return { isValid: false, errors: ["Error validating schedule"] }
  }
}
