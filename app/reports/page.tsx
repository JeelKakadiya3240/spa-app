"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  DollarSign,
  Download,
  Filter,
  Eye,
  ArrowUp,
  ArrowDown,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { useState } from "react"

export default function ReportsPage() {
  const [timeRange, setTimeRange] = useState("week")
  const [reportType, setReportType] = useState("overview")

  // Sample data - replace with real API calls
  const metrics = {
    monthlyRevenue: 24580,
    revenueChange: 12,
    totalAppointments: 156,
    appointmentsChange: 8,
    newClients: 23,
    clientsChange: 15,
    growthRate: 18.2,
    growthChange: 3,
  }

  const popularTreatments = [
    { name: "Facial Treatments", bookings: 45, revenue: 6750, change: 12 },
    { name: "Laser Hair Removal", bookings: 32, revenue: 6400, change: -5 },
    { name: "Chemical Peels", bookings: 28, revenue: 5040, change: 8 },
    { name: "Consultations", bookings: 23, revenue: 1725, change: 15 },
    { name: "Microneedling", bookings: 18, revenue: 3960, change: 22 },
  ]

  const recentActivity = [
    { type: "appointment", description: "Sarah Johnson - Facial Treatment", time: "2 hours ago", amount: 150 },
    { type: "client", description: "New client registration - Michael Brown", time: "4 hours ago", amount: null },
    { type: "appointment", description: "Emma Davis - Laser Treatment", time: "6 hours ago", amount: 200 },
    { type: "payment", description: "Payment received - James Wilson", time: "1 day ago", amount: 180 },
  ]

  const getChangeIcon = (change: number) => {
    if (change > 0) {
      return <ArrowUp className="h-3 w-3 text-green-600" />
    } else if (change < 0) {
      return <ArrowDown className="h-3 w-3 text-red-600" />
    }
    return null
  }

  const getChangeColor = (change: number) => {
    if (change > 0) return "text-green-600"
    if (change < 0) return "text-red-600"
    return "text-gray-600"
  }

  return (
    <DashboardLayout currentPath="/reports">
      <div className="space-responsive animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6 md:mb-8">
          <div>
            <h1 className="text-responsive-xl font-bold text-gray-900">Reports & Analytics</h1>
            <p className="text-responsive-sm text-gray-600 mt-1">Business insights and performance metrics</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex gap-2">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32 touch-target">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="quarter">This Quarter</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" className="touch-target bg-transparent">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
            <Button className="touch-target btn-responsive">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid-responsive-4 gap-responsive mb-6 md:mb-8">
          <Card className="animate-slide-up">
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-responsive-xs font-medium text-gray-600">Monthly Revenue</p>
                  <p className="text-responsive-lg font-bold text-gray-900">
                    ${metrics.monthlyRevenue.toLocaleString()}
                  </p>
                  <div className={`flex items-center text-xs mt-1 ${getChangeColor(metrics.revenueChange)}`}>
                    {getChangeIcon(metrics.revenueChange)}
                    <span className="ml-1">+{metrics.revenueChange}% from last month</span>
                  </div>
                </div>
                <div className="p-3 bg-green-100 rounded-full shrink-0">
                  <DollarSign className="h-5 w-5 md:h-6 md:w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-responsive-xs font-medium text-gray-600">Total Appointments</p>
                  <p className="text-responsive-lg font-bold text-gray-900">{metrics.totalAppointments}</p>
                  <div className={`flex items-center text-xs mt-1 ${getChangeColor(metrics.appointmentsChange)}`}>
                    {getChangeIcon(metrics.appointmentsChange)}
                    <span className="ml-1">+{metrics.appointmentsChange}% from last month</span>
                  </div>
                </div>
                <div className="p-3 bg-blue-100 rounded-full shrink-0">
                  <Calendar className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-responsive-xs font-medium text-gray-600">New Clients</p>
                  <p className="text-responsive-lg font-bold text-gray-900">{metrics.newClients}</p>
                  <div className={`flex items-center text-xs mt-1 ${getChangeColor(metrics.clientsChange)}`}>
                    {getChangeIcon(metrics.clientsChange)}
                    <span className="ml-1">+{metrics.clientsChange}% from last month</span>
                  </div>
                </div>
                <div className="p-3 bg-purple-100 rounded-full shrink-0">
                  <Users className="h-5 w-5 md:h-6 md:w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: "0.3s" }}>
            <CardContent className="card-responsive">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-responsive-xs font-medium text-gray-600">Growth Rate</p>
                  <p className="text-responsive-lg font-bold text-gray-900">{metrics.growthRate}%</p>
                  <div className={`flex items-center text-xs mt-1 ${getChangeColor(metrics.growthChange)}`}>
                    {getChangeIcon(metrics.growthChange)}
                    <span className="ml-1">+{metrics.growthChange}% from last month</span>
                  </div>
                </div>
                <div className="p-3 bg-orange-100 rounded-full shrink-0">
                  <TrendingUp className="h-5 w-5 md:h-6 md:w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-responsive mb-6 md:mb-8">
          <Card className="animate-slide-up" style={{ animationDelay: "0.4s" }}>
            <CardHeader className="card-responsive pb-3">
              <CardTitle className="text-responsive-base">Revenue Trends</CardTitle>
              <CardDescription className="text-responsive-xs">Monthly revenue over the past year</CardDescription>
            </CardHeader>
            <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
              <div className="h-48 md:h-64 flex items-center justify-center bg-gray-50 rounded-lg">
                <div className="text-center">
                  <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 text-sm">Chart placeholder</p>
                  <p className="text-xs text-gray-400">Revenue trends would be displayed here</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: "0.5s" }}>
            <CardHeader className="card-responsive pb-3">
              <CardTitle className="text-responsive-base">Popular Treatments</CardTitle>
              <CardDescription className="text-responsive-xs">Most requested treatments this month</CardDescription>
            </CardHeader>
            <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
              <div className="space-y-3 md:space-y-4">
                {popularTreatments.map((treatment, index) => (
                  <div key={treatment.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium truncate">{treatment.name}</p>
                        <Badge variant="outline" className="text-xs shrink-0">
                          #{index + 1}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-600">
                        <span>{treatment.bookings} bookings</span>
                        <span>${treatment.revenue.toLocaleString()} revenue</span>
                      </div>
                    </div>
                    <div className={`flex items-center text-xs ${getChangeColor(treatment.change)} shrink-0`}>
                      {getChangeIcon(treatment.change)}
                      <span className="ml-1">{Math.abs(treatment.change)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="animate-slide-up" style={{ animationDelay: "0.6s" }}>
          <CardHeader className="card-responsive pb-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-responsive-base">Recent Activity</CardTitle>
                <CardDescription className="text-responsive-xs">
                  Latest business activities and transactions
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" className="touch-target bg-transparent">
                <Eye className="h-4 w-4 mr-2" />
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
            <div className="space-y-3 md:space-y-4">
              {recentActivity.map((activity, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        activity.type === "appointment"
                          ? "bg-blue-500"
                          : activity.type === "client"
                            ? "bg-green-500"
                            : activity.type === "payment"
                              ? "bg-purple-500"
                              : "bg-gray-500"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{activity.description}</p>
                      <p className="text-xs text-gray-500">{activity.time}</p>
                    </div>
                  </div>
                  {activity.amount && (
                    <div className="text-sm font-medium text-gray-900 shrink-0">${activity.amount}</div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
