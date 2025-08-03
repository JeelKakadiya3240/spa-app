"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, CheckCircle, XCircle, Users, MapPin, Sparkles, Calendar, Home, Wrench } from "lucide-react"

interface ApiTestResult {
  endpoint: string
  status: "loading" | "success" | "error"
  data?: any
  error?: string
  count?: number
}

export default function TestAllAPIsPage() {
  const [results, setResults] = useState<Record<string, ApiTestResult>>({})
  const [isTestingAll, setIsTestingAll] = useState(false)

  const apiEndpoints = [
    { key: "treatment-categories", url: "/api/treatment-categories", name: "Treatment Categories", icon: Sparkles },
    { key: "locations", url: "/api/locations", name: "Locations", icon: MapPin },
    { key: "clients", url: "/api/clients", name: "Clients", icon: Users },
    { key: "treatments", url: "/api/treatments", name: "Treatments", icon: Calendar },
    { key: "rooms", url: "/api/rooms", name: "Rooms", icon: Home },
    { key: "room-types", url: "/api/room-types", name: "Room Types", icon: Home },
    { key: "equipment", url: "/api/equipment", name: "Equipment", icon: Wrench },
    { key: "appointments", url: "/api/appointments", name: "Appointments", icon: Calendar },
    { key: "room-bookings", url: "/api/room-bookings", name: "Room Bookings", icon: Calendar },
  ]

  const testApi = async (endpoint: { key: string; url: string; name: string }) => {
    setResults((prev) => ({
      ...prev,
      [endpoint.key]: { endpoint: endpoint.url, status: "loading" },
    }))

    try {
      const response = await fetch(endpoint.url)
      const data = await response.json()

      if (response.ok) {
        setResults((prev) => ({
          ...prev,
          [endpoint.key]: {
            endpoint: endpoint.url,
            status: "success",
            data: data,
            count: data.data?.length || data.length || (Array.isArray(data) ? data.length : 0),
          },
        }))
      } else {
        setResults((prev) => ({
          ...prev,
          [endpoint.key]: {
            endpoint: endpoint.url,
            status: "error",
            error: data.error || "Unknown error",
          },
        }))
      }
    } catch (error) {
      setResults((prev) => ({
        ...prev,
        [endpoint.key]: {
          endpoint: endpoint.url,
          status: "error",
          error: error instanceof Error ? error.message : "Network error",
        },
      }))
    }
  }

  const testAllApis = async () => {
    setIsTestingAll(true)
    for (const endpoint of apiEndpoints) {
      await testApi(endpoint)
      // Small delay between requests
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    setIsTestingAll(false)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "loading":
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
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
  const totalCount = apiEndpoints.length

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">API Testing Dashboard</h1>
          <p className="text-muted-foreground">
            Test all API endpoints to verify the spa management system is working correctly
          </p>
        </div>
        <Button onClick={testAllApis} disabled={isTestingAll} size="lg">
          {isTestingAll ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Testing...
            </>
          ) : (
            "Test All APIs"
          )}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total APIs</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCount}</div>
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
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* API Test Results */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="details">Detailed Results</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {apiEndpoints.map((endpoint) => {
              const result = results[endpoint.key]
              const IconComponent = endpoint.icon

              return (
                <Card key={endpoint.key} className="relative">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <IconComponent className="h-4 w-4" />
                      {endpoint.name}
                    </CardTitle>
                    {getStatusIcon(result?.status || "not-tested")}
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      {getStatusBadge(result?.status || "not-tested")}
                      {result?.count !== undefined && (
                        <span className="text-sm text-muted-foreground">{result.count} records</span>
                      )}
                    </div>
                    <div className="mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => testApi(endpoint)}
                        disabled={result?.status === "loading"}
                      >
                        {result?.status === "loading" ? (
                          <>
                            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                            Testing...
                          </>
                        ) : (
                          "Test API"
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          {Object.entries(results).map(([key, result]) => {
            const endpoint = apiEndpoints.find((e) => e.key === key)
            if (!endpoint) return null

            return (
              <Card key={key}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <endpoint.icon className="h-5 w-5" />
                    {endpoint.name}
                    {getStatusIcon(result.status)}
                  </CardTitle>
                  <CardDescription>{result.endpoint}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {result.status === "error" && (
                    <Alert variant="destructive">
                      <XCircle className="h-4 w-4" />
                      <AlertDescription>{result.error}</AlertDescription>
                    </Alert>
                  )}

                  {result.status === "success" && result.data && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="default" className="bg-green-500">
                          Success
                        </Badge>
                        {result.count !== undefined && <Badge variant="outline">{result.count} records</Badge>}
                      </div>

                      {/* Show sample data */}
                      <div className="bg-muted p-3 rounded-md">
                        <h4 className="font-medium mb-2">Sample Data:</h4>
                        <pre className="text-xs overflow-auto max-h-40">
                          {JSON.stringify(result.data.data?.[0] || result.data[0] || result.data, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </TabsContent>
      </Tabs>

      {/* Overall Status */}
      {Object.keys(results).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
          </CardHeader>
          <CardContent>
            {errorCount === 0 && successCount === totalCount ? (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  🎉 All APIs are working perfectly! Your spa management system is ready for production.
                </AlertDescription>
              </Alert>
            ) : errorCount > 0 ? (
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertDescription>
                  {errorCount} API{errorCount > 1 ? "s" : ""} failed. Please check the detailed results above.
                </AlertDescription>
              </Alert>
            ) : (
              <Alert>
                <Loader2 className="h-4 w-4 animate-spin" />
                <AlertDescription>
                  Testing in progress... {successCount}/{totalCount} completed.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
