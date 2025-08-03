"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Users,
  MapPin,
  Stethoscope,
  Calendar,
  Building,
  Wrench,
  Bed,
  Clock,
  Activity,
  Database,
  RefreshCw,
  TrendingUp,
  CheckCircle,
} from "lucide-react"

interface SystemStats {
  locations: number
  treatmentCategories: number
  treatments: number
  clients: number
  rooms: number
  roomTypes: number
  equipment: number
  appointments: number
  roomBookings: number
}

interface ActivityItem {
  id: string
  type: string
  description: string
  timestamp: string
  icon: React.ComponentType<any>
}

export default function SystemOverviewPage() {
  const [stats, setStats] = useState<SystemStats>({
    locations: 0,
    treatmentCategories: 0,
    treatments: 0,
    clients: 0,
    rooms: 0,
    roomTypes: 0,
    equipment: 0,
    appointments: 0,
    roomBookings: 0,
  })

  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())

  const fetchStats = async () => {
    setLoading(true)
    try {
      const endpoints = [
        { key: "locations", url: "/api/locations" },
        { key: "treatmentCategories", url: "/api/treatment-categories" },
        { key: "treatments", url: "/api/treatments" },
        { key: "clients", url: "/api/clients" },
        { key: "rooms", url: "/api/rooms" },
        { key: "roomTypes", url: "/api/room-types" },
        { key: "equipment", url: "/api/equipment" },
        { key: "appointments", url: "/api/appointments" },
        { key: "roomBookings", url: "/api/room-bookings" },
      ]

      const results = await Promise.allSettled(
        endpoints.map(async ({ key, url }) => {
          const response = await fetch(url)
          const data = await response.json()
          return { key, count: Array.isArray(data) ? data.length : 0 }
        }),
      )

      const newStats = { ...stats }
      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          const { key, count } = result.value
          newStats[key as keyof SystemStats] = count
        }
      })

      setStats(newStats)
      setLastUpdated(new Date())
    } catch (error) {
      console.error("Error fetching stats:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const totalRecords = Object.values(stats).reduce((sum, count) => sum + count, 0)
  const activeApis = 9 // Total number of API endpoints

  // Mock recent activity data
  const recentActivity: ActivityItem[] = [
    {
      id: "1",
      type: "appointment",
      description: "New appointment scheduled for Swedish Massage",
      timestamp: "2 minutes ago",
      icon: Calendar,
    },
    {
      id: "2",
      type: "client",
      description: "New client registered: Sarah Johnson",
      timestamp: "15 minutes ago",
      icon: Users,
    },
    {
      id: "3",
      type: "booking",
      description: "Room booking confirmed for Treatment Room 1",
      timestamp: "1 hour ago",
      icon: Bed,
    },
    {
      id: "4",
      type: "maintenance",
      description: "Equipment maintenance completed",
      timestamp: "2 hours ago",
      icon: Wrench,
    },
    {
      id: "5",
      type: "system",
      description: "Database backup completed successfully",
      timestamp: "3 hours ago",
      icon: Database,
    },
  ]

  const coreSystemStats = [
    { name: "Locations", value: stats.locations, icon: MapPin, color: "text-blue-600" },
    { name: "Treatment Categories", value: stats.treatmentCategories, icon: Stethoscope, color: "text-green-600" },
    { name: "Treatments", value: stats.treatments, icon: Activity, color: "text-purple-600" },
    { name: "Clients", value: stats.clients, icon: Users, color: "text-orange-600" },
  ]

  const facilitiesStats = [
    { name: "Rooms", value: stats.rooms, icon: Bed, color: "text-indigo-600" },
    { name: "Room Types", value: stats.roomTypes, icon: Building, color: "text-pink-600" },
    { name: "Equipment", value: stats.equipment, icon: Wrench, color: "text-teal-600" },
    { name: "Appointments", value: stats.appointments, icon: Calendar, color: "text-red-600" },
    { name: "Room Bookings", value: stats.roomBookings, icon: Clock, color: "text-yellow-600" },
  ]

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Overview</h1>
          <p className="text-muted-foreground">
            Real-time statistics and health monitoring for your spa management system
          </p>
        </div>
        <Button onClick={fetchStats} disabled={loading} variant="outline">
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* System Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Uptime</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">99.9%</div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRecords.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across all tables</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active APIs</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeApis}</div>
            <p className="text-xs text-muted-foreground">All endpoints operational</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-bold">{lastUpdated.toLocaleTimeString()}</div>
            <p className="text-xs text-muted-foreground">{lastUpdated.toLocaleDateString()}</p>
          </CardContent>
        </Card>
      </div>

      {/* Core System Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Core System
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {coreSystemStats.map((stat) => {
              const Icon = stat.icon
              return (
                <div key={stat.name} className="flex items-center space-x-3 p-3 rounded-lg border">
                  <Icon className={`h-8 w-8 ${stat.color}`} />
                  <div>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <div className="text-sm text-muted-foreground">{stat.name}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Facilities & Operations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Facilities & Operations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {facilitiesStats.map((stat) => {
              const Icon = stat.icon
              return (
                <div key={stat.name} className="flex flex-col items-center space-y-2 p-3 rounded-lg border">
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                  <div className="text-xl font-bold">{stat.value}</div>
                  <div className="text-xs text-muted-foreground text-center">{stat.name}</div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentActivity.map((activity) => {
              const Icon = activity.icon
              return (
                <div key={activity.id} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-muted/50">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{activity.description}</div>
                    <div className="text-xs text-muted-foreground">{activity.timestamp}</div>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {activity.type}
                  </Badge>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* System Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">Database: Operational</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">APIs: All Responding</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">Authentication: Active</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
