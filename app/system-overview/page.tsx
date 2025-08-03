"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, MapPin, Calendar, Home, Sparkles, Wrench, TrendingUp, Clock } from "lucide-react"

interface SystemStats {
  locations: number
  treatmentCategories: number
  treatments: number
  clients: number
  rooms: number
  equipment: number
  appointments: number
  roomBookings: number
}

interface RecentActivity {
  type: string
  description: string
  timestamp: string
  status: string
}

export default function SystemOverviewPage() {
  const [stats, setStats] = useState<SystemStats>({
    locations: 0,
    treatmentCategories: 0,
    treatments: 0,
    clients: 0,
    rooms: 0,
    equipment: 0,
    appointments: 0,
    roomBookings: 0,
  })
  const [loading, setLoading] = useState(true)
  const [recentActivity] = useState<RecentActivity[]>([
    {
      type: "appointment",
      description: "New appointment scheduled - Swedish Massage",
      timestamp: "2 hours ago",
      status: "confirmed",
    },
    {
      type: "client",
      description: "New client registered - Sarah Johnson",
      timestamp: "4 hours ago",
      status: "active",
    },
    {
      type: "booking",
      description: "Room booking confirmed - Treatment Room 1",
      timestamp: "6 hours ago",
      status: "confirmed",
    },
    {
      type: "treatment",
      description: "New treatment added - Anti-Aging Facial",
      timestamp: "1 day ago",
      status: "active",
    },
  ])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const endpoints = [
          { key: "locations", url: "/api/locations" },
          { key: "treatmentCategories", url: "/api/treatment-categories" },
          { key: "treatments", url: "/api/treatments" },
          { key: "clients", url: "/api/clients" },
          { key: "rooms", url: "/api/rooms" },
          { key: "equipment", url: "/api/equipment" },
          { key: "appointments", url: "/api/appointments" },
          { key: "roomBookings", url: "/api/room-bookings" },
        ]

        const results = await Promise.all(
          endpoints.map(async (endpoint) => {
            try {
              const response = await fetch(endpoint.url)
              const data = await response.json()
              return {
                key: endpoint.key,
                count: data.data?.length || data.length || 0,
              }
            } catch (error) {
              return { key: endpoint.key, count: 0 }
            }
          }),
        )

        const newStats = results.reduce((acc, result) => {
          acc[result.key as keyof SystemStats] = result.count
          return acc
        }, {} as SystemStats)

        setStats(newStats)
      } catch (error) {
        console.error("Error fetching stats:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "appointment":
        return <Calendar className="h-4 w-4 text-blue-500" />
      case "client":
        return <Users className="h-4 w-4 text-green-500" />
      case "booking":
        return <Home className="h-4 w-4 text-purple-500" />
      case "treatment":
        return <Sparkles className="h-4 w-4 text-orange-500" />
      default:
        return <Clock className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return (
          <Badge variant="default" className="bg-green-500">
            Confirmed
          </Badge>
        )
      case "active":
        return (
          <Badge variant="default" className="bg-blue-500">
            Active
          </Badge>
        )
      case "pending":
        return <Badge variant="secondary">Pending</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">System Overview</h1>
        <p className="text-muted-foreground">Complete overview of your spa management system</p>
      </div>

      <Tabs defaultValue="stats" className="space-y-4">
        <TabsList>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
          <TabsTrigger value="activity">Recent Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="stats" className="space-y-6">
          {/* Core System Stats */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Core System</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Locations</CardTitle>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.locations}</div>
                  <p className="text-xs text-muted-foreground">Active spa locations</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Treatment Categories</CardTitle>
                  <Sparkles className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.treatmentCategories}</div>
                  <p className="text-xs text-muted-foreground">Service categories</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Treatments</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.treatments}</div>
                  <p className="text-xs text-muted-foreground">Available treatments</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Clients</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.clients}</div>
                  <p className="text-xs text-muted-foreground">Registered clients</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Facility & Operations */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Facilities & Operations</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Rooms</CardTitle>
                  <Home className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.rooms}</div>
                  <p className="text-xs text-muted-foreground">Treatment rooms</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Equipment</CardTitle>
                  <Wrench className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.equipment}</div>
                  <p className="text-xs text-muted-foreground">Equipment items</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Appointments</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.appointments}</div>
                  <p className="text-xs text-muted-foreground">Scheduled appointments</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Room Bookings</CardTitle>
                  <Home className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.roomBookings}</div>
                  <p className="text-xs text-muted-foreground">Room reservations</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* System Health */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                System Health
              </CardTitle>
              <CardDescription>Overall system status and performance metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">98%</div>
                  <p className="text-sm text-muted-foreground">System Uptime</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {stats.locations + stats.clients + stats.treatments}
                  </div>
                  <p className="text-sm text-muted-foreground">Total Records</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">9</div>
                  <p className="text-sm text-muted-foreground">Active APIs</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest system activities and updates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {getActivityIcon(activity.type)}
                      <div>
                        <p className="font-medium">{activity.description}</p>
                        <p className="text-sm text-muted-foreground">{activity.timestamp}</p>
                      </div>
                    </div>
                    {getStatusBadge(activity.status)}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
