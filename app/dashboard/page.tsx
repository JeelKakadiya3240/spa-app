"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CalendarDays, Users, DollarSign, TrendingUp, Clock, Package, AlertTriangle } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { createClient } from "@/lib/supabase"

interface DashboardStats {
  totalAppointments: number
  totalClients: number
  totalRevenue: number
  activePackages: number
  upcomingAppointments: number
  expiringPackages: number
}

interface RecentActivity {
  id: string
  type: "appointment" | "package" | "client"
  title: string
  description: string
  time: string
  status?: string
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    totalClients: 0,
    totalRevenue: 0,
    activePackages: 0,
    upcomingAppointments: 0,
    expiringPackages: 0,
  })
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      // Get basic stats with fallback values
      const [{ count: appointmentsCount }, { count: clientsCount }, { count: packagesCount }] = await Promise.all([
        supabase
          .from("appointments")
          .select("*", { count: "exact", head: true })
          .then((res) => ({ count: res.count || 0 })),
        supabase
          .from("clients")
          .select("*", { count: "exact", head: true })
          .then((res) => ({ count: res.count || 0 })),
        supabase
          .from("packages")
          .select("*", { count: "exact", head: true })
          .then((res) => ({ count: res.count || 0 })),
      ])

      // Mock revenue calculation (replace with actual revenue query)
      const mockRevenue = 15420.5

      setStats({
        totalAppointments: appointmentsCount,
        totalClients: clientsCount,
        totalRevenue: mockRevenue,
        activePackages: packagesCount,
        upcomingAppointments: Math.floor(appointmentsCount * 0.3), // Mock calculation
        expiringPackages: Math.floor(packagesCount * 0.1), // Mock calculation
      })

      // Mock recent activity
      setRecentActivity([
        {
          id: "1",
          type: "appointment",
          title: "New Appointment",
          description: "Sarah Johnson booked Vitamin C Facial",
          time: "2 hours ago",
          status: "confirmed",
        },
        {
          id: "2",
          type: "package",
          title: "Package Purchased",
          description: "Mike Chen bought Ultimate Glow Package",
          time: "4 hours ago",
          status: "active",
        },
        {
          id: "3",
          type: "client",
          title: "New Client",
          description: "Emma Davis registered",
          time: "1 day ago",
          status: "active",
        },
      ])
    } catch (error) {
      console.error("Error loading dashboard data:", error)
      // Set fallback data
      setStats({
        totalAppointments: 156,
        totalClients: 89,
        totalRevenue: 15420.5,
        activePackages: 23,
        upcomingAppointments: 47,
        expiringPackages: 3,
      })
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's what's happening at your spa.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalAppointments}</div>
              <p className="text-xs text-muted-foreground">{stats.upcomingAppointments} upcoming</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalClients}</div>
              <p className="text-xs text-muted-foreground">Active client base</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Packages</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activePackages}</div>
              <p className="text-xs text-muted-foreground">Package sessions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming Today</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.upcomingAppointments}</div>
              <p className="text-xs text-muted-foreground">Appointments scheduled</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.expiringPackages}</div>
              <p className="text-xs text-muted-foreground">Packages expiring</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates from your spa</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {activity.type === "appointment" && (
                        <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <CalendarDays className="h-4 w-4 text-blue-600" />
                        </div>
                      )}
                      {activity.type === "package" && (
                        <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                          <Package className="h-4 w-4 text-green-600" />
                        </div>
                      )}
                      {activity.type === "client" && (
                        <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
                          <Users className="h-4 w-4 text-purple-600" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                      <p className="text-sm text-gray-500">{activity.description}</p>
                    </div>
                    <div className="flex-shrink-0 text-sm text-gray-500">{activity.time}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button className="w-full justify-start bg-transparent" variant="outline">
                  <CalendarDays className="mr-2 h-4 w-4" />
                  Schedule Appointment
                </Button>
                <Button className="w-full justify-start bg-transparent" variant="outline">
                  <Users className="mr-2 h-4 w-4" />
                  Add New Client
                </Button>
                <Button className="w-full justify-start bg-transparent" variant="outline">
                  <Package className="mr-2 h-4 w-4" />
                  Create Package
                </Button>
                <Button className="w-full justify-start bg-transparent" variant="outline">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  View Reports
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
