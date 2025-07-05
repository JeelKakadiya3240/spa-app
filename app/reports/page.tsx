"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Calendar,
  Star,
  Download,
  RefreshCw,
  Target,
  Award,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState("7d")
  const [loading, setLoading] = useState(false)

  // Sample data - replace with real API calls
  const overviewStats = {
    totalRevenue: 45680,
    revenueChange: 12.5,
    totalAppointments: 234,
    appointmentsChange: 8.3,
    newClients: 45,
    clientsChange: 15.2,
    avgRating: 4.8,
    ratingChange: 0.2,
  }

  const topTreatments = [
    { name: "LED Facial", bookings: 45, revenue: 6750, growth: 12 },
    { name: "HydraFacial", bookings: 38, revenue: 7600, growth: 8 },
    { name: "Laser Hair Removal", bookings: 52, revenue: 9360, growth: 15 },
    { name: "Microneedling", bookings: 22, revenue: 6600, growth: -3 },
    { name: "Chemical Peel", bookings: 31, revenue: 3720, growth: 5 },
  ]

  const clientMetrics = [
    { label: "New Clients", value: 45, change: 15.2, color: "green" },
    { label: "Returning Clients", value: 189, change: 5.8, color: "blue" },
    { label: "Client Retention", value: 87, change: 2.1, color: "purple", isPercentage: true },
    { label: "Avg. Lifetime Value", value: 1250, change: 8.5, color: "orange", isCurrency: true },
  ]

  const recentActivity = [
    {
      id: 1,
      type: "revenue",
      title: "Daily revenue target achieved",
      description: "Exceeded target by 15%",
      time: "2 hours ago",
      icon: Target,
      color: "green",
    },
    {
      id: 2,
      type: "client",
      title: "New client milestone reached",
      description: "45 new clients this week",
      time: "4 hours ago",
      icon: Users,
      color: "blue",
    },
    {
      id: 3,
      type: "rating",
      title: "Customer satisfaction improved",
      description: "Average rating increased to 4.8",
      time: "1 day ago",
      icon: Star,
      color: "yellow",
    },
    {
      id: 4,
      type: "treatment",
      title: "Top performing treatment",
      description: "LED Facial leading in bookings",
      time: "2 days ago",
      icon: Award,
      color: "purple",
    },
  ]

  const getChangeIcon = (change: number) => {
    return change >= 0 ? (
      <TrendingUp className="h-3 w-3 text-green-600" />
    ) : (
      <TrendingDown className="h-3 w-3 text-red-600" />
    )
  }

  const getChangeColor = (change: number) => {
    return change >= 0 ? "text-green-600" : "text-red-600"
  }

  const formatValue = (value: number, isCurrency = false, isPercentage = false) => {
    if (isCurrency) return `$${value.toLocaleString()}`
    if (isPercentage) return `${value}%`
    return value.toLocaleString()
  }

  const getActivityColor = (color: string) => {
    const colorMap = {
      green: "bg-green-100 text-green-600",
      blue: "bg-blue-100 text-blue-600",
      yellow: "bg-yellow-100 text-yellow-600",
      purple: "bg-purple-100 text-purple-600",
      orange: "bg-orange-100 text-orange-600",
    }
    return colorMap[color as keyof typeof colorMap] || "bg-gray-100 text-gray-600"
  }

  return (
    <DashboardLayout currentPath="/reports">
      <div className="space-y-4 md:space-y-6 lg:space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 md:text-2xl lg:text-3xl">Reports & Analytics</h1>
            <p className="text-sm text-gray-600 md:text-base">Track performance and business insights</p>
          </div>
          <div className="flex gap-2">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-32 touch-target">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
                <SelectItem value="1y">Last year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" className="touch-target bg-transparent">
              <RefreshCw className="h-4 w-4 mr-2" />
              <span className="hidden md:inline">Refresh</span>
            </Button>
            <Button variant="outline" className="touch-target bg-transparent">
              <Download className="h-4 w-4 mr-2" />
              <span className="hidden md:inline">Export</span>
            </Button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 lg:gap-6">
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Total Revenue</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">
                    ${overviewStats.totalRevenue.toLocaleString()}
                  </p>
                </div>
                <div className="p-2 bg-green-100 rounded-lg">
                  <DollarSign className="h-4 w-4 text-green-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div
                className={`mt-2 flex items-center gap-1 text-xs md:text-sm ${getChangeColor(overviewStats.revenueChange)}`}
              >
                {getChangeIcon(overviewStats.revenueChange)}
                <span>{Math.abs(overviewStats.revenueChange)}% vs last period</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Appointments</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">{overviewStats.totalAppointments}</p>
                </div>
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Calendar className="h-4 w-4 text-blue-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div
                className={`mt-2 flex items-center gap-1 text-xs md:text-sm ${getChangeColor(overviewStats.appointmentsChange)}`}
              >
                {getChangeIcon(overviewStats.appointmentsChange)}
                <span>{Math.abs(overviewStats.appointmentsChange)}% vs last period</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">New Clients</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">{overviewStats.newClients}</p>
                </div>
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Users className="h-4 w-4 text-purple-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div
                className={`mt-2 flex items-center gap-1 text-xs md:text-sm ${getChangeColor(overviewStats.clientsChange)}`}
              >
                {getChangeIcon(overviewStats.clientsChange)}
                <span>{Math.abs(overviewStats.clientsChange)}% vs last period</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Avg Rating</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">{overviewStats.avgRating}</p>
                </div>
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Star className="h-4 w-4 text-yellow-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div
                className={`mt-2 flex items-center gap-1 text-xs md:text-sm ${getChangeColor(overviewStats.ratingChange)}`}
              >
                {getChangeIcon(overviewStats.ratingChange)}
                <span>+{overviewStats.ratingChange} vs last period</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
            <TabsTrigger value="overview" className="touch-target">
              Overview
            </TabsTrigger>
            <TabsTrigger value="treatments" className="touch-target">
              Treatments
            </TabsTrigger>
            <TabsTrigger value="clients" className="touch-target">
              Clients
            </TabsTrigger>
            <TabsTrigger value="performance" className="touch-target">
              Performance
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 md:space-y-6">
            <div className="grid gap-4 md:gap-6 lg:grid-cols-3">
              {/* Revenue Chart Placeholder */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base md:text-lg">Revenue Trend</CardTitle>
                    <CardDescription className="text-sm">Daily revenue over the selected period</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 md:h-80 flex items-center justify-center bg-gray-50 rounded-lg">
                      <div className="text-center space-y-2">
                        <BarChart3 className="h-12 w-12 text-gray-400 mx-auto" />
                        <p className="text-gray-500">Revenue Chart</p>
                        <p className="text-sm text-gray-400">Chart visualization will be implemented</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              {/* Recent Activity */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base md:text-lg">Recent Activity</CardTitle>
                    <CardDescription className="text-sm">Latest business insights</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {recentActivity.map((activity) => {
                        const Icon = activity.icon
                        return (
                          <div
                            key={activity.id}
                            className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors"
                          >
                            <div className={`p-1.5 rounded-lg ${getActivityColor(activity.color)}`}>
                              <Icon className="h-3 w-3" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-gray-900 leading-tight">{activity.title}</p>
                              <p className="text-xs text-gray-600 mt-1">{activity.description}</p>
                              <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="treatments" className="space-y-4 md:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base md:text-lg">Top Performing Treatments</CardTitle>
                <CardDescription className="text-sm">Most popular treatments by bookings and revenue</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Mobile Card Layout */}
                <div className="space-y-3 md:hidden">
                  {topTreatments.map((treatment, index) => (
                    <div key={treatment.name} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-gray-400">#{index + 1}</span>
                          <h3 className="font-medium text-sm">{treatment.name}</h3>
                        </div>
                        <Badge variant={treatment.growth >= 0 ? "default" : "destructive"} className="text-xs">
                          {treatment.growth >= 0 ? "+" : ""}
                          {treatment.growth}%
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="text-gray-500">Bookings</p>
                          <p className="font-semibold">{treatment.bookings}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Revenue</p>
                          <p className="font-semibold">${treatment.revenue.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {/* Desktop Table Layout */}
                <div className="hidden md:block">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3 font-medium text-sm">Rank</th>
                        <th className="text-left p-3 font-medium text-sm">Treatment</th>
                        <th className="text-left p-3 font-medium text-sm">Bookings</th>
                        <th className="text-left p-3 font-medium text-sm">Revenue</th>
                        <th className="text-left p-3 font-medium text-sm">Growth</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topTreatments.map((treatment, index) => (
                        <tr key={treatment.name} className="border-b hover:bg-gray-50">
                          <td className="p-3">
                            <span className="text-sm font-bold text-gray-400">#{index + 1}</span>
                          </td>
                          <td className="p-3">
                            <p className="font-medium text-sm">{treatment.name}</p>
                          </td>
                          <td className="p-3">
                            <p className="text-sm">{treatment.bookings}</p>
                          </td>
                          <td className="p-3">
                            <p className="text-sm font-medium">${treatment.revenue.toLocaleString()}</p>
                          </td>
                          <td className="p-3">
                            <Badge variant={treatment.growth >= 0 ? "default" : "destructive"} className="text-xs">
                              {treatment.growth >= 0 ? "+" : ""}
                              {treatment.growth}%
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="clients" className="space-y-4 md:space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {clientMetrics.map((metric) => (
                <Card key={metric.label} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4 md:p-6">
                    <div className="space-y-2">
                      <p className="text-xs text-gray-600 md:text-sm">{metric.label}</p>
                      <p className="text-lg font-bold text-gray-900 md:text-2xl">
                        {formatValue(metric.value, metric.isCurrency, metric.isPercentage)}
                      </p>
                      <div
                        className={`mt-2 flex items-center gap-1 text-xs md:text-sm ${getChangeColor(metric.change)}`}
                      >
                        {getChangeIcon(metric.change)}
                        <span>{Math.abs(metric.change)}% vs last period</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="text-base md:text-lg">Client Acquisition</CardTitle>
                <CardDescription className="text-sm">New vs returning client breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 md:h-80 flex items-center justify-center bg-gray-50 rounded-lg">
                  <div className="text-center space-y-2">
                    <Users className="h-12 w-12 text-gray-400 mx-auto" />
                    <p className="text-gray-500">Client Analytics Chart</p>
                    <p className="text-sm text-gray-400">Detailed client metrics visualization</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4 md:space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base md:text-lg">Daily Performance</CardTitle>
                  <CardDescription className="text-sm">Key metrics for today</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Revenue Target</span>
                      <span className="text-sm font-medium">85% achieved</span>
                    </div>
                    <Progress value={85} className="h-2" />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Appointment Capacity</span>
                      <span className="text-sm font-medium">92% utilized</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Client Satisfaction</span>
                      <span className="text-sm font-medium">96% positive</span>
                    </div>
                    <Progress value={96} className="h-2" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base md:text-lg">Weekly Goals</CardTitle>
                  <CardDescription className="text-sm">Progress towards weekly targets</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="p-3 bg-green-50 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">12</p>
                      <p className="text-xs text-green-700">New Clients</p>
                      <p className="text-xs text-gray-500">Goal: 15</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-2xl font-bold text-blue-600">$8.2K</p>
                      <p className="text-xs text-blue-700">Revenue</p>
                      <p className="text-xs text-gray-500">Goal: $10K</p>
                    </div>
                    <div className="p-3 bg-purple-50 rounded-lg">
                      <p className="text-2xl font-bold text-purple-600">89</p>
                      <p className="text-xs text-purple-700">Appointments</p>
                      <p className="text-xs text-gray-500">Goal: 100</p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-lg">
                      <p className="text-2xl font-bold text-orange-600">4.7</p>
                      <p className="text-xs text-orange-700">Avg Rating</p>
                      <p className="text-xs text-gray-500">Goal: 4.5</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
