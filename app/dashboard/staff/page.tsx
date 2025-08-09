"use client"

import { requireAuth } from "@/lib/server-auth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Users, Clock, Scissors } from "lucide-react"

export const dynamic = "force-dynamic"

export default async function StaffDashboard() {
  const { user, role } = await requireAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Staff Dashboard</h1>
              <p className="mt-1 text-sm text-gray-500">Your daily tasks and appointments</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user.email}</p>
                <div className="flex items-center justify-end mt-1">
                  <Badge className="bg-green-100 text-green-800">{role || "staff"}</Badge>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Staff Actions */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="mr-2 h-5 w-5" />
                  My Appointments
                </CardTitle>
                <CardDescription>View your scheduled appointments</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => (window.location.href = "/appointments")}>
                  View My Schedule
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="mr-2 h-5 w-5" />
                  Client Lookup
                </CardTitle>
                <CardDescription>Search and view client information</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => (window.location.href = "/clients")}>
                  Client Search
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="mr-2 h-5 w-5" />
                  Time Clock
                </CardTitle>
                <CardDescription>Clock in/out and view your hours</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => (window.location.href = "/staff-scheduling")}>
                  Time Clock
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Scissors className="mr-2 h-5 w-5" />
                  Treatment Guide
                </CardTitle>
                <CardDescription>View treatment procedures and information</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => (window.location.href = "/treatments")}>
                  Treatment Guide
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="mr-2 h-5 w-5" />
                  Book Appointment
                </CardTitle>
                <CardDescription>Schedule new client appointments</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => (window.location.href = "/booking")}>
                  New Booking
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="mr-2 h-5 w-5" />
                  New Client Form
                </CardTitle>
                <CardDescription>Register new clients</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => (window.location.href = "/first-visit")}>
                  New Client
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Today's Schedule */}
          <Card>
            <CardHeader>
              <CardTitle>Today's Schedule</CardTitle>
              <CardDescription>Your appointments for today</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center text-gray-500">
                  <Calendar className="mx-auto h-12 w-12 mb-2" />
                  <p>No appointments scheduled for today</p>
                  <p className="text-sm">Check back later or view your full schedule</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
