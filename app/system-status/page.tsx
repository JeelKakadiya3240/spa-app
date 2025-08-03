"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  Database,
  Server,
  Activity,
  AlertTriangle,
  ExternalLink,
} from "lucide-react"

interface ApiStatus {
  name: string
  endpoint: string
  status: "success" | "error" | "loading"
  recordCount: number
  responseTime: number
  error?: string
  sampleData?: any[]
}

export default function SystemStatusPage() {
  const [apiStatuses, setApiStatuses] = useState<ApiStatus[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  const apiEndpoints = [
    { name: "Locations", endpoint: "/api/locations" },
    { name: "Users", endpoint: "/api/users" },
    { name: "Clients", endpoint: "/api/clients" },
    { name: "Treatments", endpoint: "/api/treatments" },
    { name: "Treatment Categories", endpoint: "/api/treatment-categories" },
    { name: "Appointments", endpoint: "/api/appointments" },
    { name: "Room Bookings", endpoint: "/api/room-bookings" },
    { name: "Rooms", endpoint: "/api/rooms" },
    { name: "Room Types", endpoint: "/api/room-types" },
    { name: "Equipment", endpoint: "/api/equipment" },
    { name: "Products", endpoint: "/api/products" },
    { name: "Product Inventory", endpoint: "/api/products/inventory" },
  ]

  const checkApiStatus = async (endpoint: { name: string; endpoint: string }): Promise<ApiStatus> => {
    const startTime = Date.now()

    try {
      const response = await fetch(endpoint.endpoint)
      const responseTime = Date.now() - startTime

      if (!response.ok) {
        return {
          name: endpoint.name,
          endpoint: endpoint.endpoint,
          status: "error",
          recordCount: 0,
          responseTime,
          error: `HTTP ${response.status}: ${response.statusText}`,
        }
      }

      const data = await response.json()
      const recordCount = Array.isArray(data) ? data.length : data.data ? data.data.length : 0
      const sampleData = Array.isArray(data) ? data.slice(0, 3) : data.data ? data.data.slice(0, 3) : []

      return {
        name: endpoint.name,
        endpoint: endpoint.endpoint,
        status: "success",
        recordCount,
        responseTime,
        sampleData,
      }
    } catch (error) {
      return {
        name: endpoint.name,
        endpoint: endpoint.endpoint,
        status: "error",
        recordCount: 0,
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }
  }

  const refreshStatus = async () => {
    setIsLoading(true)
    const statuses = await Promise.all(apiEndpoints.map(checkApiStatus))
    setApiStatuses(statuses)
    setLastRefresh(new Date())
    setIsLoading(false)
  }

  useEffect(() => {
    refreshStatus()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "loading":
        return <Clock className="h-5 w-5 text-yellow-500" />
      default:
        return <Minus className="h-5 w-5 text-gray-500" />
    }
  }

  const getResponseTimeColor = (responseTime: number) => {
    if (responseTime < 200) return "text-green-600"
    if (responseTime < 500) return "text-yellow-600"
    return "text-red-600"
  }

  const getResponseTimeTrend = (responseTime: number) => {
    if (responseTime < 200) return <TrendingUp className="h-4 w-4 text-green-500" />
    if (responseTime < 500) return <Minus className="h-4 w-4 text-yellow-500" />
    return <TrendingDown className="h-4 w-4 text-red-500" />
  }

  const calculateOverallHealth = () => {
    if (apiStatuses.length === 0) return 0

    const successfulApis = apiStatuses.filter((api) => api.status === "success").length
    const apisHealth = (successfulApis / apiStatuses.length) * 100

    const avgResponseTime = apiStatuses.reduce((sum, api) => sum + api.responseTime, 0) / apiStatuses.length
    const performanceHealth =
      avgResponseTime < 200 ? 100 : avgResponseTime < 500 ? 75 : avgResponseTime < 1000 ? 50 : 25

    const totalRecords = apiStatuses.reduce((sum, api) => sum + api.recordCount, 0)
    const databaseHealth = totalRecords > 50 ? 100 : totalRecords > 20 ? 75 : totalRecords > 0 ? 50 : 0

    return Math.round((apisHealth + performanceHealth + databaseHealth) / 3)
  }

  const categorizeIssues = () => {
    const issues = {
      database: apiStatuses.filter((api) => api.error?.includes("connection") || api.error?.includes("database")),
      empty: apiStatuses.filter((api) => api.recordCount === 0 && api.status === "success"),
      slow: apiStatuses.filter((api) => api.responseTime > 500),
      auth: apiStatuses.filter((api) => api.error?.includes("401") || api.error?.includes("403")),
    }
    return issues
  }

  const overallHealth = calculateOverallHealth()
  const totalRecords = apiStatuses.reduce((sum, api) => sum + api.recordCount, 0)
  const avgResponseTime =
    apiStatuses.length > 0
      ? Math.round(apiStatuses.reduce((sum, api) => sum + api.responseTime, 0) / apiStatuses.length)
      : 0
  const successfulApis = apiStatuses.filter((api) => api.status === "success").length
  const issues = categorizeIssues()

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Status Dashboard</h1>
          <p className="text-muted-foreground">Real-time monitoring of all system components and APIs</p>
        </div>
        <Button onClick={refreshStatus} disabled={isLoading} className="gap-2">
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh Status
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="detailed">Detailed Diagnostics</TabsTrigger>
          <TabsTrigger value="solutions">Solutions & Troubleshooting</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Health Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overall Health</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overallHealth}%</div>
                <p className="text-xs text-muted-foreground">System performance score</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">API Health</CardTitle>
                <Server className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {apiStatuses.length > 0 ? Math.round((successfulApis / apiStatuses.length) * 100) : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {successfulApis}/{apiStatuses.length} APIs operational
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Performance</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${getResponseTimeColor(avgResponseTime)}`}>{avgResponseTime}ms</div>
                <p className="text-xs text-muted-foreground">Average response time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Database Health</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalRecords}</div>
                <p className="text-xs text-muted-foreground">Total records across all tables</p>
              </CardContent>
            </Card>
          </div>

          {/* API Status Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading
              ? Array.from({ length: 12 }).map((_, i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-4 w-24" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-8 w-16 mb-2" />
                      <Skeleton className="h-4 w-20" />
                    </CardContent>
                  </Card>
                ))
              : apiStatuses.map((api, index) => (
                  <Card key={index} className={`${api.status === "error" ? "border-red-200" : ""}`}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        {getStatusIcon(api.status)}
                        {api.name}
                      </CardTitle>
                      <Badge variant={api.recordCount > 0 ? "default" : "secondary"}>{api.recordCount}</Badge>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className={`text-sm font-medium ${getResponseTimeColor(api.responseTime)}`}>
                          {api.responseTime}ms
                        </div>
                        {getResponseTimeTrend(api.responseTime)}
                      </div>
                      {api.error && (
                        <Alert className="mt-2">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription className="text-xs">{api.error}</AlertDescription>
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                ))}
          </div>

          {/* Last Refresh Info */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Last refreshed: {lastRefresh.toLocaleTimeString()}</span>
                <span>Auto-refresh: Manual</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="detailed" className="space-y-6">
          <div className="grid gap-6">
            {apiStatuses.map((api, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {getStatusIcon(api.status)}
                    {api.name}
                    <Badge variant={api.status === "success" ? "default" : "destructive"}>{api.status}</Badge>
                  </CardTitle>
                  <CardDescription>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{api.endpoint}</code>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <div className="text-sm font-medium">Records</div>
                      <div className="text-2xl font-bold">
                        <Badge variant={api.recordCount > 0 ? "default" : "secondary"}>{api.recordCount}</Badge>
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">Response Time</div>
                      <div className={`text-2xl font-bold ${getResponseTimeColor(api.responseTime)}`}>
                        {api.responseTime}ms
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">Status</div>
                      <div className="text-2xl font-bold">{api.status === "success" ? "✅" : "❌"}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">Performance</div>
                      <div className="text-2xl">{getResponseTimeTrend(api.responseTime)}</div>
                    </div>
                  </div>

                  {api.error && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        <strong>Error:</strong> {api.error}
                      </AlertDescription>
                    </Alert>
                  )}

                  {api.sampleData && api.sampleData.length > 0 && (
                    <div>
                      <div className="text-sm font-medium mb-2">Sample Data (First 3 records):</div>
                      <pre className="text-xs bg-muted p-3 rounded overflow-x-auto">
                        {JSON.stringify(api.sampleData, null, 2)}
                      </pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="solutions" className="space-y-6">
          <div className="grid gap-6">
            {/* Issue Categories */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="border-red-200">
                <CardHeader>
                  <CardTitle className="text-red-600 flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    Database Connection Issues
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {issues.database.length > 0 ? (
                    <ul className="space-y-2">
                      {issues.database.map((api, i) => (
                        <li key={i} className="text-sm">
                          • {api.name}: {api.error}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No database connection issues detected.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-yellow-200">
                <CardHeader>
                  <CardTitle className="text-yellow-600 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5" />
                    Empty Data Sets
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {issues.empty.length > 0 ? (
                    <ul className="space-y-2">
                      {issues.empty.map((api, i) => (
                        <li key={i} className="text-sm">
                          • {api.name}: 0 records found
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">All APIs returning data successfully.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-blue-200">
                <CardHeader>
                  <CardTitle className="text-blue-600 flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Slow Response Times
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {issues.slow.length > 0 ? (
                    <ul className="space-y-2">
                      {issues.slow.map((api, i) => (
                        <li key={i} className="text-sm">
                          • {api.name}: {api.responseTime}ms
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">All APIs responding within acceptable time limits.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-green-200">
                <CardHeader>
                  <CardTitle className="text-green-600 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5" />
                    Authentication Errors
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {issues.auth.length > 0 ? (
                    <ul className="space-y-2">
                      {issues.auth.map((api, i) => (
                        <li key={i} className="text-sm">
                          • {api.name}: {api.error}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No authentication issues detected.</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common maintenance and troubleshooting actions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button variant="outline" className="gap-2 bg-transparent" asChild>
                    <a href="/system-overview" target="_blank" rel="noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      System Overview
                    </a>
                  </Button>
                  <Button variant="outline" className="gap-2 bg-transparent" asChild>
                    <a href="/test-all-apis" target="_blank" rel="noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      Test All APIs
                    </a>
                  </Button>
                  <Button variant="outline" className="gap-2 bg-transparent" asChild>
                    <a href="/user-guide" target="_blank" rel="noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      User Guide
                    </a>
                  </Button>
                  <Button variant="outline" className="gap-2 bg-transparent" onClick={refreshStatus}>
                    <RefreshCw className="h-4 w-4" />
                    Refresh All
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
