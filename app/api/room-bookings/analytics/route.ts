import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"

const supabase = createServiceRoleClient()

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")
    const roomId = searchParams.get("room_id")

    // Build base query
    let query = supabase.from("room_bookings").select(`
        *,
        rooms(id, name, room_type, capacity),
        client_profiles(id, first_name, last_name, full_name, email)
      `)

    if (startDate) {
      query = query.gte("start_time", startDate)
    }

    if (endDate) {
      query = query.lte("end_time", endDate)
    }

    if (roomId && roomId !== "all") {
      query = query.eq("room_id", roomId)
    }

    const { data: bookings, error } = await query

    if (error) {
      console.error("Error fetching bookings for analytics:", error)
      return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 })
    }

    // Calculate analytics
    const totalBookings = bookings?.length || 0
    const confirmedBookings = bookings?.filter((b) => b.status === "confirmed").length || 0
    const cancelledBookings = bookings?.filter((b) => b.status === "cancelled").length || 0
    const completedBookings = bookings?.filter((b) => b.status === "completed").length || 0

    // Calculate utilization rate (simplified - based on confirmed + completed vs total)
    const utilizationRate = totalBookings > 0 ? ((confirmedBookings + completedBookings) / totalBookings) * 100 : 0

    // Calculate average booking duration
    const totalDuration =
      bookings?.reduce((sum, booking) => {
        const start = new Date(booking.start_time)
        const end = new Date(booking.end_time)
        return sum + (end.getTime() - start.getTime())
      }, 0) || 0
    const averageBookingDuration = totalBookings > 0 ? Math.round(totalDuration / totalBookings / (1000 * 60)) : 0

    // Peak hours analysis
    const hourCounts: { [key: number]: number } = {}
    bookings?.forEach((booking) => {
      const hour = new Date(booking.start_time).getHours()
      hourCounts[hour] = (hourCounts[hour] || 0) + 1
    })

    const peakHours = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      count: hourCounts[hour] || 0,
    }))

    // Room utilization
    const roomCounts: { [key: string]: number } = {}
    bookings?.forEach((booking) => {
      if (booking.rooms) {
        const roomName = booking.rooms.name
        roomCounts[roomName] = (roomCounts[roomName] || 0) + 1
      }
    })

    const roomUtilization = Object.entries(roomCounts).map(([room, bookings]) => ({
      room,
      bookings,
      utilization: totalBookings > 0 ? Math.round((bookings / totalBookings) * 100) : 0,
    }))

    // Booking trends (daily)
    const dateCounts: { [key: string]: number } = {}
    bookings?.forEach((booking) => {
      const date = new Date(booking.start_time).toISOString().split("T")[0]
      dateCounts[date] = (dateCounts[date] || 0) + 1
    })

    const bookingTrends = Object.entries(dateCounts)
      .map(([date, bookings]) => ({
        date,
        bookings,
        revenue: bookings * 100, // Simplified revenue calculation
      }))
      .sort((a, b) => a.date.localeCompare(b.date))

    // Status distribution
    const statusCounts: { [key: string]: number } = {}
    bookings?.forEach((booking) => {
      statusCounts[booking.status] = (statusCounts[booking.status] || 0) + 1
    })

    const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
      percentage: totalBookings > 0 ? Math.round((count / totalBookings) * 100) : 0,
    }))

    // Client activity
    const clientCounts: { [key: string]: { count: number; lastVisit: string; name: string } } = {}
    bookings?.forEach((booking) => {
      if (booking.client_profiles) {
        const clientId = booking.client_profiles.id
        const clientName = booking.client_profiles.full_name
        const bookingDate = booking.start_time

        if (!clientCounts[clientId]) {
          clientCounts[clientId] = { count: 0, lastVisit: bookingDate, name: clientName }
        }

        clientCounts[clientId].count += 1
        if (new Date(bookingDate) > new Date(clientCounts[clientId].lastVisit)) {
          clientCounts[clientId].lastVisit = bookingDate
        }
      }
    })

    const clientActivity = Object.entries(clientCounts)
      .map(([clientId, data]) => ({
        client: data.name,
        bookings: data.count,
        lastVisit: data.lastVisit,
      }))
      .sort((a, b) => b.bookings - a.bookings)

    const analytics = {
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      completedBookings,
      utilizationRate,
      averageBookingDuration,
      peakHours,
      roomUtilization,
      bookingTrends,
      statusDistribution,
      clientActivity,
    }

    return NextResponse.json({ analytics })
  } catch (error) {
    console.error("Error in analytics API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
