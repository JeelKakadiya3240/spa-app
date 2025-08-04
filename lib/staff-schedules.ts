import { prisma } from "./prisma"

export interface StaffScheduleData {
  location_id: string
  staff_id: string
  room_id: string
  day_of_week: number
  start_time: string
  end_time: string
  start_date?: string | null
  end_date?: string | null
  is_active?: boolean
}

export async function getStaffSchedulesByLocation(locationId: string) {
  try {
    const schedules = await prisma.staffSchedule.findMany({
      where: {
        location_id: locationId,
        is_active: true,
      },
      include: {
        staff: {
          select: {
            id: true,
            full_name: true,
            email: true,
            role: true,
          },
        },
        room: {
          select: {
            id: true,
            name: true,
            room_type: true,
            capacity: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: [{ day_of_week: "asc" }, { start_time: "asc" }],
    })

    return schedules
  } catch (error) {
    console.error("Error fetching staff schedules:", error)
    throw new Error("Failed to fetch staff schedules")
  }
}

export async function createStaffSchedule(data: StaffScheduleData) {
  try {
    // Check for conflicts
    const existingSchedule = await prisma.staffSchedule.findFirst({
      where: {
        staff_id: data.staff_id,
        day_of_week: data.day_of_week,
        is_active: true,
        OR: [
          {
            AND: [{ start_time: { lte: data.start_time } }, { end_time: { gt: data.start_time } }],
          },
          {
            AND: [{ start_time: { lt: data.end_time } }, { end_time: { gte: data.end_time } }],
          },
          {
            AND: [{ start_time: { gte: data.start_time } }, { end_time: { lte: data.end_time } }],
          },
        ],
      },
    })

    if (existingSchedule) {
      throw new Error("Staff member already has a conflicting schedule for this time slot")
    }

    const schedule = await prisma.staffSchedule.create({
      data: {
        location_id: data.location_id,
        staff_id: data.staff_id,
        room_id: data.room_id,
        day_of_week: data.day_of_week,
        start_time: data.start_time,
        end_time: data.end_time,
        start_date: data.start_date ? new Date(data.start_date) : null,
        end_date: data.end_date ? new Date(data.end_date) : null,
        is_active: data.is_active ?? true,
      },
      include: {
        staff: true,
        room: true,
        location: true,
      },
    })

    return schedule
  } catch (error) {
    console.error("Error creating staff schedule:", error)
    throw error
  }
}

export async function updateStaffSchedule(scheduleId: string, data: Partial<StaffScheduleData>) {
  try {
    const schedule = await prisma.staffSchedule.update({
      where: { id: scheduleId },
      data: {
        ...data,
        start_date: data.start_date ? new Date(data.start_date) : undefined,
        end_date: data.end_date ? new Date(data.end_date) : undefined,
      },
      include: {
        staff: true,
        room: true,
        location: true,
      },
    })

    return schedule
  } catch (error) {
    console.error("Error updating staff schedule:", error)
    throw new Error("Failed to update staff schedule")
  }
}

export async function deleteStaffSchedule(scheduleId: string) {
  try {
    await prisma.staffSchedule.delete({
      where: { id: scheduleId },
    })
  } catch (error) {
    console.error("Error deleting staff schedule:", error)
    throw new Error("Failed to delete staff schedule")
  }
}

export async function getStaffWorkloadByLocation(locationId: string) {
  try {
    const schedules = await prisma.staffSchedule.findMany({
      where: {
        location_id: locationId,
        is_active: true,
      },
      include: {
        staff: {
          select: {
            id: true,
            full_name: true,
            email: true,
          },
        },
        room: {
          select: {
            id: true,
            name: true,
            room_type: true,
          },
        },
      },
    })

    // Group by staff and calculate workload
    const workloadMap = new Map()

    schedules.forEach((schedule) => {
      const staffId = schedule.staff_id
      const startTime = new Date(`2000-01-01T${schedule.start_time}`)
      const endTime = new Date(`2000-01-01T${schedule.end_time}`)
      const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60)

      if (!workloadMap.has(staffId)) {
        workloadMap.set(staffId, {
          staff_id: staffId,
          staff_name: schedule.staff.full_name,
          total_hours: 0,
          room_count: new Set(),
          schedules: [],
        })
      }

      const workload = workloadMap.get(staffId)
      workload.total_hours += hours
      workload.room_count.add(schedule.room_id)
      workload.schedules.push(schedule)
    })

    // Convert to array and format
    const workloads = Array.from(workloadMap.values()).map((workload) => ({
      ...workload,
      room_count: workload.room_count.size,
    }))

    return workloads
  } catch (error) {
    console.error("Error fetching staff workload:", error)
    throw new Error("Failed to fetch staff workload")
  }
}

export async function getRoomStaffForDateTime(roomId: string, dateTime: Date) {
  try {
    const dayOfWeek = dateTime.getDay()
    const timeString = dateTime.toTimeString().slice(0, 5) // HH:MM format

    const schedule = await prisma.staffSchedule.findFirst({
      where: {
        room_id: roomId,
        day_of_week: dayOfWeek,
        start_time: { lte: timeString },
        end_time: { gt: timeString },
        is_active: true,
        OR: [
          {
            AND: [{ start_date: null }, { end_date: null }],
          },
          {
            AND: [{ start_date: { lte: dateTime } }, { end_date: { gte: dateTime } }],
          },
          {
            AND: [{ start_date: { lte: dateTime } }, { end_date: null }],
          },
          {
            AND: [{ start_date: null }, { end_date: { gte: dateTime } }],
          },
        ],
      },
      include: {
        staff: {
          select: {
            id: true,
            full_name: true,
            email: true,
          },
        },
      },
    })

    return schedule?.staff_id || null
  } catch (error) {
    console.error("Error getting room staff for datetime:", error)
    throw new Error("Failed to get room staff assignment")
  }
}
