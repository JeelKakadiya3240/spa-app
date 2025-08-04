import { prisma } from "./prisma"

export interface StaffSchedule {
  id: string
  location_id: string
  staff_id: string
  room_id: string
  day_of_week: number
  start_time: string
  end_time: string
  start_date?: string
  end_date?: string
  is_active: boolean
  created_at: string
  updated_at: string
  staff?: {
    id: string
    full_name: string
    email: string
  }
  room?: {
    id: string
    name: string
    room_type: string
  }
  location?: {
    id: string
    name: string
  }
}

export interface StaffWorkload {
  staff_id: string
  staff_name: string
  total_hours: number
  room_count: number
  schedules: StaffSchedule[]
}

export async function getStaffSchedulesByLocation(locationId: string): Promise<StaffSchedule[]> {
  const schedules = await prisma.$queryRaw<StaffSchedule[]>`
    SELECT 
      ss.*,
      u.full_name as staff_name,
      u.email as staff_email,
      r.name as room_name,
      r.room_type,
      l.name as location_name
    FROM staff_room_schedules ss
    JOIN users u ON ss.staff_id = u.id
    JOIN rooms r ON ss.room_id = r.id
    JOIN locations l ON ss.location_id = l.id
    WHERE ss.location_id = ${locationId}
      AND ss.is_active = true
    ORDER BY ss.day_of_week, ss.start_time
  `

  return schedules.map((schedule) => ({
    ...schedule,
    staff: {
      id: schedule.staff_id,
      full_name: schedule.staff_name || "",
      email: schedule.staff_email || "",
    },
    room: {
      id: schedule.room_id,
      name: schedule.room_name || "",
      room_type: schedule.room_type || "",
    },
    location: {
      id: schedule.location_id,
      name: schedule.location_name || "",
    },
  }))
}

export async function createStaffSchedule(
  schedule: Omit<StaffSchedule, "id" | "created_at" | "updated_at">,
): Promise<StaffSchedule> {
  const result = await prisma.$queryRaw<StaffSchedule[]>`
    INSERT INTO staff_room_schedules (
      location_id, staff_id, room_id, day_of_week, 
      start_time, end_time, start_date, end_date, is_active
    ) VALUES (
      ${schedule.location_id}, ${schedule.staff_id}, ${schedule.room_id}, 
      ${schedule.day_of_week}, ${schedule.start_time}, ${schedule.end_time},
      ${schedule.start_date || null}, ${schedule.end_date || null}, ${schedule.is_active}
    )
    RETURNING *
  `

  return result[0]
}

export async function updateStaffSchedule(id: string, updates: Partial<StaffSchedule>): Promise<StaffSchedule> {
  const setClause = Object.entries(updates)
    .filter(([key, value]) => value !== undefined && key !== "id")
    .map(([key, value]) => `${key} = ${typeof value === "string" ? `'${value}'` : value}`)
    .join(", ")

  const result = await prisma.$queryRaw<StaffSchedule[]>`
    UPDATE staff_room_schedules 
    SET ${prisma.$queryRawUnsafe(setClause)}, updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `

  return result[0]
}

export async function deleteStaffSchedule(id: string): Promise<void> {
  await prisma.$queryRaw`
    UPDATE staff_room_schedules 
    SET is_active = false, updated_at = NOW()
    WHERE id = ${id}
  `
}

export async function getStaffWorkloadByLocation(locationId: string): Promise<StaffWorkload[]> {
  const workloads = await prisma.$queryRaw<any[]>`
    SELECT 
      u.id as staff_id,
      u.full_name as staff_name,
      COUNT(DISTINCT ss.room_id) as room_count,
      SUM(
        EXTRACT(EPOCH FROM (ss.end_time::time - ss.start_time::time)) / 3600
      ) as total_hours
    FROM staff_room_schedules ss
    JOIN users u ON ss.staff_id = u.id
    WHERE ss.location_id = ${locationId}
      AND ss.is_active = true
    GROUP BY u.id, u.full_name
    ORDER BY total_hours DESC
  `

  const workloadDetails = await Promise.all(
    workloads.map(async (workload) => {
      const schedules = await getStaffSchedulesByLocation(locationId)
      return {
        staff_id: workload.staff_id,
        staff_name: workload.staff_name,
        total_hours: Number.parseFloat(workload.total_hours) || 0,
        room_count: Number.parseInt(workload.room_count) || 0,
        schedules: schedules.filter((s) => s.staff_id === workload.staff_id),
      }
    }),
  )

  return workloadDetails
}

export async function checkStaffAvailability(
  staffId: string,
  roomId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  excludeScheduleId?: string,
): Promise<boolean> {
  const conflicts = await prisma.$queryRaw<any[]>`
    SELECT id FROM staff_room_schedules
    WHERE staff_id = ${staffId}
      AND day_of_week = ${dayOfWeek}
      AND is_active = true
      AND (
        (start_time <= ${startTime} AND end_time > ${startTime}) OR
        (start_time < ${endTime} AND end_time >= ${endTime}) OR
        (start_time >= ${startTime} AND end_time <= ${endTime})
      )
      ${excludeScheduleId ? prisma.$queryRawUnsafe(`AND id != '${excludeScheduleId}'`) : prisma.$queryRawUnsafe("")}
  `

  return conflicts.length === 0
}

export async function getRoomStaffForDateTime(roomId: string, dateTime: Date): Promise<string | null> {
  const dayOfWeek = dateTime.getDay()
  const timeString = dateTime.toTimeString().slice(0, 8)

  const result = await prisma.$queryRaw<any[]>`
    SELECT staff_id FROM staff_room_schedules
    WHERE room_id = ${roomId}
      AND day_of_week = ${dayOfWeek}
      AND start_time <= ${timeString}
      AND end_time > ${timeString}
      AND is_active = true
      AND (start_date IS NULL OR start_date <= ${dateTime.toISOString().split("T")[0]})
      AND (end_date IS NULL OR end_date >= ${dateTime.toISOString().split("T")[0]})
    LIMIT 1
  `

  return result.length > 0 ? result[0].staff_id : null
}
