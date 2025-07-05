"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  Clock,
  MapPin,
  Activity,
  AlertCircle,
  CheckCircle,
  Plus,
  ArrowRight,
  BarChart3,
  PieChart,
  Filter,
  Download,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { getCurrentUserWithProfile } from "@/lib/user"

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [currentLocation, setCurrentLocation] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    try {
      const result = await getCurrentUserWithProfile()
      if (result && result.profile) {
        setUser(result.profile)
        setCurrentLocation(result.currentLocation)
      }
    } catch (error) {
      console.error("Error loading user data:", error)
    } finally {
      setLoading(false)
    }
  }

  // Sample data - replace with real API calls
  const todayStats = {
    appointments: 12,
    revenue: 2450,
    newClients: 3,
    completionRate: 92,
  }

  const recentAppointments = [
    {
      id: 1,
      client: "Sarah Johnson",
      treatment: "Facial Treatment",
      time: "10:00 AM",
      status: "confirmed",
      duration: "60 min",
    },
    {
      id: 2,
      client: "Michael Brown",
      treatment: "Consultation",
      time: "11:30 AM",
      status: "in-progress",
      duration: "30 min",
    },
    {
      id: 3,
      client: "Emma Davis",
      treatment: "Laser Treatment",
      time: "2:00 PM",
      status: "pending",
      duration: "45 min",
    },
    {
      id: 4,
      client: "James Wilson",
      treatment: "Chemical Peel",
      time: "3:30 PM",
      status: "confirmed",
      duration: "90 min",
    },
  ]

  const recentActivity = [
    {
      id: 1,
      type: "appointment",
      message: "New appointment scheduled with Sarah Johnson",
      time: "2 minutes ago",
      icon: Calendar,
    },
    {
      id: 2,
      type: "client",
      message: "Michael Brown completed treatment",
      time: "15 minutes ago",
      icon: CheckCircle,
    },
    {
      id: 3,
      type: "payment",
      message: "Payment received from Emma Davis - $200",
      time: "1 hour ago",
      icon: DollarSign,
    },
    {
      id: 4,
      type: "alert",
      message: "Low inventory alert: LED masks",
      time: "2 hours ago",
      icon: AlertCircle,
    },
  ]

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <Badge className="text-xs bg-green-100 text-green-800 border-green-200">Confirmed</Badge>
      case "pending":
        return <Badge className="text-xs bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>
      case "in-progress":
        return <Badge className="text-xs bg-blue-100 text-blue-800 border-blue-200">In Progress</Badge>
      case "completed":
        return <Badge className="text-xs bg-gray-100 text-gray-800 border-gray-200">Completed</Badge>
      default:
        return (
          <Badge variant="secondary" className="text-xs">
            {status}
          </Badge>
        )
    }
  }

  if (loading) {
    return (
      <DashboardLayout currentPath="/dashboard">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPath="/dashboard">
      <div className="space-y-4 md:space-y-6 lg:space-y-8">
        {/* Welcome Header */}
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-gray-900 md:text-2xl lg:text-3xl">
            Welcome back{user?.first_name ? `, ${user.first_name}` : ""}!
          </h1>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
            <p className="text-sm text-gray-600 md:text-base">
              Here's what's happening at {currentLocation?.name || "your location"} today
            </p>
            {currentLocation && (
              <div className="flex items-center gap-1 text-xs text-gray-500 md:text-sm">
                <MapPin className="h-3 w-3 md:h-4 md:w-4" />
                <span>{currentLocation.city}</span>
              </div>
            )}
          </div>
        </div>

        {/* Key Metrics - Responsive Grid */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 lg:gap-6">
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Today's Appointments</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl lg:text-3xl">{todayStats.appointments}</p>
                </div>
                <div className="p-2 bg-blue-100 rounded-lg md:p-3">
                  <Calendar className="h-4 w-4 text-blue-600 md:h-5 md:w-5 lg:h-6 lg:w-6" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-green-600 md:text-sm">
                <TrendingUp className="h-3 w-3" />
                <span>+12% from yesterday</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Revenue</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl lg:text-3xl">
                    ${todayStats.revenue.toLocaleString()}
                  </p>
                </div>
                <div className="p-2 bg-green-100 rounded-lg md:p-3">
                  <DollarSign className="h-4 w-4 text-green-600 md:h-5 md:w-5 lg:h-6 lg:w-6" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-green-600 md:text-sm">
                <TrendingUp className="h-3 w-3" />
                <span>+8% from yesterday</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">New Clients</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl lg:text-3xl">{todayStats.newClients}</p>
                </div>
                <div className="p-2 bg-purple-100 rounded-lg md:p-3">
                  <Users className="h-4 w-4 text-purple-600 md:h-5 md:w-5 lg:h-6 lg:w-6" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-green-600 md:text-sm">
                <TrendingUp className="h-3 w-3" />
                <span>+25% from yesterday</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Completion Rate</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl lg:text-3xl">
                    {todayStats.completionRate}%
                  </p>
                </div>
                <div className="p-2 bg-orange-100 rounded-lg md:p-3">
                  <Activity className="h-4 w-4 text-orange-600 md:h-5 md:w-5 lg:h-6 lg:w-6" />
                </div>
              </div>
              <div className="mt-2">
                <Progress value={todayStats.completionRate} className="h-1.5 md:h-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions - Mobile Optimized */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base md:text-lg">Quick Actions</CardTitle>
            <CardDescription className="text-sm">Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
              <Button
                variant="outline"
                className="h-auto p-4 flex-col gap-2 touch-target hover:bg-blue-50 hover:border-blue-200 bg-transparent"
              >
                <Plus className="h-5 w-5 text-blue-600" />
                <span className="text-xs font-medium">New Appointment</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto p-4 flex-col gap-2 touch-target hover:bg-green-50 hover:border-green-200 bg-transparent"
              >
                <Users className="h-5 w-5 text-green-600" />
                <span className="text-xs font-medium">Add Client</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto p-4 flex-col gap-2 touch-target hover:bg-purple-50 hover:border-purple-200 bg-transparent"
              >
                <Calendar className="h-5 w-5 text-purple-600" />
                <span className="text-xs font-medium">View Schedule</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto p-4 flex-col gap-2 touch-target hover:bg-orange-50 hover:border-orange-200 bg-transparent"
              >
                <BarChart3 className="h-5 w-5 text-orange-600" />
                <span className="text-xs font-medium">Reports</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto p-4 flex-col gap-2 touch-target hover:bg-indigo-50 hover:border-indigo-200 bg-transparent"
              >
                <PieChart className="h-5 w-5 text-indigo-600" />
                <span className="text-xs font-medium">Analytics</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto p-4 flex-col gap-2 touch-target hover:bg-gray-50 hover:border-gray-200 bg-transparent"
              >
                <Download className="h-5 w-5 text-gray-600" />
                <span className="text-xs font-medium">Export</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Grid - Responsive Layout */}
        <div className="grid gap-4 md:gap-6 lg:grid-cols-3 lg:gap-8">
          {/* Today's Schedule - Takes full width on mobile, 2/3 on desktop */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base md:text-lg">Today's Schedule</CardTitle>
                  <CardDescription className="text-sm">Upcoming appointments</CardDescription>
                </div>
                <Button variant="outline" size="sm" className="touch-target bg-transparent">
                  <ArrowRight className="h-4 w-4" />
                  <span className="hidden md:inline ml-2">View All</span>
                </Button>
              </CardHeader>
              <CardContent>
                {/* Mobile Timeline Layout */}
                <div className="space-y-3 md:hidden">
                  {recentAppointments.map((appointment) => (
                    <div key={appointment.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-shrink-0">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-medium text-sm truncate">{appointment.client}</p>
                          {getStatusBadge(appointment.status)}
                        </div>
                        <p className="text-xs text-gray-600">{appointment.treatment}</p>
                        <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />
                          <span>{appointment.time}</span>
                          <span>•</span>
                          <span>{appointment.duration}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden md:block">
                  <div className="space-y-3">
                    {recentAppointments.map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2 text-sm font-medium min-w-[80px]">
                            <Clock className="h-4 w-4 text-gray-400" />
                            {appointment.time}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{appointment.client}</p>
                            <p className="text-xs text-gray-600">
                              {appointment.treatment} • {appointment.duration}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getStatusBadge(appointment.status)}
                          <Button variant="ghost" size="sm" className="touch-target">
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {recentAppointments.length === 0 && (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No appointments scheduled</p>
                    <p className="text-sm text-gray-400 mt-1">Your schedule is clear for today</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Activity Feed - Sidebar on desktop, full width on mobile */}
          <div>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base md:text-lg">Recent Activity</CardTitle>
                <CardDescription className="text-sm">Latest updates and notifications</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentActivity.map((activity) => {
                    const Icon = activity.icon
                    return (
                      <div
                        key={activity.id}
                        className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors"
                      >
                        <div className="flex-shrink-0 p-1.5 bg-gray-100 rounded-lg">
                          <Icon className="h-3 w-3 text-gray-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-gray-900 leading-relaxed">{activity.message}</p>
                          <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <Button variant="outline" size="sm" className="w-full mt-4 touch-target bg-transparent">
                  View All Activity
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Performance Overview - Full Width */}
        <Card>
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-base md:text-lg">Performance Overview</CardTitle>
              <CardDescription className="text-sm">Weekly performance metrics</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="touch-target bg-transparent">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
              <Button variant="outline" size="sm" className="touch-target bg-transparent">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">156</p>
                <p className="text-xs text-blue-700 mt-1">Total Appointments</p>
                <p className="text-xs text-green-600 mt-1">+12%</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">$12.4K</p>
                <p className="text-xs text-green-700 mt-1">Revenue</p>
                <p className="text-xs text-green-600 mt-1">+8%</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <p className="text-2xl font-bold text-purple-600">23</p>
                <p className="text-xs text-purple-700 mt-1">New Clients</p>
                <p className="text-xs text-green-600 mt-1">+15%</p>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <p className="text-2xl font-bold text-orange-600">94%</p>
                <p className="text-xs text-orange-700 mt-1">Satisfaction</p>
                <p className="text-xs text-green-600 mt-1">+2%</p>
              </div>
              <div className="text-center p-4 bg-indigo-50 rounded-lg">
                <p className="text-2xl font-bold text-indigo-600">87%</p>
                <p className="text-xs text-indigo-700 mt-1">Retention Rate</p>
                <p className="text-xs text-green-600 mt-1">+5%</p>
              </div>
              <div className="text-center p-4 bg-pink-50 rounded-lg">
                <p className="text-2xl font-bold text-pink-600">4.8</p>
                <p className="text-xs text-pink-700 mt-1">Avg Rating</p>
                <p className="text-xs text-green-600 mt-1">+0.2</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
