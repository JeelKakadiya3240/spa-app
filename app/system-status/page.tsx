"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  RefreshCw,
  ChevronDown,
  ChevronRight,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Database,
  Users,
  MapPin,
  Stethoscope,
  Home,
  Wrench,
  Calendar,
  Settings,
} from "lucide-react"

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
  icon: React.ReactNode
}

interface EnvironmentCheck {
  name: string
  value: string | undefined
  isSet: boolean
}

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [envChecks, setEnvChecks] = useState<EnvironmentCheck[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())

  const toggleExpanded = (checkName: string) => {
    const newExpanded = new Set(expandedItems)
    if (newExpanded.has(checkName)) {
      newExpanded.delete(checkName)
    } else {
      newExpanded.add(checkName)
    }
    setExpandedItems(newExpanded)
  }

  const performSystemChecks = async () => {
    setIsLoading(true)
    const newChecks: SystemCheck[] = []

    // Environment variables check
    const envVars = [
      { name: "SUPABASE_URL", value: process.env.NEXT_PUBLIC_SUPABASE_URL },
      { name: "SUPABASE_ANON_KEY", value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
      { name: "SUPABASE_SERVICE_ROLE_KEY", value: process.env.SUPABASE_SERVICE_ROLE_KEY },
    ]

    setEnvChecks(
      envVars.map((env) => ({
        name: env.name,
        value: env.value,
        isSet: !!env.value,
      })),
    )

    // API endpoints to check
    const apiChecks = [
      { name: "Database Connection", url: "/api/locations", icon: <Database className="h-4 w-4" /> },
      { name: "Locations API", url: "/api/locations", icon: <MapPin className="h-4 w-4" /> },
      { name: "Treatments API", url: "/api/treatments/enhanced", icon: <Stethoscope className="h-4 w-4" /> },
      { name: "Rooms API", url: "/api/rooms", icon: <Home className="h-4 w-4" /> },
      { name: "Room Types API", url: "/api/room-types", icon: <Settings className="h-4 w-4" /> },
      { name: "Equipment API", url: "/api/equipment", icon: <Wrench className="h-4 w-4" /> },
      { name: "Clients API", url: "/api/clients", icon: <Users className="h-4 w-4" /> },
      { name: "Appointments API", url: "/api/appointments/integrated", icon: <Calendar className="h-4 w-4" /> },
    ]

    for (const check of apiChecks) {
      try {
        const startTime = Date.now()
        const response = await fetch(check.url, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        })

        const responseTime = Date.now() - startTime
        let responseBody: any = null
        let responseText = ""

        try {
          responseText = await response.text()
          if (responseText) {
            responseBody = JSON.parse(responseText)
          }
        } catch (parseError) {
          responseBody = { rawResponse: responseText }
        }

        if (response.ok) {
          let message = "API is working correctly"
          if (responseBody && Array.isArray(responseBody)) {
            message = `${responseBody.length} items available`
          } else if (responseBody && responseBody.length !== undefined) {
            message = `${responseBody.length} items available`
          } else if (responseBody && responseBody.success) {
            message = responseBody.message || "Operation successful"
          }

          newChecks.push({
            name: check.name,
            status: "success",
            message,
            details: {
              statusCode: response.status,
              url: check.url,
              timestamp: new Date().toISOString(),
              responseBody: Array.isArray(responseBody) ? `Array with ${responseBody.length} items` : responseBody,
            },
            icon: check.icon,
          })
        } else {
          newChecks.push({
            name: check.name,
            status: "error",
            message: `HTTP ${response.status}: ${response.statusText}`,
            details: {
              statusCode: response.status,
              error: responseBody?.error || responseBody?.message || response.statusText,
              url: check.url,
              timestamp: new Date().toISOString(),
              responseBody,
            },
            icon: check.icon,
          })
        }
      } catch (error) {
        newChecks.push({
          name: check.name,
          status: "error",
          message: `Failed to fetch ${check.name.toLowerCase()}`,
          details: {
            error: error instanceof Error ? error.message : "Unknown error",
            url: check.url,
            timestamp: new Date().toISOString(),
            responseBody: { networkError: true, details: String(error) },
          },
          icon: check.icon,
        })
      }
    }

    setChecks(newChecks)
    setLastUpdated(new Date())
    setIsLoading(false)
  }

  useEffect(() => {
    performSystemChecks()
  }, [])

  const successCount = checks.filter((check) => check.status === "success").length
  const errorCount = checks.filter((check) => check.status === "error").length
  const warningCount = checks.filter((check) => check.status === "warning").length

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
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

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-muted-foreground">Monitor the health of all system components</p>
        </div>
        <div className="flex items-center gap-2">
          {errorCount > 0 && <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Error</Badge>}
          <Button onClick={performSystemChecks} disabled={isLoading}>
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
              <div className="text-2xl font-bold text-green-600">{successCount}</div>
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

      {/* Individual System Checks */}
      <div className="space-y-4">
        {checks.map((check) => (
          <Card key={check.name}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  {getStatusIcon(check.status)}
                  {check.icon}
                  {check.name}
                </CardTitle>
                {getStatusBadge(check.status)}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  {check.details?.statusCode && `HTTP ${check.details.statusCode}: `}
                  {check.message}
                </p>

                {check.details && (
                  <Collapsible>
                    <CollapsibleTrigger
                      className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                      onClick={() => toggleExpanded(check.name)}
                    >
                      {expandedItems.has(check.name) ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      )}
                      View {check.status === "error" ? "Error" : "Response"} Details
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <div className="bg-gray-50 p-3 rounded-md text-xs space-y-2">
                        <div>
                          <strong>Status Code:</strong> {check.details.statusCode}
                        </div>
                        {check.details.error && (
                          <div>
                            <strong>Error:</strong> {check.details.error}
                          </div>
                        )}
                        <div>
                          <strong>URL:</strong> {check.details.url}
                        </div>
                        <div>
                          <strong>Time:</strong> {check.details.timestamp}
                        </div>

                        {check.details.responseBody && (
                          <div>
                            <strong>Response Body:</strong>
                            <pre className="mt-1 bg-white p-2 rounded border text-xs overflow-x-auto">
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
            {envChecks.every((env) => env.isSet) ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )}
            Environment Variables
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            {envChecks.every((env) => env.isSet)
              ? "Environment variables configured"
              : "Some environment variables are missing"}
          </p>

          <Collapsible>
            <CollapsibleTrigger
              className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
              onClick={() => toggleExpanded("env-vars")}
            >
              {expandedItems.has("env-vars") ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
              View Details ({envChecks.filter((env) => env.isSet).length} items)
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              <div className="space-y-2">
                {envChecks.map((env) => (
                  <div key={env.name} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm font-mono">{env.name}</span>
                    <div className="flex items-center gap-2">
                      {env.isSet ? (
                        <>
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-xs text-green-600">Set</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-red-500" />
                          <span className="text-xs text-red-600">Missing</span>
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
              <strong>Timestamp:</strong> {lastUpdated?.toLocaleString() || "Never"}
            </div>
            <div>
              <strong>User Agent:</strong>{" "}
              {typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 50) + "..." : "N/A"}
            </div>
            <div>
              <strong>URL:</strong> {typeof window !== "undefined" ? window.location.origin : "N/A"}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System Status Summary */}
      {lastUpdated && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <AlertTriangle className="h-4 w-4" />
              System check completed with {errorCount} errors and {warningCount} warnings
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
