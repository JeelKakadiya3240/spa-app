"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  DollarSign,
  Clock,
  UserCheck,
  ArrowRight,
  Activity,
  MapPin,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { getCurrentUserWithProfile } from "@/lib/user"
import Link from "next/link"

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
      if (result) {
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
  const stats = {
    todayAppointments: 12,
    weeklyRevenue: 8450,
    activeClients: 156,
    completionRate: 94,
    pendingAppointments: 3,
    newClients: 8,
  }

  const recentAppointments = [
    {
      id: 1,
      client: "Sarah Johnson",
      treatment: "Facial Treatment",
      time: "2:00 PM",
      status: "confirmed",
      duration: "60 min",
    },
    {
      id: 2,
      client: "Michael Brown",
      treatment: "Consultation",
      time: "3:30 PM",
      status: "pending",
      duration: "30 min",
    },
    {
      id: 3,
      client: "Emma Davis",
      treatment: "Laser Treatment",
      time: "4:00 PM",
      status: "confirmed",
      duration: "45 min",
    },
  ]

  const quickActions = [
    {
      title: "New First Visit",
      description: "Start intake form",
      href: "/first-visit",
      icon: UserCheck,
      color: "bg-blue-500",
    },
    {
      title: "Schedule Appointment",
      description: "Book new appointment",
      href: "/appointments",
      icon: Calendar,
      color: "bg-green-500",
    },
    {
      title: "Add Client",
      description: "Register new client",
      href: "/clients",
      icon: Users,
      color: "bg-purple-500",
    },
    {
      title: "View Reports",
      description: "Analytics & insights",
      href: "/reports",
      icon: BarChart3,
      color: "bg-orange-500",
    },
  ]

  if (loading) {
    return (
      <DashboardLayout currentPath="/dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPath="/dashboard">
      <div className="space-responsive animate-fade-in">
        {/* Welcome Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-responsive-xl font-bold text-gray-900">
                Welcome back, {user?.first_name || "User"}!
              </h1>
              <p className="text-responsive-sm text-gray-600 mt-1">
                Here's what's happening at {currentLocation?.name || "your spa"} today
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Activity className="h-4 w-4" />
              <span>Last updated: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid-responsive-4 gap-responsive mb-6 md:mb-8">
          <Card className="animate-slide-up">
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-responsive-xs font-medium text-gray-600">Today's Appointments</p>
                  <p className="text-responsive-lg font-bold text-gray-900">{stats.todayAppointments}</p>
                  <p className="text-xs text-green-600 flex items-center mt-1">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    +12% from yesterday
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Calendar className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-responsive-xs font-medium text-gray-600">Weekly Revenue</p>
                  <p className="text-responsive-lg font-bold text-gray-900">${stats.weeklyRevenue.toLocaleString()}</p>
                  <p className="text-xs text-green-600 flex items-center mt-1">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    +8% from last week
                  </p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <DollarSign className="h-5 w-5 md:h-6 md:w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-responsive-xs font-medium text-gray-600">Active Clients</p>
                  <p className="text-responsive-lg font-bold text-gray-900">{stats.activeClients}</p>
                  <p className="text-xs text-blue-600 flex items-center mt-1">
                    <Users className="h-3 w-3 mr-1" />
                    {stats.newClients} new this week
                  </p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <Users className="h-5 w-5 md:h-6 md:w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: "0.3s" }}>
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-responsive-xs font-medium text-gray-600">Completion Rate</p>
                  <p className="text-responsive-lg font-bold text-gray-900">{stats.completionRate}%</p>
                  <p className="text-xs text-green-600 flex items-center mt-1">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Excellent performance
                  </p>
                </div>
                <div className="p-3 bg-orange-100 rounded-full">
                  <BarChart3 className="h-5 w-5 md:h-6 md:w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-6 md:mb-8">
          <h2 className="text-responsive-base font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid-responsive-4 gap-responsive">
            {quickActions.map((action, index) => (
              <Link key={action.title} href={action.href}>
                <Card className="hover:shadow-md transition-all duration-200 touch-manipulation animate-scale-in cursor-pointer group">
                  <CardContent className="card-responsive">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`p-2 md:p-3 ${action.color} rounded-lg group-hover:scale-110 transition-transform`}
                      >
                        <action.icon className="h-4 w-4 md:h-5 md:w-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-responsive-xs font-medium text-gray-900 truncate">{action.title}</p>
                        <p className="text-xs text-gray-500 truncate">{action.description}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-responsive">
          {/* Today's Schedule */}
          <div className="lg:col-span-2">
            <Card className="animate-slide-up">
              <CardHeader className="card-responsive pb-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-responsive-base flex items-center gap-2">
                      <Clock className="h-4 w-4 md:h-5 md:w-5" />
                      Today's Schedule
                    </CardTitle>
                    <CardDescription className="text-responsive-xs">Upcoming appointments for today</CardDescription>
                  </div>
                  <Link href="/appointments">
                    <Button variant="outline" size="sm" className="touch-target bg-transparent">
                      View All
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
                <div className="space-y-3 md:space-y-4">
                  {recentAppointments.map((appointment, index) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-3 md:p-4 border rounded-lg hover:bg-gray-50 transition-colors touch-manipulation"
                    >
                      <div className="flex items-center space-x-3 md:space-x-4 flex-1 min-w-0">
                        <div className="flex flex-col items-center">
                          <Clock className="h-4 w-4 text-gray-500" />
                          <span className="text-xs font-medium mt-1">{appointment.time}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-responsive-xs font-medium text-gray-900 truncate">{appointment.client}</p>
                          <p className="text-xs text-gray-600 truncate">{appointment.treatment}</p>
                          <p className="text-xs text-gray-500">{appointment.duration}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 shrink-0">
                        <Badge
                          variant={appointment.status === "confirmed" ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {appointment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
                {recentAppointments.length === 0 && (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No appointments scheduled for today</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-4 md:space-y-6">
            {/* Pending Actions */}
            <Card className="animate-slide-up" style={{ animationDelay: "0.4s" }}>
              <CardHeader className="card-responsive pb-3">
                <CardTitle className="text-responsive-sm flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Pending Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-yellow-800">Pending Appointments</p>
                      <p className="text-xs text-yellow-600">{stats.pendingAppointments} need confirmation</p>
                    </div>
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                      {stats.pendingAppointments}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-blue-800">New Clients</p>
                      <p className="text-xs text-blue-600">This week's new registrations</p>
                    </div>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                      {stats.newClients}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Location Info */}
            {currentLocation && (
              <Card className="animate-slide-up" style={{ animationDelay: "0.5s" }}>
                <CardHeader className="card-responsive pb-3">
                  <CardTitle className="text-responsive-sm flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Current Location
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900">{currentLocation.name}</p>
                    {currentLocation.city && <p className="text-sm text-gray-600">{currentLocation.city}</p>}
                    <p className="text-xs text-gray-500">Timezone: {currentLocation.timezone}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Stats */}
            <Card className="animate-slide-up" style={{ animationDelay: "0.6s" }}>
              <CardHeader className="card-responsive pb-3">
                <CardTitle className="text-responsive-sm">This Week</CardTitle>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Appointments</span>
                    <span className="font-medium">47</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Revenue</span>
                    <span className="font-medium">${stats.weeklyRevenue.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">New Clients</span>
                    <span className="font-medium">{stats.newClients}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Completion Rate</span>
                    <span className="font-medium text-green-600">{stats.completionRate}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
