"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Users, MapPin, Calendar, Package, TrendingUp, AlertCircle, CheckCircle, Scissors, Building, ShoppingCart, Clock, BarChart3 } from 'lucide-react'
import Link from "next/link"

interface DashboardStats {
  totalClients: number
  totalLocations: number
  totalTreatments: number
  totalBookings: number
  totalPackages: number
  totalRooms: number
  recentActivity: Array<{
    id: string
    type: string
    message: string
    timestamp: string
  }>
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalClients: 0,
    totalLocations: 0,
    totalTreatments: 0,
    totalBookings: 0,
    totalPackages: 0,
    totalRooms: 0,
    recentActivity: []
  })
  const [loading, setLoading] = useState(true)
  const [systemStatus, setSystemStatus] = useState<'healthy' | 'warning' | 'error'>('healthy')

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      // Load basic stats from various endpoints
      const [locationsRes, treatmentsRes] = await Promise.all([
        fetch('/api/locations').catch(() => ({ ok: false })),
        fetch('/api/treatments').catch(() => ({ ok: false }))
      ])

      let locationCount = 0
      let treatmentCount = 0
      let status: 'healthy' | 'warning' | 'error' = 'healthy'

      if (locationsRes.ok) {
        const locationsData = await locationsRes.json()
        locationCount = locationsData.locations?.length || 0
      } else {
        status = 'warning'
      }

      if (treatmentsRes.ok) {
        const treatmentsData = await treatmentsRes.json()
        treatmentCount = treatmentsData.treatments?.length || 0
      } else {
        status = 'warning'
      }

      setStats({
        totalClients: 156, // Mock data
        totalLocations: locationCount,
        totalTreatments: treatmentCount,
        totalBookings: 89, // Mock data
        totalPackages: 12, // Mock data
        totalRooms: 24, // Mock data
        recentActivity: [
          {
            id: '1',
            type: 'booking',
            message: 'New appointment booked for Facial Treatment',
            timestamp: '2 minutes ago'
          },
          {
            id: '2',
            type: 'client',
            message: 'New client registered: Sarah Johnson',
            timestamp: '15 minutes ago'
          },
          {
            id: '3',
            type: 'treatment',
            message: 'Treatment "Deep Tissue Massage" updated',
            timestamp: '1 hour ago'
          }
        ]
      })
      setSystemStatus(status)
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      setSystemStatus('error')
    } finally {
      setLoading(false)
    }
  }

  const quickActions = [
    {
      title: "New Booking",
      description: "Schedule a new appointment",
      href: "/admin/bookings",
      icon: Calendar,
      color: "bg-blue-500"
    },
    {
      title: "Add Treatment",
      description: "Create a new treatment service",
      href: "/admin/treatments",
      icon: Scissors,
      color: "bg-green-500"
    },
    {
      title: "Manage Clients",
      description: "View and edit client profiles",
      href: "/clients",
      icon: Users,
      color: "bg-purple-500"
    },
    {
      title: "View Analytics",
      description: "Check performance reports",
      href: "/admin/analytics",
      icon: BarChart3,
      color: "bg-orange-500"
    }
  ]

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to your spa management system</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 w-24 bg-muted animate-pulse rounded" />
                <div className="h-4 w-4 bg-muted animate-pulse rounded" />
              </CardHeader>
              <CardContent>
                <div className="h-8 w-16 bg-muted animate-pulse rounded mb-2" />
                <div className="h-3 w-20 bg-muted animate-pulse rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to your spa management system</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={systemStatus === 'healthy' ? 'default' : systemStatus === 'warning' ? 'secondary' : 'destructive'}>
            {systemStatus === 'healthy' && <CheckCircle className="h-3 w-3 mr-1" />}
            {systemStatus !== 'healthy' && <AlertCircle className="h-3 w-3 mr-1" />}
            {systemStatus === 'healthy' ? 'System Healthy' : systemStatus === 'warning' ? 'Minor Issues' : 'System Error'}
          </Badge>
        </div>
      </div>

      {/* System Status Alert */}
      {systemStatus !== 'healthy' && (
        <Alert variant={systemStatus === 'warning' ? 'default' : 'destructive'}>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {systemStatus === 'warning' 
              ? 'Some services are using fallback data. Check your database connection.'
              : 'System errors detected. Please check your configuration.'}
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalClients}</div>
            <p className="text-xs text-muted-foreground">+12% from last month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalLocations}</div>
            <p className="text-xs text-muted-foreground">Active spa locations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Treatments</CardTitle>
            <Scissors className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTreatments}</div>
            <p className="text-xs text-muted-foreground">Available services</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bookings</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalBookings}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Packages</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPackages}</div>
            <p className="text-xs text-muted-foreground">Active packages</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rooms</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRooms}</div>
            <p className="text-xs text-muted-foreground">Treatment rooms</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and shortcuts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <Link key={action.href} href={action.href}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${action.color}`}>
                          <Icon className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h3 className="font-medium">{action.title}</h3>
                          <p className="text-sm text-muted-foreground">{action.description}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest system activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                  <div className="flex-1">
                    <p className="text-sm">{activity.message}</p>
                    <p className="text-xs text-muted-foreground">{activity.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Overview</CardTitle>
            <CardDescription>Current system status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Database Connection</span>
                <Badge variant={systemStatus === 'healthy' ? 'default' : 'secondary'}>
                  {systemStatus === 'healthy' ? 'Connected' : 'Fallback'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">API Services</span>
                <Badge variant="default">Operational</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Last Backup</span>
                <span className="text-sm text-muted-foreground">2 hours ago</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">System Load</span>
                <span className="text-sm text-green-600">Low</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
