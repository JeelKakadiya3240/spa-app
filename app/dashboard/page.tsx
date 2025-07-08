"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, Users, MapPin, Calendar, TrendingUp, Settings, LogOut } from "lucide-react"
import { getCurrentUserWithProfile, signOutUser } from "@/lib/user"
import { getAllLocationStats, type LocationWithStats } from "@/lib/locations"
import { DashboardLayout } from "@/components/dashboard-layout"

interface DashboardStats {
  totalUsers: number
  totalLocations: number
  totalAppointments: number
  monthlyRevenue: number
}

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalLocations: 0,
    totalAppointments: 0,
    monthlyRevenue: 0,
  })
  const [locationStats, setLocationStats] = useState<LocationWithStats[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadDashboard() {
      try {
        console.log("🔍 [DEBUG] Loading dashboard...")

        // Get current user
        const userResult = await getCurrentUserWithProfile()
        console.log("📡 [DEBUG] User result:", userResult)

        if (!userResult || !userResult.success || !userResult.user) {
          console.error("❌ [DEBUG] No user found, redirecting to login")
          window.location.href = "/login"
          return
        }

        setUser(userResult.user)
        console.log("✅ [DEBUG] User loaded:", userResult.user.email)

        // Load location stats using the correct function
        const locationStatsResult = await getAllLocationStats()
        console.log("📡 [DEBUG] Location stats result:", locationStatsResult)

        if (!locationStatsResult.success || !locationStatsResult.stats) {
          console.error("❌ [DEBUG] Failed to load location stats:", locationStatsResult.error)
          setError("Failed to load location statistics")
          return
        }

        const locationStatsData = locationStatsResult.stats.locations_with_stats || []
        setLocationStats(locationStatsData)

        // Calculate dashboard stats from the location stats
        const dashboardStats: DashboardStats = {
          totalUsers: locationStatsResult.stats.total_staff || 0,
          totalLocations: locationStatsResult.stats.total_locations || 0,
          totalAppointments: 0, // Would be calculated from actual appointment data
          monthlyRevenue: 0, // Would be calculated from actual revenue data
        }

        setStats(dashboardStats)
        console.log("✅ [DEBUG] Dashboard loaded successfully")
      } catch (err) {
        console.error("❌ [DEBUG] Error loading dashboard:", err)
        setError("Failed to load dashboard data")
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboard()
  }, [])

  const handleSignOut = async () => {
    try {
      console.log("🔍 [DEBUG] Signing out...")
      await signOutUser()
      window.location.href = "/login"
    } catch (error) {
      console.error("❌ [DEBUG] Error signing out:", error)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading Dashboard</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.full_name || user?.email}</p>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant="outline" className="px-3 py-1">
              {user?.role}
            </Badge>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUsers}</div>
              <p className="text-xs text-muted-foreground">Across all locations</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Locations</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalLocations}</div>
              <p className="text-xs text-muted-foreground">Active locations</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Appointments</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalAppointments}</div>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Revenue</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.monthlyRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>
        </div>

        {/* Location Stats */}
        {locationStats.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Location Overview</CardTitle>
              <CardDescription>Staff and service statistics by location</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {locationStats.map((location) => (
                  <div key={location.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h3 className="font-semibold">{location.name}</h3>
                      <p className="text-sm text-gray-600">{location.address}</p>
                      <p className="text-sm text-gray-500">
                        {location.active_staff || 0} active staff • {location.active_treatments || 0} treatments
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Badge variant="secondary">{location.total_staff || 0} staff</Badge>
                      <Badge variant="outline">{location.total_treatments || 0} services</Badge>
                      <Badge variant={location.is_active ? "default" : "destructive"}>
                        {location.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center bg-transparent"
                onClick={() => (window.location.href = "/users")}
              >
                <Users className="h-6 w-6 mb-2" />
                Manage Users
              </Button>
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center bg-transparent"
                onClick={() => (window.location.href = "/locations")}
              >
                <MapPin className="h-6 w-6 mb-2" />
                Manage Locations
              </Button>
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center bg-transparent"
                onClick={() => (window.location.href = "/settings")}
              >
                <Settings className="h-6 w-6 mb-2" />
                System Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
