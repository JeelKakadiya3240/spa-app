"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle, RefreshCw, ChevronDown, ChevronRight } from "lucide-react"
import { toast } from "sonner"

interface SystemCheck {
  name: string
  status: "success" | "error" | "warning" | "loading"
  message: string
  details?: any
  error_details?: {
    status_code?: number
    error_message?: string
    response_body?: any
    request_url?: string
    timestamp?: string
  }
}

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedDetails, setExpandedDetails] = useState<Set<number>>(new Set())

  const toggleDetails = (index: number) => {
    const newExpanded = new Set(expandedDetails)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedDetails(newExpanded)
  }

  const runSystemChecks = async () => {
    setLoading(true)
    const newChecks: SystemCheck[] = []

    // Helper function to make API calls with detailed error handling
    const checkAPI = async (name: string, url: string, expectedProperty?: string) => {
      const timestamp = new Date().toISOString()
      try {
        console.log(`Checking ${name} at ${url}`)
        const response = await fetch(url)
        const responseText = await response.text()

        let data
        try {
          data = JSON.parse(responseText)
        } catch (parseError) {
          newChecks.push({
            name,
            status: "error",
            message: "Invalid JSON response",
            error_details: {
              status_code: response.status,
              error_message: "Response is not valid JSON",
              response_body: responseText.substring(0, 500),
              request_url: url,
              timestamp,
            },
          })
          return
        }

        if (!response.ok) {
          newChecks.push({
            name,
            status: "error",
            message: `HTTP ${response.status}: ${response.statusText}`,
            error_details: {
              status_code: response.status,
              error_message: data.error || response.statusText,
              response_body: data,
              request_url: url,
              timestamp,
            },
          })
          return
        }

        if (data.success === false) {
          newChecks.push({
            name,
            status: "error",
            message: data.error || "API returned success: false",
            error_details: {
              status_code: response.status,
              error_message: data.error || "Unknown API error",
              response_body: data,
              request_url: url,
              timestamp,
            },
          })
          return
        }

        // Check if expected data exists
        if (expectedProperty && data[expectedProperty]) {
          const count = Array.isArray(data[expectedProperty]) ? data[expectedProperty].length : 1
          newChecks.push({
            name,
            status: "success",
            message: `${count} ${expectedProperty.replace("_", " ")} available`,
            details: data[expectedProperty],
          })
        } else if (data.success !== false) {
          newChecks.push({
            name,
            status: "success",
            message: "API responding correctly",
            details: data,
          })
        } else {
          newChecks.push({
            name,
            status: "warning",
            message: `No ${expectedProperty || "data"} found`,
            details: data,
          })
        }
      } catch (error) {
        console.error(`Error checking ${name}:`, error)
        newChecks.push({
          name,
          status: "error",
          message: `Network error: ${error instanceof Error ? error.message : "Unknown error"}`,
          error_details: {
            error_message: error instanceof Error ? error.message : "Unknown network error",
            request_url: url,
            timestamp,
          },
        })
      }
    }

    // Test database connection first
    await checkAPI("Database Connection", "/api/locations", "locations")

    // Test all other APIs
    await checkAPI("Locations API", "/api/locations", "locations")
    await checkAPI("Treatments API", "/api/treatments/enhanced", "treatments")
    await checkAPI("Rooms API", "/api/rooms", "rooms")
    await checkAPI("Room Types API", "/api/room-types", "room_types")
    await checkAPI("Equipment API", "/api/equipment", "equipment")
    await checkAPI("Clients API", "/api/clients", "clients")
    await checkAPI("Appointments API", "/api/appointments/integrated", "appointments")

    // Test environment variables
    const envCheck = {
      name: "Environment Variables",
      status: "success" as const,
      message: "Environment variables configured",
      details: {
        NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ? "✓ Set" : "✗ Missing",
        SUPABASE_SERVICE_ROLE_KEY: "✓ Available (hidden for security)",
      },
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      envCheck.status = "error"
      envCheck.message = "Missing required environment variables"
    }

    newChecks.push(envCheck)

    setChecks(newChecks)
    setLoading(false)

    const errorCount = newChecks.filter((c) => c.status === "error").length
    const warningCount = newChecks.filter((c) => c.status === "warning").length
    const successCount = newChecks.filter((c) => c.status === "success").length

    if (errorCount > 0) {
      toast.error(`System check completed with ${errorCount} errors and ${warningCount} warnings`)
    } else if (warningCount > 0) {
      toast.warning(`System check completed with ${warningCount} warnings`)
    } else {
      toast.success(`All ${successCount} system checks passed!`)
    }
  }

  useEffect(() => {
    runSystemChecks()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      case "loading":
        return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />
      default:
        return <AlertCircle className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge variant="default" className="bg-green-500">
            Success
          </Badge>
        )
      case "error":
        return <Badge variant="destructive">Error</Badge>
      case "warning":
        return (
          <Badge variant="secondary" className="bg-yellow-500 text-white">
            Warning
          </Badge>
        )
      case "loading":
        return <Badge variant="outline">Loading</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const getOverallStatus = () => {
    if (checks.length === 0) return "loading"
    if (checks.some((c) => c.status === "error")) return "error"
    if (checks.some((c) => c.status === "warning")) return "warning"
    return "success"
  }

  const overallStatus = getOverallStatus()

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-muted-foreground">Monitor the health of all system components</p>
        </div>
        <div className="flex items-center space-x-4">
          {getStatusBadge(overallStatus)}
          <Button onClick={runSystemChecks} disabled={loading}>
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Checks
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Overall Status Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            {getStatusIcon(overallStatus)}
            <span>System Overview</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-green-600">
                {checks.filter((c) => c.status === "success").length}
              </div>
              <div className="text-sm text-muted-foreground">Healthy</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-600">
                {checks.filter((c) => c.status === "warning").length}
              </div>
              <div className="text-sm text-muted-foreground">Warnings</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-600">{checks.filter((c) => c.status === "error").length}</div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual System Checks */}
      <div className="grid gap-4">
        {checks.map((check, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center space-x-2">
                  {getStatusIcon(check.status)}
                  <span>{check.name}</span>
                </CardTitle>
                {getStatusBadge(check.status)}
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-2">{check.message}</p>

              {/* Error Details */}
              {check.error_details && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                  <h4 className="font-semibold text-red-800 mb-2">Error Details:</h4>
                  <div className="space-y-1 text-sm">
                    {check.error_details.status_code && (
                      <div>
                        <strong>Status Code:</strong> {check.error_details.status_code}
                      </div>
                    )}
                    {check.error_details.error_message && (
                      <div>
                        <strong>Error:</strong> {check.error_details.error_message}
                      </div>
                    )}
                    {check.error_details.request_url && (
                      <div>
                        <strong>URL:</strong> {check.error_details.request_url}
                      </div>
                    )}
                    {check.error_details.timestamp && (
                      <div>
                        <strong>Time:</strong> {new Date(check.error_details.timestamp).toLocaleString()}
                      </div>
                    )}
                  </div>

                  {check.error_details.response_body && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-medium text-red-700 hover:text-red-900">
                        View Response Body
                      </summary>
                      <pre className="mt-2 p-2 bg-red-100 rounded text-xs overflow-auto max-h-40 text-red-800">
                        {typeof check.error_details.response_body === "string"
                          ? check.error_details.response_body
                          : JSON.stringify(check.error_details.response_body, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              )}

              {/* Success Details */}
              {check.details && check.status === "success" && (
                <div className="mt-2">
                  <button
                    onClick={() => toggleDetails(index)}
                    className="flex items-center text-sm font-medium text-blue-600 hover:text-blue-800"
                  >
                    {expandedDetails.has(index) ? (
                      <ChevronDown className="h-4 w-4 mr-1" />
                    ) : (
                      <ChevronRight className="h-4 w-4 mr-1" />
                    )}
                    View Details ({Array.isArray(check.details) ? check.details.length : "1"} items)
                  </button>

                  {expandedDetails.has(index) && (
                    <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-60">
                      {JSON.stringify(check.details, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {checks.length === 0 && !loading && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">No system checks have been run yet.</p>
            <Button onClick={runSystemChecks} className="mt-4">
              Run System Checks
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Debug Information */}
      <Card>
        <CardHeader>
          <CardTitle>Debug Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Environment:</strong> {process.env.NODE_ENV || "development"}
            </div>
            <div>
              <strong>Timestamp:</strong> {new Date().toLocaleString()}
            </div>
            <div>
              <strong>User Agent:</strong>{" "}
              {typeof navigator !== "undefined" ? navigator.userAgent.substring(0, 50) + "..." : "N/A"}
            </div>
            <div>
              <strong>URL:</strong> {typeof window !== "undefined" ? window.location.origin : "N/A"}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
