"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Database,
  Server,
  Activity,
  Users,
  MapPin,
  Stethoscope,
  Calendar,
  Building2,
  Package,
  ShoppingCart,
} from "lucide-react"

interface SystemCheck {
  name: string
  status: "success" | "error" | "warning" | "loading"
  message: string
  details?: any
  count?: number
  responseTime?: number
}

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const systemChecks = [
    { name: "Users", endpoint: "/api/users", icon: Users },
    { name: "Locations", endpoint: "/api/locations", icon: MapPin },
    { name: "Treatments", endpoint: "/api/treatments", icon: Stethoscope },
    { name: "Appointments", endpoint: "/api/appointments", icon: Calendar },
    { name: "Clients", endpoint: "/api/clients", icon: Users },
    { name: "Rooms", endpoint: "/api/rooms", icon: Building2 },
    { name: "Room Bookings", endpoint: "/api/room-bookings", icon: Building2 },
    { name: "Packages", endpoint: "/api/packages", icon: Package },
    { name: "Products", endpoint: "/api/products", icon: ShoppingCart },
  ]

  const runSystemCheck = async () => {
    setIsLoading(true)
    const results: SystemCheck[] = []

    for (const check of systemChecks) {
      const startTime = Date.now()

      try {
        const response = await fetch(check.endpoint)
        const responseTime = Date.now() - startTime
        const data = await response.json()

        let count = 0
        let status: "success" | "error" | "warning" = "success"
        let message = "OK"

        if (!response.ok) {
          status = "error"
          message = `HTTP ${response.status}: ${data.error || "Request failed"}`
        } else {
          // Determine count based on response structure
          if (data.success && Array.isArray(data.data)) {
            count = data.data.length
          } else if (Array.isArray(data)) {
            count = data.length
          } else if (data.count !== undefined) {
            count = data.count
          }

          if (count === 0) {
            status = "warning"
            message = "No data found - consider running sample data script"
          } else {
            message = `${count} records found`
          }
        }

        results.push({
          name: check.name,
          status,
          message,
          count,
          responseTime,
          details: data,
        })
      } catch (error) {
        results.push({
          name: check.name,
          status: "error",
          message: `Connection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          responseTime: Date.now() - startTime,
        })
      }
    }

    setChecks(results)
    setLastUpdated(new Date())
    setIsLoading(false)
  }

  useEffect(() => {
    runSystemCheck()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "loading":
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />
      default:
        return <div className="h-4 w-4 rounded-full bg-gray-300" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge variant="default">Success</Badge>
      case "error":
        return <Badge variant="destructive">Error</Badge>
      case "warning":
        return <Badge variant="secondary">Warning</Badge>
      case "loading":
        return <Badge variant="outline">Loading</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const successCount = checks.filter((c) => c.status === "success").length
  const errorCount = checks.filter((c) => c.status === "error").length
  const warningCount = checks.filter((c) => c.status === "warning").length
  const totalRecords = checks.reduce((sum, check) => sum + (check.count || 0), 0)

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Status</h1>
          <p className="text-muted-foreground">Comprehensive system health check and diagnostics</p>
        </div>
        <Button onClick={runSystemCheck} disabled={isLoading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          {isLoading ? "Checking..." : "Refresh"}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {successCount}/{checks.length}
            </div>
            <p className="text-xs text-muted-foreground">
              {checks.length > 0 ? Math.round((successCount / checks.length) * 100) : 0}% healthy
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRecords.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across all entities</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
            <XCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${errorCount > 0 ? "text-red-600" : "text-green-600"}`}>
              {errorCount}
            </div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Warnings</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${warningCount > 0 ? "text-yellow-600" : "text-green-600"}`}>
              {warningCount}
            </div>
            <p className="text-xs text-muted-foreground">May need data</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {errorCount > 0 && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertDescription>
            {errorCount} system component{errorCount > 1 ? "s" : ""} {errorCount > 1 ? "are" : "is"} experiencing
            errors. Check the details below and run diagnostics.
          </AlertDescription>
        </Alert>
      )}

      {warningCount > 0 && totalRecords === 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No sample data found in the system. Run the sample data population script to add test data.
            <Button variant="outline" size="sm" className="ml-2 bg-transparent" asChild>
              <a href="/admin/management">Populate Sample Data</a>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* System Checks */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="details">Detailed Results</TabsTrigger>
          <TabsTrigger value="solutions">Solutions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>System Components Status</CardTitle>
              <CardDescription>
                Status of all system APIs and data sources
                {lastUpdated && <span className="block mt-1">Last updated: {lastUpdated.toLocaleTimeString()}</span>}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {checks.map((check, index) => {
                  const IconComponent = systemChecks.find((sc) => sc.name === check.name)?.icon || Server
                  return (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(check.status)}
                        <IconComponent className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{check.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {check.message}
                            {check.responseTime && <span className="ml-2">({check.responseTime}ms)</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {check.count !== undefined && <Badge variant="outline">{check.count} records</Badge>}
                        {getStatusBadge(check.status)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Detailed Error Information</CardTitle>
              <CardDescription>Complete error details and response data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {checks
                  .filter((check) => check.status === "error" || check.status === "warning")
                  .map((check, index) => (
                    <details key={index} className="border rounded-lg">
                      <summary className="p-3 cursor-pointer hover:bg-gray-50 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(check.status)}
                          <span className="font-medium">{check.name}</span>
                        </div>
                        {getStatusBadge(check.status)}
                      </summary>
                      <div className="p-3 border-t bg-gray-50">
                        <div className="space-y-2">
                          <div>
                            <strong>Message:</strong> {check.message}
                          </div>
                          {check.responseTime && (
                            <div>
                              <strong>Response Time:</strong> {check.responseTime}ms
                            </div>
                          )}
                          {check.details && (
                            <div>
                              <strong>Details:</strong>
                              <pre className="text-xs mt-1 p-2 bg-gray-100 rounded overflow-auto max-h-40">
                                {JSON.stringify(check.details, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    </details>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="solutions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recommended Solutions</CardTitle>
              <CardDescription>Steps to resolve identified issues</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {errorCount > 0 && (
                <div className="border-l-4 border-red-500 pl-4">
                  <h4 className="font-medium text-red-800">API Errors Detected</h4>
                  <p className="text-sm text-red-700 mt-1">Some APIs are returning errors. This could be due to:</p>
                  <ul className="text-sm text-red-700 mt-2 space-y-1">
                    <li>• Database connection issues</li>
                    <li>• Missing environment variables</li>
                    <li>• Authentication/permission problems</li>
                    <li>• Database table structure issues</li>
                  </ul>
                  <div className="mt-3 space-x-2">
                    <Button variant="outline" size="sm" asChild>
                      <a href="/test-all-apis">Run Full API Tests</a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a href="/admin/management">Database Management</a>
                    </Button>
                  </div>
                </div>
              )}

              {warningCount > 0 && (
                <div className="border-l-4 border-yellow-500 pl-4">
                  <h4 className="font-medium text-yellow-800">No Sample Data</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    Your system is working but has no sample data. To get started:
                  </p>
                  <ul className="text-sm text-yellow-700 mt-2 space-y-1">
                    <li>• Run the sample data population script</li>
                    <li>• Add your first location and users</li>
                    <li>• Create treatments and services</li>
                    <li>• Set up rooms and equipment</li>
                  </ul>
                  <div className="mt-3">
                    <Button variant="outline" size="sm" asChild>
                      <a href="/user-guide">View Setup Guide</a>
                    </Button>
                  </div>
                </div>
              )}

              {errorCount === 0 && warningCount === 0 && (
                <div className="border-l-4 border-green-500 pl-4">
                  <h4 className="font-medium text-green-800">System Healthy</h4>
                  <p className="text-sm text-green-700 mt-1">
                    All system components are working correctly. Your spa management system is ready for use!
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
