"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { supabase } from "@/lib/supabase"
import { DashboardLayout } from "@/components/dashboard-layout"
import { LocationSystemTester } from "@/components/location-system-tester"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { Users, MapPin, Calendar, Stethoscope, TrendingUp, Activity, Building2, UserCheck } from "lucide-react"

interface DashboardStats {
  totalUsers: number
  activeUsers: number
  totalLocations: number
  activeLocations: number
  totalAppointments: number
  todayAppointments: number
  totalTreatments: number
  activeTreatments: number
}

interface RecentActivity {
  id: string
  type: "user_created" | "location_created" | "appointment_scheduled" | "treatment_added"
  description: string
  timestamp: string
  user_name?: string
  location_name?: string
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalLocations: 0,
    activeLocations: 0,
    totalAppointments: 0,
    todayAppointments: 0,
    totalTreatments: 0,
    activeTreatments: 0,
  })
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)

  useEffect(() => {
    fetchCurrentUser()
    fetchDashboardStats()
    fetchRecentActivity()
  }, [])

  const fetchCurrentUser = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from("user_profiles").select("*").eq("id", user.id).single()

        setCurrentUser({ ...user, ...profile })
      }
    } catch (error) {
      console.error("Error fetching current user:", error)
    }
  }

  const fetchDashboardStats = async () => {
    try {
      setLoading(true)

      // Fetch user stats
      const { data: usersData } = await supabase.from("user_profiles").select("id, is_active")

      const totalUsers = usersData?.length || 0
      const activeUsers = usersData?.filter((user) => user.is_active !== false).length || 0

      // Fetch location stats
      const { data: locationsData } = await supabase.from("locations").select("id, is_active")

      const totalLocations = locationsData?.length || 0
      const activeLocations = locationsData?.filter((location) => location.is_active).length || 0

      // Fetch treatment stats
      const { data: treatmentsData } = await supabase.from("treatments").select("id, is_active")

      const totalTreatments = treatmentsData?.length || 0
      const activeTreatments = treatmentsData?.filter((treatment) => treatment.is_active !== false).length || 0

      // For now, set appointment stats to 0 since we don't have appointments table yet
      const totalAppointments = 0
      const todayAppointments = 0

      setStats({
        totalUsers,
        activeUsers,
        totalLocations,
        activeLocations,
        totalAppointments,
        todayAppointments,
        totalTreatments,
        activeTreatments,
      })
    } catch (error) {
      console.error("Error fetching dashboard stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchRecentActivity = async () => {
    try {
      // Fetch recent user activity
      const { data: recentUsers } = await supabase
        .from("user_profiles")
        .select("id, full_name, email, created_at")
        .order("created_at", { ascending: false })
        .limit(5)

      // Fetch recent locations
      const { data: recentLocations } = await supabase
        .from("locations")
        .select("id, name, created_at")
        .order("created_at", { ascending: false })
        .limit(5)

      // Fetch recent treatments
      const { data: recentTreatments } = await supabase
        .from("treatments")
        .select("id, name, created_at")
        .order("created_at", { ascending: false })
        .limit(5)

      // Combine and sort all activities
      const activities: RecentActivity[] = []

      recentUsers?.forEach((user) => {
        activities.push({
          id: `user-${user.id}`,
          type: "user_created",
          description: `New user ${user.full_name || user.email} joined`,
          timestamp: user.created_at,
          user_name: user.full_name || user.email,
        })
      })

      recentLocations?.forEach((location) => {
        activities.push({
          id: `location-${location.id}`,
          type: "location_created",
          description: `New location "${location.name}" added`,
          timestamp: location.created_at,
          location_name: location.name,
        })
      })

      recentTreatments?.forEach((treatment) => {
        activities.push({
          id: `treatment-${treatment.id}`,
          type: "treatment_added",
          description: `New treatment "${treatment.name}" added`,
          timestamp: treatment.created_at,
        })
      })

      // Sort by timestamp and take the 10 most recent
      activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      setRecentActivity(activities.slice(0, 10))
    } catch (error) {
      console.error("Error fetching recent activity:", error)
    }
  }

  const getActivityIcon = (type: RecentActivity["type"]) => {
    switch (type) {
      case "user_created":
        return <UserCheck className="h-4 w-4 text-blue-500" />
      case "location_created":
        return <Building2 className="h-4 w-4 text-green-500" />
      case "appointment_scheduled":
        return <Calendar className="h-4 w-4 text-purple-500" />
      case "treatment_added":
        return <Stethoscope className="h-4 w-4 text-orange-500" />
      default:
        return <Activity className="h-4 w-4 text-gray-500" />
    }
  }

  if (loading) {
    return (
      <DashboardLayout user={currentUser}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's what's happening across all your spa locations.</p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUsers}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{stats.activeUsers} active</span>
                <Progress
                  value={stats.totalUsers > 0 ? (stats.activeUsers / stats.totalUsers) * 100 : 0}
                  className="h-1 flex-1"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Locations</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalLocations}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{stats.activeLocations} active</span>
                <Progress
                  value={stats.totalLocations > 0 ? (stats.activeLocations / stats.totalLocations) * 100 : 0}
                  className="h-1 flex-1"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Appointments</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalAppointments}</div>
              <p className="text-xs text-muted-foreground">{stats.todayAppointments} scheduled today</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Treatments</CardTitle>
              <Stethoscope className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTreatments}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{stats.activeTreatments} active</span>
                <Progress
                  value={stats.totalTreatments > 0 ? (stats.activeTreatments / stats.totalTreatments) * 100 : 0}
                  className="h-1 flex-1"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Recent Activity */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>Latest updates across your spa management system</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.length > 0 ? (
                  recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center gap-3 p-3 rounded-lg border">
                      {getActivityIcon(activity.type)}
                      <div className="flex-1">
                        <p className="text-sm font-medium">{activity.description}</p>
                        <p className="text-xs text-muted-foreground">{new Date(activity.timestamp).toLocaleString()}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2">No recent activity</h3>
                    <p className="text-muted-foreground">Activity will appear here as you use the system.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full justify-start bg-transparent" variant="outline" asChild>
                <a href="/users">
                  <Users className="h-4 w-4 mr-2" />
                  Manage Users
                </a>
              </Button>
              <Button className="w-full justify-start bg-transparent" variant="outline" asChild>
                <a href="/locations">
                  <MapPin className="h-4 w-4 mr-2" />
                  Manage Locations
                </a>
              </Button>
              <Button className="w-full justify-start bg-transparent" variant="outline" asChild>
                <a href="/treatments">
                  <Stethoscope className="h-4 w-4 mr-2" />
                  Manage Treatments
                </a>
              </Button>
              <Button className="w-full justify-start bg-transparent" variant="outline" asChild>
                <a href="/appointments">
                  <Calendar className="h-4 w-4 mr-2" />
                  View Appointments
                </a>
              </Button>
              <Button className="w-full justify-start bg-transparent" variant="outline" asChild>
                <a href="/reports">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  View Reports
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* System Testing Tools */}
        <Tabs defaultValue="location-tester" className="space-y-4">
          <TabsList>
            <TabsTrigger value="location-tester">Location System Tester</TabsTrigger>
            <TabsTrigger value="treatment-tester">Treatment System Tester</TabsTrigger>
          </TabsList>

          <TabsContent value="location-tester">
            <LocationSystemTester />
          </TabsContent>

          <TabsContent value="treatment-tester">
            <TreatmentSystemTester />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
