import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("start_date") || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    const endDate = searchParams.get("end_date") || new Date().toISOString()
    const roomId = searchParams.get("room_id")

    // Base query filters
    let baseFilter = `start_time.gte.${startDate},start_time.lte.${endDate}`
    if (roomId && roomId !== "all") {
      baseFilter += `,room_id.eq.${roomId}`
    }

    // Get total bookings with status breakdown
    const { data: allBookings, error: bookingsError } = await supabase.from("room_bookings").select("*").or(baseFilter)

    if (bookingsError) {
      console.error("Error fetching bookings:", bookingsError)
      return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 })
    }

    const totalBookings = allBookings?.length || 0
    const completedBookings = allBookings?.filter((b) => b.status === "completed").length || 0
    const cancelledBookings = allBookings?.filter((b) => b.status === "cancelled").length || 0

    // Calculate utilization rate (simplified - based on completed vs total)
    const utilizationRate = totalBookings > 0 ? (completedBookings / totalBookings) * 100 : 0

    // Calculate average booking duration
    const totalDuration =
      allBookings?.reduce((sum, booking) => {
        const start = new Date(booking.start_time)
        const end = new Date(booking.end_time)
        return sum + (end.getTime() - start.getTime()) / (1000 * 60) // minutes
      }, 0) || 0
    const averageBookingDuration = totalBookings > 0 ? Math.round(totalDuration / totalBookings) : 0

    // Calculate total revenue (simplified - assuming $100 per completed booking)
    const totalRevenue = completedBookings * 100

    // Daily bookings trend
    const dailyBookings = []
    const startDateObj = new Date(startDate)
    const endDateObj = new Date(endDate)
    const currentDate = new Date(startDateObj)

    while (currentDate <= endDateObj) {
      const dayStart = new Date(currentDate)
      dayStart.setHours(0, 0, 0, 0)
      const dayEnd = new Date(currentDate)
      dayEnd.setHours(23, 59, 59, 999)

      const dayBookings =
        allBookings?.filter((b) => {
          const bookingDate = new Date(b.start_time)
          return bookingDate >= dayStart && bookingDate <= dayEnd
        }).length || 0

      dailyBookings.push({
        date: currentDate.toISOString().split("T")[0],
        bookings: dayBookings,
        revenue: dayBookings * 100, // Simplified revenue calculation
      })

      currentDate.setDate(currentDate.getDate() + 1)
    }

    // Room utilization (get room names from bookings)
    const roomBookingCounts = {}
    allBookings?.forEach((booking) => {
      const roomName = `Room ${booking.room_id?.slice(-4) || "Unknown"}`
      roomBookingCounts[roomName] = (roomBookingCounts[roomName] || 0) + 1
    })

    const roomUtilization = Object.entries(roomBookingCounts).map(([room_name, bookings]) => ({
      room_name,
      bookings: bookings as number,
      utilization: totalBookings > 0 ? ((bookings as number) / totalBookings) * 100 : 0,
    }))

    // Status distribution
    const statusCounts = {}
    allBookings?.forEach((booking) => {
      statusCounts[booking.status] = (statusCounts[booking.status] || 0) + 1
    })

    const statusDistribution = Object.entries(statusCounts).map(([status, count], index) => ({
      status: status.charAt(0).toUpperCase() + status.slice(1),
      count: count as number,
      color: ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"][index % 5],
    }))

    // Peak hours analysis
    const hourCounts = {}
    allBookings?.forEach((booking) => {
      const hour = new Date(booking.start_time).getHours()
      const hourKey = `${hour}:00`
      hourCounts[hourKey] = (hourCounts[hourKey] || 0) + 1
    })

    const peakHours = Object.entries(hourCounts)
      .map(([hour, bookings]) => ({ hour, bookings: bookings as number }))
      .sort((a, b) => Number.parseInt(a.hour) - Number.parseInt(b.hour))

    // Top clients (simplified - using client_id)
    const clientBookingCounts = {}
    allBookings?.forEach((booking) => {
      if (booking.client_id) {
        const clientKey = `Client ${booking.client_id.slice(-4)}`
        clientBookingCounts[clientKey] = (clientBookingCounts[clientKey] || 0) + 1
      }
    })

    const topClients = Object.entries(clientBookingCounts)
      .map(([client_name, bookings]) => ({
        client_name,
        bookings: bookings as number,
        revenue: (bookings as number) * 100, // Simplified revenue
      }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5)

    const analytics = {
      totalBookings,
      completedBookings,
      cancelledBookings,
      utilizationRate,
      averageBookingDuration,
      totalRevenue,
      dailyBookings,
      roomUtilization,
      statusDistribution,
      peakHours,
      topClients,
    }

    return NextResponse.json(analytics)
  } catch (error) {
    console.error("Analytics API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
