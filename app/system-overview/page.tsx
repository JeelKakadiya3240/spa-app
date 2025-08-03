"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Activity,
  Users,
  MapPin,
  Stethoscope,
  Calendar,
  Package,
  Building2,
  BookOpen,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Clock,
} from "lucide-react"
import { useState, useEffect } from "react"

interface SystemStats {
  totalUsers: number
  totalLocations: number
  totalTreatments: number
  totalAppointments: number
  totalClients: number
  totalPackages: number
  totalRooms: number
  totalBookings: number
  totalProducts: number
}

interface ApiStatus {
  name: string
  endpoint: string
  status: "success" | "error" | "loading"
  responseTime?: number
}

export default function SystemOverviewPage() {
  const [stats, setStats] = useState<SystemStats>({
    totalUsers: 0,
    totalLocations: 0,
    totalTreatments: 0,
    totalAppointments: 0,
    totalClients: 0,
    totalPackages: 0,
    totalRooms: 0,
    totalBookings: 0,
    totalProducts: 0,
  })

  const [apiStatuses, setApiStatuses] = useState<ApiStatus[]>([
    { name: "Users", endpoint: "/api/users", status: "loading" },
    { name: "Locations", endpoint: "/api/locations", status: "loading" },
    { name: "Treatments", endpoint: "/api/treatments", status: "loading" },
    { name: "Appointments", endpoint: "/api/appointments", status: "loading" },
    { name: "Clients", endpoint: "/api/clients", status: "loading" },
    { name: "Room Bookings", endpoint: "/api/room-bookings", status: "loading" },
    { name: "Rooms", endpoint: "/api/rooms", status: "loading" },
    { name: "Equipment", endpoint: "/api/equipment", status: "loading" },
    { name: "Products", endpoint: "/api/products", status: "loading" },
  ])

  const [isLoading, setIsLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())

  const fetchSystemStats = async () => {
    setIsLoading(true)
    const startTime = Date.now()

    try {
      const endpoints = [
        { key: "totalUsers", url: "/api/users" },
        { key: "totalLocations", url: "/api/locations" },
        { key: "totalTreatments", url: "/api/treatments" },
        { key: "totalAppointments", url: "/api/appointments" },
        { key: "totalClients", url: "/api/clients" },
        { key: "totalBookings", url: "/api/room-bookings" },
        { key: "totalRooms", url: "/api/rooms" },
        { key: "totalProducts", url: "/api/products" },
      ]

      const results = await Promise.allSettled(
        endpoints.map(async ({ key, url }) => {
          const response = await fetch(url)
          const data = await response.json()
          return {
            key,
            count: Array.isArray(data) ? data.length : 0,
            success: response.ok,
            responseTime: Date.now() - startTime,
          }
        }),
      )

      const newStats = { ...stats }
      const newApiStatuses = [...apiStatuses]

      results.forEach((result, index) => {
        const endpoint = endpoints[index]
        const apiIndex = newApiStatuses.findIndex((api) => api.endpoint === endpoint.url)

        if (result.status === "fulfilled") {
          newStats[endpoint.key as keyof SystemStats] = result.value.count
          if (apiIndex !== -1) {
            newApiStatuses[apiIndex] = {
              ...newApiStatuses[apiIndex],
              status: result.value.success ? "success" : "error",
              responseTime: result.value.responseTime,
            }
          }
        } else {
          if (apiIndex !== -1) {
            newApiStatuses[apiIndex] = {
              ...newApiStatuses[apiIndex],
              status: "error",
            }
          }
        }
      })

      setStats(newStats)
      setApiStatuses(newApiStatuses)
      setLastUpdated(new Date())
    } catch (error) {
      console.error("Error fetching system stats:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSystemStats()
  }, [])

  const totalRecords = Object.values(stats).reduce((sum, count) => sum + count, 0)
  const healthyApis = apiStatuses.filter((api) => api.status === "success").length
  const totalApis = apiStatuses.length

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
            <p className="text-muted-foreground">Complete system health and statistics dashboard</p>
          </div>
          <Button onClick={fetchSystemStats} disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* System Health Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">System Health</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {healthyApis}/{totalApis} APIs
              </div>
              <p className="text-xs text-muted-foreground">{((healthyApis / totalApis) * 100).toFixed(1)}% uptime</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Records</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalRecords.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Across all system entities</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{lastUpdated.toLocaleTimeString()}</div>
              <p className="text-xs text-muted-foreground">{lastUpdated.toLocaleDateString()}</p>
            </CardContent>
          </Card>
        </div>

        {/* Core System Statistics */}
        <Card>
          <CardHeader>
            <CardTitle>Core System Statistics</CardTitle>
            <CardDescription>Key metrics across all system components</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-sm font-medium">Users</p>
                  <p className="text-2xl font-bold">{stats.totalUsers}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <MapPin className="h-5 w-5 text-green-500" />
                <div>
                  <p className="text-sm font-medium">Locations</p>
                  <p className="text-2xl font-bold">{stats.totalLocations}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Stethoscope className="h-5 w-5 text-purple-500" />
                <div>
                  <p className="text-sm font-medium">Treatments</p>
                  <p className="text-2xl font-bold">{stats.totalTreatments}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-sm font-medium">Appointments</p>
                  <p className="text-2xl font-bold">{stats.totalAppointments}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Facilities & Operations */}
        <Card>
          <CardHeader>
            <CardTitle>Facilities & Operations</CardTitle>
            <CardDescription>Physical resources and operational metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center space-x-2">
                <Building2 className="h-5 w-5 text-indigo-500" />
                <div>
                  <p className="text-sm font-medium">Rooms</p>
                  <p className="text-2xl font-bold">{stats.totalRooms}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <BookOpen className="h-5 w-5 text-teal-500" />
                <div>
                  <p className="text-sm font-medium">Room Bookings</p>
                  <p className="text-2xl font-bold">{stats.totalBookings}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Package className="h-5 w-5 text-pink-500" />
                <div>
                  <p className="text-sm font-medium">Packages</p>
                  <p className="text-2xl font-bold">{stats.totalPackages}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-cyan-500" />
                <div>
                  <p className="text-sm font-medium">Clients</p>
                  <p className="text-2xl font-bold">{stats.totalClients}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* API Status */}
        <Card>
          <CardHeader>
            <CardTitle>API Health Status</CardTitle>
            <CardDescription>Real-time status of all system APIs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-3">
              {apiStatuses.map((api) => (
                <div key={api.name} className="flex items-center justify-between p-2 border rounded">
                  <span className="text-sm font-medium">{api.name}</span>
                  <div className="flex items-center space-x-2">
                    {api.responseTime && <span className="text-xs text-muted-foreground">{api.responseTime}ms</span>}
                    <Badge
                      variant={
                        api.status === "success" ? "default" : api.status === "error" ? "destructive" : "secondary"
                      }
                    >
                      {api.status === "success" && <CheckCircle className="w-3 h-3 mr-1" />}
                      {api.status === "error" && <AlertCircle className="w-3 h-3 mr-1" />}
                      {api.status === "loading" && <RefreshCw className="w-3 h-3 mr-1 animate-spin" />}
                      {api.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent System Activity</CardTitle>
            <CardDescription>Latest system events and updates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <div>
                  <p className="text-sm font-medium">System health check completed</p>
                  <p className="text-xs text-muted-foreground">All APIs responding normally</p>
                </div>
                <span className="text-xs text-muted-foreground ml-auto">Just now</span>
              </div>

              <Separator />

              <div className="flex items-center space-x-3">
                <Activity className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-sm font-medium">Database statistics updated</p>
                  <p className="text-xs text-muted-foreground">{totalRecords} total records indexed</p>
                </div>
                <span className="text-xs text-muted-foreground ml-auto">2 min ago</span>
              </div>

              <Separator />

              <div className="flex items-center space-x-3">
                <RefreshCw className="h-5 w-5 text-purple-500" />
                <div>
                  <p className="text-sm font-medium">System overview refreshed</p>
                  <p className="text-xs text-muted-foreground">Latest data synchronized</p>
                </div>
                <span className="text-xs text-muted-foreground ml-auto">5 min ago</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
