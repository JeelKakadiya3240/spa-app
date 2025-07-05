"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Users, Calendar, DollarSign, TrendingUp, Clock, MapPin } from "lucide-react"

export default function DashboardPage() {
  return (
    <DashboardLayout currentPath="/dashboard">
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Welcome to JSO Spa</h1>
          <p className="text-muted-foreground">
            Here's an overview of your spa management system. Monitor appointments, clients, and business metrics.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">1,234</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">+12%</span> from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">23</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-blue-600">8 completed</span>, 15 remaining
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">$45,231</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">+8%</span> from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Growth Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">+15.2%</div>
              <p className="text-xs text-muted-foreground">Compared to last quarter</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity & Quick Actions */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Appointments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Recent Appointments
              </CardTitle>
              <CardDescription>Latest appointments and their status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                {
                  client: "Sarah Johnson",
                  treatment: "LED Facial",
                  time: "2:00 PM",
                  status: "completed",
                },
                {
                  client: "Mike Chen",
                  treatment: "Microneedling",
                  time: "3:30 PM",
                  status: "in-progress",
                },
                {
                  client: "Emma Davis",
                  treatment: "Chemical Peel",
                  time: "4:15 PM",
                  status: "scheduled",
                },
              ].map((appointment, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="space-y-1">
                    <p className="font-medium">{appointment.client}</p>
                    <p className="text-sm text-muted-foreground">{appointment.treatment}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-sm font-medium">{appointment.time}</p>
                    <Badge
                      variant={
                        appointment.status === "completed"
                          ? "default"
                          : appointment.status === "in-progress"
                            ? "secondary"
                            : "outline"
                      }
                      className="text-xs"
                    >
                      {appointment.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full justify-start gap-3 h-12 bg-transparent" variant="outline">
                <Calendar className="h-5 w-5" />
                Schedule New Appointment
              </Button>
              <Button className="w-full justify-start gap-3 h-12 bg-transparent" variant="outline">
                <Users className="h-5 w-5" />
                Add New Client
              </Button>
              <Button className="w-full justify-start gap-3 h-12 bg-transparent" variant="outline">
                <MapPin className="h-5 w-5" />
                First Visit Form
              </Button>
              <Button className="w-full justify-start gap-3 h-12 bg-transparent" variant="outline">
                <TrendingUp className="h-5 w-5" />
                View Reports
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* System Status */}
        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Current system health and notifications</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-green-600">
              <div className="h-2 w-2 rounded-full bg-green-600"></div>
              <span className="text-sm font-medium">All systems operational</span>
            </div>
            <p className="text-sm text-muted-foreground mt-2">Last updated: {new Date().toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
