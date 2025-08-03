"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, XCircle, AlertTriangle, Loader2, RefreshCw } from "lucide-react"

interface HealthCheck {
  name: string
  status: "healthy" | "warning" | "error" | "loading"
  message: string
  count?: number
  details?: any
}

export default function SystemHealthPage() {
  const [healthChecks, setHealthChecks] = useState<HealthCheck[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [lastCheck, setLastCheck] = useState<Date | null>(null)

  const runHealthChecks = async () => {
    setIsLoading(true)
    const checks: HealthCheck[] = []

    // Check 1: Locations API
    try {
      const response = await fetch("/api/locations")
      const data = await response.json()
      if (response.ok) {
        const count = data.data?.length || data.locations?.length || 0
        checks.push({
          name: "Locations API",
          status: count > 0 ? "healthy" : "warning",
          message: count > 0 ? `${count} locations available` : "No locations found",
          count,
          details: data,
        })
      } else {
        checks.push({
          name: "Locations API",
          status: "error",
          message: data.error || "Failed to fetch locations",
          details: data,
        })
      }
    } catch (error) {
      checks.push({
        name: "Locations API",
        status: "error",
        message: "Network error or API unavailable",
        details: { error: error instanceof Error ? error.message : "Unknown error" },
      })
    }

    // Check 2: Rooms API
    try {
      const response = await fetch("/api/rooms")
      const data = await response.json()
      if (response.ok) {
        const count = data.data?.length || data.rooms?.length || 0
        checks.push({
          name: "Rooms API",
          status: count > 0 ? "healthy" : "warning",
          message: count > 0 ? `${count} rooms available` : "No rooms found",
          count,
          details: data,
        })
      } else {
        checks.push({
          name: "Rooms API",
          status: "error",
          message: data.error || "Failed to fetch rooms",
          details: data,
        })
      }
    } catch (error) {
      checks.push({
        name: "Rooms API",
        status: "error",
        message: "Network error or API unavailable",
        details: { error: error instanceof Error ? error.message : "Unknown error" },
      })
    }

    // Check 3: Equipment API
    try {
      const response = await fetch("/api/equipment")
      const data = await response.json()
      if (response.ok) {
        const count = data.data?.length || data.equipment?.length || 0
        checks.push({
          name: "Equipment API",
          status: count > 0 ? "healthy" : "warning",
          message: count > 0 ? `${count} equipment items available` : "No equipment found",
          count,
          details: data,
        })
      } else {
        checks.push({
          name: "Equipment API",
          status: "error",
          message: data.error || "Failed to fetch equipment",
          details: data,
        })
      }
    } catch (error) {
      checks.push({
        name: "Equipment API",
        status: "error",
        message: "Network error or API unavailable",
        details: { error: error instanceof Error ? error.message : "Unknown error" },
      })
    }

    // Check 4: Treatments API
    try {
      const response = await fetch("/api/treatments")
      const data = await response.json()
      if (response.ok) {
        const count = data.data?.length || data.treatments?.length || 0
        checks.push({
          name: "Treatments API",
          status: count > 0 ? "healthy" : "warning",
          message: count > 0 ? `${count} treatments available` : "No treatments found",
          count,
          details: data,
        })
      } else {
        checks.push({
          name: "Treatments API",
          status: "error",
          message: data.error || "Failed to fetch treatments",
          details: data,
        })
      }
    } catch (error) {
      checks.push({
        name: "Treatments API",
        status: "error",
        message: "Network error or API unavailable",
        details: { error: error instanceof Error ? error.message : "Unknown error" },
      })
    }

    // Check 5: Clients API
    try {
      const response = await fetch("/api/clients")
      const data = await response.json()
      if (response.ok) {
        const count = data.data?.length || data.clients?.length || 0
        checks.push({
          name: "Clients API",
          status: count > 0 ? "healthy" : "warning",
          message: count > 0 ? `${count} clients available` : "No clients found",
          count,
          details: data,
        })
      } else {
        checks.push({
          name: "Clients API",
          status: "error",
          message: data.error || "Failed to fetch clients",
          details: data,
        })
      }
    } catch (error) {
      checks.push({
        name: "Clients API",
        status: "error",
        message: "Network error or API unavailable",
        details: { error: error instanceof Error ? error.message : "Unknown error" },
      })
    }

    // Check 6: Room Bookings API
    try {
      const response = await fetch("/api/room-bookings")
      const data = await response.json()
      if (response.ok) {
        const count = data.bookings?.length || data.data?.length || 0
        checks.push({
          name: "Room Bookings API",
          status: count > 0 ? "healthy" : "warning",
          message: count > 0 ? `${count} bookings available` : "No bookings found",
          count,
          details: data,
        })
      } else {
        checks.push({
          name: "Room Bookings API",
          status: "error",
          message: data.error || "Failed to fetch bookings",
          details: data,
        })
      }
    } catch (error) {
      checks.push({
        name: "Room Bookings API",
        status: "error",
        message: "Network error or API unavailable",
        details: { error: error instanceof Error ? error.message : "Unknown error" },
      })
    }

    // Check 7: Room Equipment Structure
    const roomsCheck = checks.find((c) => c.name === "Rooms API" && c.status === "healthy")
    if (roomsCheck && roomsCheck.details) {
      const rooms = roomsCheck.details.data || roomsCheck.details.rooms || []
      if (rooms.length > 0) {
        const roomWithEquipment = rooms.find((r: any) => r.room_equipment && r.room_equipment.length > 0)
        if (roomWithEquipment) {
          const equipment = roomWithEquipment.room_equipment[0]
          const hasCorrectStructure =
            equipment && "is_built_in" in equipment && "is_active" in equipment && !("is_permanent" in equipment)

          checks.push({
            name: "Room Equipment Structure",
            status: hasCorrectStructure ? "healthy" : "error",
            message: hasCorrectStructure
              ? "Room equipment has correct database structure"
              : "Room equipment has incorrect database structure",
            details: { sample_equipment: equipment, has_correct_structure: hasCorrectStructure },
          })
        } else {
          checks.push({
            name: "Room Equipment Structure",
            status: "warning",
            message: "No room equipment data found to verify structure",
            details: { message: "No equipment assignments found" },
          })
        }
      }
    }

    setHealthChecks(checks)
    setLastCheck(new Date())
    setIsLoading(false)
  }

  useEffect(() => {
    runHealthChecks()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-600" />
      case "loading":
        return <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      default:
        return null
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "border-green-200 bg-green-50"
      case "warning":
        return "border-yellow-200 bg-yellow-50"
      case "error":
        return "border-red-200 bg-red-50"
      case "loading":
        return "border-blue-200 bg-blue-50"
      default:
        return ""
    }
  }

  const healthyCount = healthChecks.filter((c) => c.status === "healthy").length
  const warningCount = healthChecks.filter((c) => c.status === "warning").length
  const errorCount = healthChecks.filter((c) => c.status === "error").length

  const overallStatus = errorCount > 0 ? "error" : warningCount > 0 ? "warning" : "healthy"

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Health Dashboard</h1>
          <p className="text-muted-foreground">Monitor the health of all system components</p>
        </div>
        <Button onClick={runHealthChecks} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Checking...
            </>
          ) : (
            <>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </>
          )}
        </Button>
      </div>

      {lastCheck && (
        <Alert className={getStatusColor(overallStatus)}>
          <div className="flex items-center gap-2">
            {getStatusIcon(overallStatus)}
            <AlertDescription>
              <div className="flex items-center justify-between w-full">
                <div>
                  <span className="font-medium">
                    System Status: {overallStatus.charAt(0).toUpperCase() + overallStatus.slice(1)}
                  </span>
                  <span className="ml-4 text-sm">Last checked: {lastCheck.toLocaleTimeString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-green-600">
                    {healthyCount} Healthy
                  </Badge>
                  {warningCount > 0 && (
                    <Badge variant="secondary" className="bg-yellow-600">
                      {warningCount} Warnings
                    </Badge>
                  )}
                  {errorCount > 0 && <Badge variant="destructive">{errorCount} Errors</Badge>}
                </div>
              </div>
            </AlertDescription>
          </div>
        </Alert>
      )}

      <div className="grid gap-4">
        {healthChecks.map((check, index) => (
          <Card key={index} className={getStatusColor(check.status)}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getStatusIcon(check.status)}
                  <span>{check.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      check.status === "healthy" ? "default" : check.status === "error" ? "destructive" : "secondary"
                    }
                  >
                    {check.status}
                  </Badge>
                  {check.count !== undefined && <Badge variant="outline">{check.count} records</Badge>}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm mb-3">{check.message}</p>
              {check.details && (
                <details className="group">
                  <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                    View Details
                  </summary>
                  <pre className="mt-2 text-xs bg-background p-3 rounded overflow-x-auto max-h-40 border">
                    {JSON.stringify(check.details, null, 2)}
                  </pre>
                </details>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {healthChecks.length === 0 && !isLoading && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">No health checks available</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
