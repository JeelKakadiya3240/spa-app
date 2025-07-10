"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  DollarSign,
  Users,
  Package,
  AlertTriangle,
  Activity,
  RefreshCw,
  Download,
  Bell,
  CheckCircle,
  Clock,
  BarChart3,
} from "lucide-react"
import {
  getPackagePerformance,
  getMonthlyRevenue,
  getExpirationAlerts,
  getDashboardSummary,
  generateExpirationAlerts,
  handleExpirationAlert,
  type PackagePerformance,
  type RevenueMetrics,
  type ExpirationAlert,
} from "@/lib/analytics"
import { getAllLocations, type Location } from "@/lib/locations"
import { toast } from "@/hooks/use-toast"

interface PackageAnalyticsDashboardProps {
  onRefresh?: () => void
}

export function PackageAnalyticsDashboard({ onRefresh }: PackageAnalyticsDashboardProps) {
  const [performance, setPerformance] = useState<PackagePerformance[]>([])
  const [revenue, setRevenue] = useState<RevenueMetrics[]>([])
  const [alerts, setAlerts] = useState<ExpirationAlert[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [timeRange, setTimeRange] = useState<string>("6")
  const [error, setError] = useState<string | null>(null)

  // Dashboard summary state
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    totalPackagesSold: 0,
    activeClients: 0,
    expiringPackages: 0,
    utilizationRate: 0,
    topPerformingPackage: "N/A",
    recentAlerts: 0,
  })

  useEffect(() => {
    loadData()
  }, [selectedLocation, timeRange])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [performanceData, revenueData, alertsData, locationsData, summaryData] = await Promise.all([
        getPackagePerformance({
          locationId: selectedLocation === "all" ? undefined : selectedLocation,
        }),
        getMonthlyRevenue({
          locationId: selectedLocation === "all" ? undefined : selectedLocation,
          months: Number.parseInt(timeRange),
        }),
        getExpirationAlerts({
          locationId: selectedLocation === "all" ? undefined : selectedLocation,
          isHandled: false,
        }),
        getAllLocations(),
        getDashboardSummary(),
      ])

      setPerformance(performanceData)
      setRevenue(revenueData)
      setAlerts(alertsData)
      setSummary(summaryData)

      if (locationsData.success && locationsData.locations) {
        setLocations(locationsData.locations)
      }
    } catch (err) {
      console.error("Error loading analytics data:", err)
      setError(err instanceof Error ? err.message : "Failed to load analytics data")
      toast({
        title: "Error",
        description: "Failed to load analytics data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateAlerts = async () => {
    try {
      const alertCount = await generateExpirationAlerts()
      toast({
        title: "Alerts Generated",
        description: `Generated ${alertCount} new expiration alerts`,
      })
      loadData()
    } catch (err) {
      console.error("Error generating alerts:", err)
      toast({
        title: "Error",
        description: "Failed to generate alerts",
        variant: "destructive",
      })
    }
  }

  const handleAlertAction = async (alertId: string, action: string, notes?: string) => {
    try {
      await handleExpirationAlert(alertId, action, notes)
      toast({
        title: "Alert Updated",
        description: `Alert marked as ${action}`,
      })
      loadData()
    } catch (err) {
      console.error("Error handling alert:", err)
      toast({
        title: "Error",
        description: "Failed to update alert",
        variant: "destructive",
      })
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  const formatPercentage = (value: number) => {
    return `${Math.round(value)}%`
  }

  const getAlertTypeColor = (type: string) => {
    switch (type) {
      case "expiring_soon":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "expired":
        return "bg-red-100 text-red-800 border-red-200"
      case "unused_sessions":
        return "bg-blue-100 text-blue-800 border-blue-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const chartColors = ["#8884d8", "#82ca9d", "#ffc658", "#ff7300", "#8dd1e1", "#d084d0"]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <span className="ml-2 text-sm text-muted-foreground">Loading analytics...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Package Analytics</h2>
          <p className="text-muted-foreground">Track package performance, revenue, and client engagement</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleGenerateAlerts} size="sm">
            <Bell className="h-4 w-4 mr-2" />
            Generate Alerts
          </Button>
          <Button variant="outline" onClick={loadData} size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <div className="flex gap-4">
        <Select value={selectedLocation} onValueChange={setSelectedLocation}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Locations</SelectItem>
            {locations.map((location) => (
              <SelectItem key={location.id} value={location.id}>
                {location.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select time range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">Last 3 months</SelectItem>
            <SelectItem value="6">Last 6 months</SelectItem>
            <SelectItem value="12">Last 12 months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">{formatCurrency(summary.totalRevenue)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Packages Sold</p>
                <p className="text-2xl font-bold">{summary.totalPackagesSold}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Clients</p>
                <p className="text-2xl font-bold">{summary.activeClients}</p>
              </div>
              <Users className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Utilization Rate</p>
                <p className="text-2xl font-bold">{formatPercentage(summary.utilizationRate)}</p>
              </div>
              <Activity className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="alerts">
            Alerts
            {alerts.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {alerts.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Revenue Trend
                </CardTitle>
                <CardDescription>Monthly revenue over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={revenue}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="month"
                      tickFormatter={(value) => new Date(value).toLocaleDateString("en-US", { month: "short" })}
                    />
                    <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip
                      formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                      labelFormatter={(value) =>
                        new Date(value).toLocaleDateString("en-US", { month: "long", year: "numeric" })
                      }
                    />
                    <Line type="monotone" dataKey="revenue" stroke="#8884d8" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Package Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Packages</CardTitle>
                <CardDescription>By total revenue</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={performance.slice(0, 5)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="package_name" angle={-45} textAnchor="end" height={80} />
                    <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip formatter={(value: number) => [formatCurrency(value), "Revenue"]} />
                    <Bar dataKey="total_revenue" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Top Package</p>
                  <p className="text-lg font-semibold">{summary.topPerformingPackage}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Expiring Soon</p>
                  <p className="text-lg font-semibold text-orange-600">{summary.expiringPackages}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Recent Alerts</p>
                  <p className="text-lg font-semibold text-red-600">{summary.recentAlerts}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Package Performance Details</CardTitle>
              <CardDescription>Detailed performance metrics for all packages</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {performance.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No performance data available</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-2">Package</th>
                          <th className="text-left p-2">Location</th>
                          <th className="text-right p-2">Sold</th>
                          <th className="text-right p-2">Revenue</th>
                          <th className="text-right p-2">Avg Price</th>
                          <th className="text-right p-2">Utilization</th>
                          <th className="text-right p-2">Clients</th>
                        </tr>
                      </thead>
                      <tbody>
                        {performance.map((pkg, index) => (
                          <tr key={index} className="border-b hover:bg-muted/50">
                            <td className="p-2 font-medium">{pkg.package_name}</td>
                            <td className="p-2 text-muted-foreground">{pkg.location_name}</td>
                            <td className="p-2 text-right">{pkg.total_sold}</td>
                            <td className="p-2 text-right">{formatCurrency(pkg.total_revenue)}</td>
                            <td className="p-2 text-right">{formatCurrency(pkg.average_sale_price)}</td>
                            <td className="p-2 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <span>{formatPercentage(pkg.utilization_percentage)}</span>
                                <div className="w-16 h-2 bg-gray-200 rounded-full">
                                  <div
                                    className="h-2 bg-blue-500 rounded-full"
                                    style={{ width: `${Math.min(pkg.utilization_percentage, 100)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="p-2 text-right">{pkg.unique_clients}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Revenue Breakdown</CardTitle>
                <CardDescription>Revenue by month and package</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={revenue}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="month"
                      tickFormatter={(value) => new Date(value).toLocaleDateString("en-US", { month: "short" })}
                    />
                    <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip
                      formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                      labelFormatter={(value) =>
                        new Date(value).toLocaleDateString("en-US", { month: "long", year: "numeric" })
                      }
                    />
                    <Bar dataKey="revenue" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Revenue Distribution</CardTitle>
                <CardDescription>Revenue by package type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={performance.slice(0, 6)}
                      dataKey="total_revenue"
                      nameKey="package_name"
                      cx="50%"
                      cy="50%"
                      outerRadius={120}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {performance.slice(0, 6).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Expiration Alerts
              </CardTitle>
              <CardDescription>Packages requiring attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {alerts.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <p className="text-muted-foreground">No alerts at this time</p>
                    <p className="text-sm text-muted-foreground">All packages are in good standing</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {alerts.map((alert) => (
                      <div key={alert.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-medium">{alert.client_name}</h4>
                              <Badge className={getAlertTypeColor(alert.alert_type)}>
                                {alert.alert_type.replace("_", " ")}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground space-y-1">
                              <p>Package: {alert.package_name}</p>
                              <p>Location: {alert.location_name}</p>
                              <p className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {alert.days_until_expiration > 0
                                  ? `Expires in ${alert.days_until_expiration} days`
                                  : `Expired ${Math.abs(alert.days_until_expiration)} days ago`}
                              </p>
                              <p>Sessions remaining: {alert.sessions_remaining}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleAlertAction(alert.id, "contacted", "Client contacted about expiration")
                              }
                            >
                              Mark Contacted
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAlertAction(alert.id, "extended", "Package extended")}
                            >
                              Extend
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAlertAction(alert.id, "ignored", "Alert dismissed")}
                            >
                              Dismiss
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
