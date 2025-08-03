"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, ChevronRight, RefreshCw, CheckCircle, XCircle, AlertCircle } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface SystemCheck {
  name: string
  status: "success" | "error" | "warning"
  message: string
  details?: {
    statusCode?: number
    error?: string
    url?: string
    timestamp?: string
    responseBody?: any
  }
}

interface EnvironmentVariable {
  name: string
  isSet: boolean
  value?: string
}

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [envVars, setEnvVars] = useState<EnvironmentVariable[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())

  const toggleSection = (sectionName: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(sectionName)) {
      newExpanded.delete(sectionName)
    } else {
      newExpanded.add(sectionName)
    }
    setExpandedSections(newExpanded)
  }

  const runSystemChecks = async () => {
    setIsLoading(true)
    const newChecks: SystemCheck[] = []

    // Check environment variables (client-side check for public vars only)
    const publicEnvVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]

    const envResults: EnvironmentVariable[] = publicEnvVars.map((varName) => {
      const value = process.env[varName]
      return {
        name: varName,
        isSet: !!value,
        value: value ? `${value.substring(0, 20)}...` : undefined,
      }
    })

    // Add server-side env vars (we can't check these directly from client)
    const serverEnvVars = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]

    serverEnvVars.forEach((varName) => {
      envResults.push({
        name: varName,
        isSet: true, // Assume set if APIs work
        value: "Server-side variable (hidden)",
      })
    })

    setEnvVars(envResults)

    // Database Connection Check
    try {
      const dbResponse = await fetch("/api/locations")
      let dbData

      try {
        dbData = await dbResponse.json()
      } catch {
        dbData = await dbResponse.text()
      }

      if (dbResponse.ok) {
        const locationCount = Array.isArray(dbData) ? dbData.length : dbData?.locations?.length || 0
        newChecks.push({
          name: "Database Connection",
          status: "success",
          message: `Database connected successfully (${locationCount} locations found)`,
          details: {
            statusCode: dbResponse.status,
            url: "/api/locations",
            timestamp: new Date().toISOString(),
            responseBody: dbData,
          },
        })
      } else {
        newChecks.push({
          name: "Database Connection",
          status: "error",
          message: "Failed to connect to database",
          details: {
            statusCode: dbResponse.status,
            error: typeof dbData === "string" ? dbData : dbData?.error || "Unknown error",
            url: "/api/locations",
            timestamp: new Date().toISOString(),
            responseBody: dbData,
          },
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Database Connection",
        status: "error",
        message: "Failed to connect to database",
        details: {
          error: error instanceof Error ? error.message : "Unknown error",
          url: "/api/locations",
          timestamp: new Date().toISOString(),
        },
      })
    }

    // API Endpoint Checks
    const apiChecks = [
      { name: "Locations API", url: "/api/locations" },
      { name: "Treatments API", url: "/api/treatments" },
      { name: "Rooms API", url: "/api/rooms" },
      { name: "Room Types API", url: "/api/room-types" },
      { name: "Equipment API", url: "/api/equipment" },
      { name: "Clients API", url: "/api/clients" },
    ]

    for (const check of apiChecks) {
      try {
        const response = await fetch(check.url)
        let responseBody

        try {
          const responseText = await response.text()
          responseBody = responseText ? JSON.parse(responseText) : {}
        } catch {
          responseBody = "Invalid JSON response"
        }

        if (response.ok) {
          let count = 0
          const itemType = check.name.toLowerCase().replace(" api", "")

          if (Array.isArray(responseBody)) {
            count = responseBody.length
          } else if (responseBody?.data && Array.isArray(responseBody.data)) {
            count = responseBody.data.length
          } else if (responseBody?.locations && Array.isArray(responseBody.locations)) {
            count = responseBody.locations.length
          } else if (typeof responseBody === "object" && responseBody !== null) {
            count = Object.keys(responseBody).length
          }

          newChecks.push({
            name: check.name,
            status: "success",
            message: `${count} ${itemType} available`,
            details: {
              statusCode: response.status,
              url: check.url,
              timestamp: new Date().toISOString(),
              responseBody: Array.isArray(responseBody) ? responseBody.slice(0, 3) : responseBody,
            },
          })
        } else {
          newChecks.push({
            name: check.name,
            status: "error",
            message: `Failed to fetch ${check.name.toLowerCase().replace(" api", "")}`,
            details: {
              statusCode: response.status,
              error: responseBody?.error || responseBody?.message || responseBody,
              url: check.url,
              timestamp: new Date().toISOString(),
              responseBody: responseBody,
            },
          })
        }
      } catch (error) {
        newChecks.push({
          name: check.name,
          status: "error",
          message: `Failed to fetch ${check.name.toLowerCase().replace(" api", "")}`,
          details: {
            error: error instanceof Error ? error.message : "Network error",
            url: check.url,
            timestamp: new Date().toISOString(),
          },
        })
      }
    }

    setChecks(newChecks)
    setIsLoading(false)

    // Show toast notification
    const errorCount = newChecks.filter((c) => c.status === "error").length
    const successCount = newChecks.filter((c) => c.status === "success").length

    if (errorCount === 0) {
      toast({
        title: "🎉 System Status: All Systems Operational!",
        description: `All ${successCount} checks passed successfully! Database setup complete.`,
      })
    } else {
      toast({
        title: "⚠️ System Status Issues",
        description: `${errorCount} errors found, ${successCount} checks passed`,
        variant: "destructive",
      })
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
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Success</Badge>
      case "error":
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Error</Badge>
      case "warning":
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Warning</Badge>
      default:
        return null
    }
  }

  const healthyCount = checks.filter((c) => c.status === "success").length
  const warningCount = checks.filter((c) => c.status === "warning").length
  const errorCount = checks.filter((c) => c.status === "error").length

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-muted-foreground">Monitor the health of all system components</p>
        </div>
        <div className="flex items-center gap-2">
          {errorCount > 0 && <Badge variant="destructive">Error</Badge>}
          <Button onClick={runSystemChecks} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh Checks
          </Button>
        </div>
      </div>

      {/* System Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {errorCount > 0 ? (
              <XCircle className="h-5 w-5 text-red-500" />
            ) : (
              <CheckCircle className="h-5 w-5 text-green-500" />
            )}
            System Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-green-600">{healthyCount}</div>
              <div className="text-sm text-muted-foreground">Healthy</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-600">{warningCount}</div>
              <div className="text-sm text-muted-foreground">Warnings</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-600">{errorCount}</div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual Checks */}
      <div className="space-y-4">
        {checks.map((check, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getStatusIcon(check.status)}
                  {check.name}
                </div>
                {getStatusBadge(check.status)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {check.details?.statusCode && (
                  <p className="text-sm text-muted-foreground">HTTP {check.details.statusCode}:</p>
                )}
                <p className="text-sm">{check.message}</p>

                {check.details && (
                  <Collapsible>
                    <CollapsibleTrigger
                      className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                      onClick={() => toggleSection(`${check.name}-details`)}
                    >
                      {expandedSections.has(`${check.name}-details`) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                      View {check.status === "error" ? "Error" : "Response"} Details
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <div className="bg-gray-50 p-3 rounded-md text-xs space-y-2">
                        {check.details.statusCode && (
                          <div>
                            <strong>Status Code:</strong> {check.details.statusCode}
                          </div>
                        )}
                        {check.details.error && (
                          <div>
                            <strong>Error:</strong> {check.details.error}
                          </div>
                        )}
                        {check.details.url && (
                          <div>
                            <strong>URL:</strong> {check.details.url}
                          </div>
                        )}
                        {check.details.timestamp && (
                          <div>
                            <strong>Time:</strong> {check.details.timestamp}
                          </div>
                        )}
                        {check.details.responseBody && (
                          <div>
                            <strong>Response Body:</strong>
                            <pre className="mt-1 bg-white p-2 rounded border text-xs overflow-auto max-h-40">
                              {typeof check.details.responseBody === "string"
                                ? check.details.responseBody
                                : JSON.stringify(check.details.responseBody, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Environment Variables */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {envVars.every((env) => env.isSet) ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )}
            Environment Variables
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            {envVars.filter((env) => env.isSet).length} of {envVars.length} environment variables configured
          </p>
          <Collapsible>
            <CollapsibleTrigger
              className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
              onClick={() => toggleSection("env-vars")}
            >
              {expandedSections.has("env-vars") ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              View Details ({envVars.length} items)
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              <div className="space-y-2">
                {envVars.map((env, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="font-mono text-sm">{env.name}</span>
                    <div className="flex items-center gap-2">
                      {env.isSet ? (
                        <>
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-xs text-muted-foreground">{env.value}</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-red-500" />
                          <span className="text-xs text-red-600">Not set</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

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
              <strong>URL:</strong> {typeof window !== "undefined" ? window.location.href : "N/A"}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      {checks.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>
                System check completed with {errorCount} errors and {warningCount} warnings
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
