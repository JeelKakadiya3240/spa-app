"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Users, BarChart3, TrendingUp, MapPin, Building } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { getCurrentUserWithProfile } from "@/lib/user"

export default function DashboardPage() {
  const [userContext, setUserContext] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadUserContext()
  }, [])

  const loadUserContext = async () => {
    try {
      const result = await getCurrentUserWithProfile()
      setUserContext(result)
    } catch (error) {
      console.error("Failed to load user context:", error)
    } finally {
      setLoading(false)
    }
  }

  const getLocationInfo = () => {
    if (!userContext) return null

    const { profile, currentLocation, availableLocations } = userContext

    if (currentLocation?.isAllLocations) {
      return {
        type: "System-wide View",
        current: "All Locations",
        total: availableLocations.length,
        badge: "system",
      }
    }

    if (profile.role === "admin" || profile.role === "office") {
      return {
        type: "All Locations Access",
        current: currentLocation?.name || "No location selected",
        total: availableLocations.length,
        badge: "admin",
      }
    } else {
      return {
        type: "Assigned Location",
        current: currentLocation?.name || "No location assigned",
        total: availableLocations.length,
        badge: "staff",
      }
    }
  }

  return (
    <DashboardLayout currentPath="/dashboard">
      <div className="p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome to your JSO Spa dashboard</p>

          {/* Location Context Info */}
          {!loading && userContext && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Building className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="font-medium text-blue-900">{getLocationInfo()?.current}</p>
                    <p className="text-sm text-blue-700">
                      {getLocationInfo()?.type} • {getLocationInfo()?.total} location(s) available
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    getLocationInfo()?.badge === "admin"
                      ? "destructive"
                      : getLocationInfo()?.badge === "system"
                        ? "default"
                        : "secondary"
                  }
                >
                  {userContext.profile.role.charAt(0).toUpperCase() + userContext.profile.role.slice(1)}
                </Badge>
              </div>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Today's Appointments</p>
                  <p className="text-2xl font-bold text-gray-900">12</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Clients</p>
                  <p className="text-2xl font-bold text-gray-900">248</p>
                </div>
                <Users className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">This Month</p>
                  <p className="text-2xl font-bold text-gray-900">$12,450</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Current Location</p>
                  <p className="text-lg font-bold text-gray-900">
                    {userContext?.currentLocation?.name || "Loading..."}
                  </p>
                </div>
                <MapPin className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates and activities for your current location</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">New appointment scheduled</p>
                    <p className="text-xs text-gray-500">Sarah Johnson - 2:00 PM today</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Treatment completed</p>
                    <p className="text-xs text-gray-500">Michael Brown - Facial treatment</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Consultation pending</p>
                    <p className="text-xs text-gray-500">Emma Davis - Awaiting review</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Frequently used actions for your current location</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                <Button variant="outline" className="justify-start bg-transparent">
                  <Calendar className="h-4 w-4 mr-2" />
                  Schedule New Appointment
                </Button>
                <Button variant="outline" className="justify-start bg-transparent">
                  <Users className="h-4 w-4 mr-2" />
                  Add New Client
                </Button>
                <Button variant="outline" className="justify-start bg-transparent">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  View Reports
                </Button>
                {(userContext?.profile.role === "admin" || userContext?.profile.role === "office") && (
                  <Button variant="outline" className="justify-start bg-transparent">
                    <Building className="h-4 w-4 mr-2" />
                    Manage Locations
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
