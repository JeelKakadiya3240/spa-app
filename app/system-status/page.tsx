"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Activity,
  Database,
  Users,
  MapPin,
  Stethoscope,
  Calendar,
  UserCheck,
  Building,
  Package,
  ShoppingCart,
  Clock,
  TrendingUp,
  Settings,
  HelpCircle,
} from "lucide-react"

interface ApiStatus {
  name: string
  endpoint: string
  status: "success" | "error" | "loading"
  responseTime?: number
  error?: string
  data?: any
  icon: any
}

interface SystemStats {
  totalRecords: number
  apiHealth: number
  totalApis: number
  errors: number
  warnings: number
  lastUpdated: string
}

export default function SystemStatusPage() {
  const [apiStatuses, setApiStatuses] = useState<ApiStatus[]>([])
  const [systemStats, setSystemStats] = useState<SystemStats>({
    totalRecords: 0,
    apiHealth: 0,
    totalApis: 0,
    errors: 0,
    warnings: 0,
    lastUpdated: new Date().toLocaleString(),
  })
  const [isLoading, setIsLoading] = useState(false)

  const apis: Omit<ApiStatus, "status" | "responseTime" | "error" | "data">[] = [
    { name: "Users", endpoint: "/api/users", icon: Users },
    { name: "Locations", endpoint: "/api/locations", icon: MapPin },
    { name: "Treatments", endpoint: "/api/treatments", icon: Stethoscope },
    { name: "Appointments", endpoint: "/api/appointments", icon: Calendar },
    { name: "Clients", endpoint: "/api/clients", icon: UserCheck },
    { name: "Rooms", endpoint: "/api/rooms", icon: Building },
    { name: "Room Bookings", endpoint: "/api/room-bookings", icon: Calendar },
    { name: "Equipment", endpoint: "/api/equipment", icon: Settings },
    { name: "Products", endpoint: "/api/products", icon: ShoppingCart },
    { name: "Packages", endpoint: "/api/packages", icon: Package },
    { name: "Room Types", endpoint: "/api/room-types", icon: Building },
  ]

  const testAllApis = async () => {
    setIsLoading(true)
    const results: ApiStatus[] = []
    let totalRecords = 0
    let successCount = 0

    for (const api of apis) {
      const startTime = Date.now()
      try {
        const response = await fetch(api.endpoint)
        const responseTime = Date.now() - startTime
        const data = await response.json()

        if (response.ok) {
          const recordCount = data.data?.length || data.count || 0
          totalRecords += recordCount
          successCount++

          results.push({
            ...api,
            status: "success",
            responseTime,
            data: data.data ? data.data.slice(0, 2) : null, // Show first 2 records
          })
        } else {
          results.push({
            ...api,
            status: "error",
            responseTime,
            error: data.error || `HTTP ${response.status}`,
            data: data,
          })
        }
      } catch (error) {
        results.push({
          ...api,
          status: "error",
          responseTime: Date.now() - startTime,
          error: error instanceof Error ? error.message : "Network error",
        })
      }
    }

    const errors = results.filter((r) => r.status === "error").length
    const warnings = results.filter(
      (r) => r.status === "success" && (!r.data || (Array.isArray(r.data) && r.data.length === 0)),
    ).length

    setApiStatuses(results)
    setSystemStats({
      totalRecords,
      apiHealth: Math.round((successCount / apis.length) * 100),
      totalApis: apis.length,
      errors,
      warnings,
      lastUpdated: new Date().toLocaleString(),
    })
    setIsLoading(false)
  }

  useEffect(() => {
    testAllApis()
  }, [])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            Success
          </Badge>
        )
      case "error":
        return (
          <Badge className="bg-red-100 text-red-800 border-red-200">
            <XCircle className="w-3 h-3 mr-1" />
            Error
          </Badge>
        )
      case "loading":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
            <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
            Loading
          </Badge>
        )
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-muted-foreground">Complete system health and diagnostics dashboard</p>
        </div>
        <Button onClick={testAllApis} disabled={isLoading} className="flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="detailed">Detailed Diagnostics</TabsTrigger>
          <TabsTrigger value="solutions">Solutions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* System Health Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Health</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{systemStats.apiHealth}%</div>
                <p className="text-xs text-muted-foreground">
                  {systemStats.totalApis - systemStats.errors}/{systemStats.totalApis} APIs healthy
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Records</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{systemStats.totalRecords.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">Across all system entities</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Errors</CardTitle>
                <XCircle className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{systemStats.errors}</div>
                <p className="text-xs text-muted-foreground">Need attention</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Warnings</CardTitle>
                <AlertCircle className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">{systemStats.warnings}</div>
                <p className="text-xs text-muted-foreground">May need data</p>
              </CardContent>
            </Card>
          </div>

          {/* API Status Grid */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                API Health Status
              </CardTitle>
              <CardDescription>Real-time status of all system APIs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {apiStatuses.map((api) => {
                  const IconComponent = api.icon
                  return (
                    <div key={api.name} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <IconComponent className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{api.name}</div>
                          {api.responseTime && (
                            <div className="text-sm text-muted-foreground">{api.responseTime}ms</div>
                          )}
                        </div>
                      </div>
                      {getStatusBadge(api.status)}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Last Updated */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Last Updated: {systemStats.lastUpdated}</span>
                </div>
                <Button variant="outline" size="sm" onClick={testAllApis} disabled={isLoading}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                  Refresh Data
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="detailed" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Detailed API Diagnostics</CardTitle>
              <CardDescription>Comprehensive information about each API endpoint</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {apiStatuses.map((api) => {
                const IconComponent = api.icon
                return (
                  <div key={api.name} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <IconComponent className="w-5 h-5" />
                        <div>
                          <h3 className="font-semibold">{api.name}</h3>
                          <p className="text-sm text-muted-foreground">{api.endpoint}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {api.responseTime && <Badge variant="outline">{api.responseTime}ms</Badge>}
                        {getStatusBadge(api.status)}
                      </div>
                    </div>

                    {api.error && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Error:</strong> {api.error}
                        </AlertDescription>
                      </Alert>
                    )}

                    {api.data && Array.isArray(api.data) && api.data.length > 0 && (
                      <div className="bg-muted p-3 rounded text-sm">
                        <strong>Sample Data:</strong>
                        <pre className="mt-2 text-xs overflow-x-auto">{JSON.stringify(api.data[0], null, 2)}</pre>
                      </div>
                    )}

                    {api.status === "success" && (!api.data || (Array.isArray(api.data) && api.data.length === 0)) && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          API is working but no data found. Consider running the sample data script.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="solutions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5" />
                Troubleshooting & Solutions
              </CardTitle>
              <CardDescription>Common issues and their solutions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Common Issues</h3>

                <div className="border rounded-lg p-4">
                  <h4 className="font-medium text-red-600 mb-2">API Errors (HTTP 403, 500, etc.)</h4>
                  <p className="text-sm text-muted-foreground mb-3">APIs returning error responses</p>
                  <div className="space-y-2 text-sm">
                    <p>
                      <strong>Possible Causes:</strong>
                    </p>
                    <ul className="list-disc list-inside ml-4 space-y-1">
                      <li>Missing environment variables (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)</li>
                      <li>Database connection issues</li>
                      <li>Missing database tables or incorrect permissions</li>
                    </ul>
                    <p>
                      <strong>Solutions:</strong>
                    </p>
                    <ul className="list-disc list-inside ml-4 space-y-1">
                      <li>Check environment variables in your deployment settings</li>
                      <li>Verify Supabase connection and credentials</li>
                      <li>Run database setup scripts to create missing tables</li>
                    </ul>
                  </div>
                </div>

                <div className="border rounded-lg p-4">
                  <h4 className="font-medium text-yellow-600 mb-2">No Data Found</h4>
                  <p className="text-sm text-muted-foreground mb-3">APIs working but returning empty results</p>
                  <div className="space-y-2 text-sm">
                    <p>
                      <strong>Solution:</strong>
                    </p>
                    <ul className="list-disc list-inside ml-4 space-y-1">
                      <li>Run the sample data population script</li>
                      <li>Add data manually through the admin interface</li>
                      <li>Check if data was accidentally deleted</li>
                    </ul>
                  </div>
                </div>

                <div className="border rounded-lg p-4">
                  <h4 className="font-medium text-blue-600 mb-2">Slow Response Times</h4>
                  <p className="text-sm text-muted-foreground mb-3">APIs responding slowly (&gt;1000ms)</p>
                  <div className="space-y-2 text-sm">
                    <p>
                      <strong>Solutions:</strong>
                    </p>
                    <ul className="list-disc list-inside ml-4 space-y-1">
                      <li>Check database performance and indexing</li>
                      <li>Optimize queries to reduce data fetching</li>
                      <li>Consider database connection pooling</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Quick Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button variant="outline" className="justify-start bg-transparent" asChild>
                    <a href="/user-guide">
                      <HelpCircle className="w-4 h-4 mr-2" />
                      View User Guide
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start bg-transparent" asChild>
                    <a href="/test-all-apis">
                      <Activity className="w-4 h-4 mr-2" />
                      Run API Tests
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start bg-transparent" asChild>
                    <a href="/system-overview">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      System Overview
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-start bg-transparent" asChild>
                    <a href="/admin/management">
                      <Settings className="w-4 h-4 mr-2" />
                      Admin Management
                    </a>
                  </Button>
                </div>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Need Help?</strong> If you're still experiencing issues after trying these solutions, check
                  the user guide for detailed setup instructions or review the system logs for more information.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
