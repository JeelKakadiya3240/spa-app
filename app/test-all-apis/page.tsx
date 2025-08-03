"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  CheckCircle,
  XCircle,
  Loader2,
  Calendar,
  Users,
  MapPin,
  Stethoscope,
  Building,
  Wrench,
  Bed,
  Clock,
  Activity,
  Database,
  Zap,
} from "lucide-react"

interface ApiTest {
  name: string
  endpoint: string
  icon: React.ComponentType<any>
  status: "idle" | "loading" | "success" | "error"
  data?: any
  error?: string
  recordCount?: number
}

export default function TestAllApisPage() {
  const [apis, setApis] = useState<ApiTest[]>([
    { name: "Treatment Categories", endpoint: "/api/treatment-categories", icon: Stethoscope, status: "idle" },
    { name: "Locations", endpoint: "/api/locations", icon: MapPin, status: "idle" },
    { name: "Clients", endpoint: "/api/clients", icon: Users, status: "idle" },
    { name: "Treatments", endpoint: "/api/treatments", icon: Activity, status: "idle" },
    { name: "Rooms", endpoint: "/api/rooms", icon: Bed, status: "idle" },
    { name: "Room Types", endpoint: "/api/room-types", icon: Building, status: "idle" },
    { name: "Equipment", endpoint: "/api/equipment", icon: Wrench, status: "idle" },
    { name: "Appointments", endpoint: "/api/appointments", icon: Calendar, status: "idle" },
    { name: "Room Bookings", endpoint: "/api/room-bookings", icon: Clock, status: "idle" },
  ])

  const [isTestingAll, setIsTestingAll] = useState(false)

  const testApi = async (index: number) => {
    const api = apis[index]

    // Set loading state
    setApis((prev) => prev.map((item, i) => (i === index ? { ...item, status: "loading" as const } : item)))

    try {
      const response = await fetch(api.endpoint)
      const data = await response.json()

      if (response.ok) {
        setApis((prev) =>
          prev.map((item, i) =>
            i === index
              ? {
                  ...item,
                  status: "success" as const,
                  data: Array.isArray(data) ? data.slice(0, 3) : data,
                  recordCount: Array.isArray(data) ? data.length : 1,
                  error: undefined,
                }
              : item,
          ),
        )
      } else {
        throw new Error(data.error || `HTTP ${response.status}`)
      }
    } catch (error) {
      setApis((prev) =>
        prev.map((item, i) =>
          i === index
            ? {
                ...item,
                status: "error" as const,
                error: error instanceof Error ? error.message : "Unknown error",
                data: undefined,
                recordCount: undefined,
              }
            : item,
        ),
      )
    }
  }

  const testAllApis = async () => {
    setIsTestingAll(true)

    // Reset all statuses
    setApis((prev) => prev.map((api) => ({ ...api, status: "idle" as const, data: undefined, error: undefined })))

    // Test each API with a small delay
    for (let i = 0; i < apis.length; i++) {
      await testApi(i)
      // Small delay to make the testing visible
      await new Promise((resolve) => setTimeout(resolve, 300))
    }

    setIsTestingAll(false)
  }

  const getStatusIcon = (status: ApiTest["status"]) => {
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

  const getStatusBadge = (status: ApiTest["status"]) => {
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
        return <Badge variant="outline">Ready</Badge>
    }
  }

  const successCount = apis.filter((api) => api.status === "success").length
  const errorCount = apis.filter((api) => api.status === "error").length
  const successRate = apis.length > 0 ? Math.round((successCount / apis.length) * 100) : 0

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">API Testing Dashboard</h1>
          <p className="text-muted-foreground">
            Test all API endpoints to verify the spa management system is working correctly
          </p>
        </div>
        <Button onClick={testAllApis} disabled={isTestingAll} size="lg" className="bg-blue-600 hover:bg-blue-700">
          {isTestingAll ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Testing...
            </>
          ) : (
            <>
              <Zap className="mr-2 h-4 w-4" />
              Test All APIs
            </>
          )}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total APIs</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{apis.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Successful</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{successCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{errorCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{successRate}%</div>
          </CardContent>
        </Card>
      </div>

      {/* API Testing Results */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="detailed">Detailed Results</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {apis.map((api, index) => {
              const Icon = api.icon
              return (
                <Card key={api.endpoint} className="relative">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {api.name}
                    </CardTitle>
                    {getStatusIcon(api.status)}
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-muted-foreground">{api.endpoint}</div>
                      {getStatusBadge(api.status)}
                    </div>
                    {api.recordCount !== undefined && (
                      <div className="text-sm font-medium mt-2">{api.recordCount} records</div>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-3 bg-transparent"
                      onClick={() => testApi(index)}
                      disabled={api.status === "loading"}
                    >
                      {api.status === "loading" ? "Testing..." : "Test API"}
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="detailed" className="space-y-4">
          <ScrollArea className="h-[600px]">
            <div className="space-y-4">
              {apis.map((api, index) => {
                const Icon = api.icon
                return (
                  <Card key={api.endpoint}>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon className="h-5 w-5" />
                          {api.name}
                          {getStatusIcon(api.status)}
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(api.status)}
                          {api.recordCount !== undefined && <Badge variant="outline">{api.recordCount} records</Badge>}
                        </div>
                      </CardTitle>
                      <div className="text-sm text-muted-foreground">{api.endpoint}</div>
                    </CardHeader>
                    <CardContent>
                      {api.status === "success" && api.data && (
                        <div className="space-y-2">
                          <h4 className="font-medium">Sample Data:</h4>
                          <pre className="bg-muted p-3 rounded-md text-xs overflow-x-auto">
                            {JSON.stringify(api.data, null, 2)}
                          </pre>
                        </div>
                      )}

                      {api.status === "error" && api.error && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-red-600">
                            <XCircle className="h-4 w-4" />
                            <span className="font-medium">Error Details:</span>
                          </div>
                          <div className="bg-red-50 border border-red-200 p-3 rounded-md">
                            <p className="text-sm text-red-800">{api.error}</p>
                          </div>
                        </div>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3 bg-transparent"
                        onClick={() => testApi(index)}
                        disabled={api.status === "loading"}
                      >
                        {api.status === "loading" ? (
                          <>
                            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                            Testing...
                          </>
                        ) : (
                          "Test Again"
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* System Status */}
      {(successCount > 0 || errorCount > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
          </CardHeader>
          <CardContent>
            {errorCount === 0 ? (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">All APIs are working correctly!</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-red-600">
                <XCircle className="h-5 w-5" />
                <span className="font-medium">
                  {errorCount} API{errorCount > 1 ? "s" : ""} failed. Please check the detailed results above.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
