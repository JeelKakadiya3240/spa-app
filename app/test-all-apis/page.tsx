"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  CheckCircle,
  XCircle,
  Loader2,
  Play,
  RefreshCw,
  Database,
  Users,
  MapPin,
  Stethoscope,
  Calendar,
  Building2,
  BookOpen,
  Package,
  ShoppingBag,
} from "lucide-react"
import { useState } from "react"

interface ApiEndpoint {
  name: string
  endpoint: string
  method: string
  description: string
  icon: any
  category: "core" | "facilities" | "operations"
}

interface TestResult {
  endpoint: string
  status: "idle" | "loading" | "success" | "error"
  data?: any
  error?: string
  responseTime?: number
}

const apiEndpoints: ApiEndpoint[] = [
  // Core System APIs
  {
    name: "Users",
    endpoint: "/api/users",
    method: "GET",
    description: "Fetch all system users and staff members",
    icon: Users,
    category: "core",
  },
  {
    name: "Locations",
    endpoint: "/api/locations",
    method: "GET",
    description: "Get all spa locations and their details",
    icon: MapPin,
    category: "core",
  },
  {
    name: "Treatments",
    endpoint: "/api/treatments",
    method: "GET",
    description: "List all available treatments and services",
    icon: Stethoscope,
    category: "core",
  },
  {
    name: "Treatment Categories",
    endpoint: "/api/treatment-categories",
    method: "GET",
    description: "Get treatment categories and classifications",
    icon: Package,
    category: "core",
  },
  {
    name: "Clients",
    endpoint: "/api/clients",
    method: "GET",
    description: "Fetch client profiles and information",
    icon: Users,
    category: "core",
  },

  // Facilities APIs
  {
    name: "Rooms",
    endpoint: "/api/rooms",
    method: "GET",
    description: "Get all treatment rooms and their specifications",
    icon: Building2,
    category: "facilities",
  },
  {
    name: "Room Types",
    endpoint: "/api/room-types",
    method: "GET",
    description: "List different types of treatment rooms",
    icon: Building2,
    category: "facilities",
  },
  {
    name: "Equipment",
    endpoint: "/api/equipment",
    method: "GET",
    description: "Inventory of all spa equipment and tools",
    icon: Package,
    category: "facilities",
  },

  // Operations APIs
  {
    name: "Appointments",
    endpoint: "/api/appointments",
    method: "GET",
    description: "All scheduled appointments and bookings",
    icon: Calendar,
    category: "operations",
  },
  {
    name: "Room Bookings",
    endpoint: "/api/room-bookings",
    method: "GET",
    description: "Room reservation and availability data",
    icon: BookOpen,
    category: "operations",
  },
  {
    name: "Products",
    endpoint: "/api/products",
    method: "GET",
    description: "Spa products and retail inventory",
    icon: ShoppingBag,
    category: "operations",
  },
]

export default function TestAllApisPage() {
  const [results, setResults] = useState<Record<string, TestResult>>({})
  const [isTestingAll, setIsTestingAll] = useState(false)

  const testSingleApi = async (endpoint: ApiEndpoint) => {
    const startTime = Date.now()

    setResults((prev) => ({
      ...prev,
      [endpoint.endpoint]: { endpoint: endpoint.endpoint, status: "loading" },
    }))

    try {
      const response = await fetch(endpoint.endpoint)
      const data = await response.json()
      const responseTime = Date.now() - startTime

      setResults((prev) => ({
        ...prev,
        [endpoint.endpoint]: {
          endpoint: endpoint.endpoint,
          status: response.ok ? "success" : "error",
          data: response.ok ? data : null,
          error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`,
          responseTime,
        },
      }))
    } catch (error) {
      const responseTime = Date.now() - startTime
      setResults((prev) => ({
        ...prev,
        [endpoint.endpoint]: {
          endpoint: endpoint.endpoint,
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error occurred",
          responseTime,
        },
      }))
    }
  }

  const testAllApis = async () => {
    setIsTestingAll(true)

    // Reset all results
    const initialResults: Record<string, TestResult> = {}
    apiEndpoints.forEach((endpoint) => {
      initialResults[endpoint.endpoint] = { endpoint: endpoint.endpoint, status: "loading" }
    })
    setResults(initialResults)

    // Test all APIs concurrently
    await Promise.all(apiEndpoints.map((endpoint) => testSingleApi(endpoint)))

    setIsTestingAll(false)
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "loading":
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <Database className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusBadge = (status: TestResult["status"]) => {
    switch (status) {
      case "loading":
        return <Badge variant="secondary">Testing...</Badge>
      case "success":
        return (
          <Badge variant="default" className="bg-green-500">
            Success
          </Badge>
        )
      case "error":
        return <Badge variant="destructive">Error</Badge>
      default:
        return <Badge variant="outline">Not Tested</Badge>
    }
  }

  const successCount = Object.values(results).filter((r) => r.status === "success").length
  const errorCount = Object.values(results).filter((r) => r.status === "error").length
  const totalTested = Object.values(results).filter((r) => r.status !== "idle").length

  const coreApis = apiEndpoints.filter((api) => api.category === "core")
  const facilitiesApis = apiEndpoints.filter((api) => api.category === "facilities")
  const operationsApis = apiEndpoints.filter((api) => api.category === "operations")

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">API Testing Dashboard</h1>
            <p className="text-muted-foreground">Test all system APIs and monitor their health status</p>
          </div>
          <Button onClick={testAllApis} disabled={isTestingAll}>
            {isTestingAll ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
            Test All APIs
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total APIs</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{apiEndpoints.length}</div>
              <p className="text-xs text-muted-foreground">Available endpoints</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tested</CardTitle>
              <RefreshCw className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTested}</div>
              <p className="text-xs text-muted-foreground">APIs tested so far</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Successful</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{successCount}</div>
              <p className="text-xs text-muted-foreground">Working correctly</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Errors</CardTitle>
              <XCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{errorCount}</div>
              <p className="text-xs text-muted-foreground">Need attention</p>
            </CardContent>
          </Card>
        </div>

        {/* API Testing Tabs */}
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All APIs ({apiEndpoints.length})</TabsTrigger>
            <TabsTrigger value="core">Core ({coreApis.length})</TabsTrigger>
            <TabsTrigger value="facilities">Facilities ({facilitiesApis.length})</TabsTrigger>
            <TabsTrigger value="operations">Operations ({operationsApis.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {apiEndpoints.map((endpoint) => {
                const result = results[endpoint.endpoint]
                const IconComponent = endpoint.icon

                return (
                  <Card key={endpoint.endpoint}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <IconComponent className="h-5 w-5 text-blue-500" />
                          <CardTitle className="text-lg">{endpoint.name}</CardTitle>
                        </div>
                        {getStatusIcon(result?.status || "idle")}
                      </div>
                      <CardDescription>{endpoint.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {endpoint.method} {endpoint.endpoint}
                        </code>
                        {getStatusBadge(result?.status || "idle")}
                      </div>

                      {result?.responseTime && (
                        <p className="text-xs text-muted-foreground">Response time: {result.responseTime}ms</p>
                      )}

                      {result?.error && <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{result.error}</p>}

                      {result?.data && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium">Sample Data:</p>
                          <ScrollArea className="h-20 w-full rounded border">
                            <pre className="text-xs p-2">
                              {JSON.stringify(
                                Array.isArray(result.data) ? result.data.slice(0, 2) : result.data,
                                null,
                                2,
                              )}
                            </pre>
                          </ScrollArea>
                        </div>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => testSingleApi(endpoint)}
                        disabled={result?.status === "loading"}
                        className="w-full"
                      >
                        {result?.status === "loading" ? (
                          <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="mr-2 h-3 w-3" />
                        )}
                        Test API
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="core" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {coreApis.map((endpoint) => {
                const result = results[endpoint.endpoint]
                const IconComponent = endpoint.icon

                return (
                  <Card key={endpoint.endpoint}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <IconComponent className="h-5 w-5 text-blue-500" />
                          <CardTitle className="text-lg">{endpoint.name}</CardTitle>
                        </div>
                        {getStatusIcon(result?.status || "idle")}
                      </div>
                      <CardDescription>{endpoint.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {endpoint.method} {endpoint.endpoint}
                        </code>
                        {getStatusBadge(result?.status || "idle")}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => testSingleApi(endpoint)}
                        disabled={result?.status === "loading"}
                        className="w-full"
                      >
                        {result?.status === "loading" ? (
                          <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="mr-2 h-3 w-3" />
                        )}
                        Test API
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="facilities" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {facilitiesApis.map((endpoint) => {
                const result = results[endpoint.endpoint]
                const IconComponent = endpoint.icon

                return (
                  <Card key={endpoint.endpoint}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <IconComponent className="h-5 w-5 text-green-500" />
                          <CardTitle className="text-lg">{endpoint.name}</CardTitle>
                        </div>
                        {getStatusIcon(result?.status || "idle")}
                      </div>
                      <CardDescription>{endpoint.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {endpoint.method} {endpoint.endpoint}
                        </code>
                        {getStatusBadge(result?.status || "idle")}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => testSingleApi(endpoint)}
                        disabled={result?.status === "loading"}
                        className="w-full"
                      >
                        {result?.status === "loading" ? (
                          <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="mr-2 h-3 w-3" />
                        )}
                        Test API
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="operations" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {operationsApis.map((endpoint) => {
                const result = results[endpoint.endpoint]
                const IconComponent = endpoint.icon

                return (
                  <Card key={endpoint.endpoint}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <IconComponent className="h-5 w-5 text-purple-500" />
                          <CardTitle className="text-lg">{endpoint.name}</CardTitle>
                        </div>
                        {getStatusIcon(result?.status || "idle")}
                      </div>
                      <CardDescription>{endpoint.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {endpoint.method} {endpoint.endpoint}
                        </code>
                        {getStatusBadge(result?.status || "idle")}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => testSingleApi(endpoint)}
                        disabled={result?.status === "loading"}
                        className="w-full"
                      >
                        {result?.status === "loading" ? (
                          <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="mr-2 h-3 w-3" />
                        )}
                        Test API
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* System Status Summary */}
        {totalTested > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>System Status Summary</CardTitle>
              <CardDescription>Overall health status based on API test results</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">API Health Score</span>
                  <span className="text-2xl font-bold">
                    {totalTested > 0 ? Math.round((successCount / totalTested) * 100) : 0}%
                  </span>
                </div>

                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${totalTested > 0 ? (successCount / totalTested) * 100 : 0}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-green-600">{successCount}</p>
                    <p className="text-xs text-muted-foreground">Successful</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-red-600">{errorCount}</p>
                    <p className="text-xs text-muted-foreground">Errors</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-blue-600">{apiEndpoints.length - totalTested}</p>
                    <p className="text-xs text-muted-foreground">Not Tested</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
