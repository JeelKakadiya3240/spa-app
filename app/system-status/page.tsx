"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle, RefreshCw } from "lucide-react"
import { toast } from "sonner"

interface SystemCheck {
  name: string
  status: "success" | "error" | "warning" | "loading"
  message: string
  details?: any
}

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [loading, setLoading] = useState(false)

  const runSystemChecks = async () => {
    setLoading(true)
    const newChecks: SystemCheck[] = []

    // Check 1: Database Connection & Locations API
    try {
      const response = await fetch("/api/locations")
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.locations && data.locations.length > 0) {
          newChecks.push({
            name: "Database Connection",
            status: "success",
            message: `Connected successfully. Database is accessible.`,
          })
          newChecks.push({
            name: "Locations API",
            status: "success",
            message: `${data.locations.length} locations available`,
            details: data.locations,
          })
        } else {
          newChecks.push({
            name: "Database Connection",
            status: "warning",
            message: "Connected but no locations found",
          })
          newChecks.push({
            name: "Locations API",
            status: "warning",
            message: "No locations found in database",
          })
        }
      } else {
        newChecks.push({
          name: "Database Connection",
          status: "error",
          message: "Failed to connect to database",
        })
        newChecks.push({
          name: "Locations API",
          status: "error",
          message: "Failed to fetch locations",
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Database Connection",
        status: "error",
        message: `Database error: ${error}`,
      })
      newChecks.push({
        name: "Locations API",
        status: "error",
        message: `API error: ${error}`,
      })
    }

    // Check 2: Treatments API
    try {
      const response = await fetch("/api/treatments/enhanced")
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.treatments && data.treatments.length > 0) {
          newChecks.push({
            name: "Treatments API",
            status: "success",
            message: `${data.treatments.length} treatments available`,
            details: data.treatments,
          })
        } else {
          newChecks.push({
            name: "Treatments API",
            status: "warning",
            message: "No treatments found",
          })
        }
      } else {
        newChecks.push({
          name: "Treatments API",
          status: "error",
          message: "Failed to fetch treatments",
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Treatments API",
        status: "error",
        message: `Treatments API error: ${error}`,
      })
    }

    // Check 3: Rooms API
    try {
      const response = await fetch("/api/rooms")
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.rooms && data.rooms.length > 0) {
          newChecks.push({
            name: "Rooms API",
            status: "success",
            message: `${data.rooms.length} rooms available`,
            details: data.rooms,
          })
        } else {
          newChecks.push({
            name: "Rooms API",
            status: "warning",
            message: "No rooms found",
          })
        }
      } else {
        newChecks.push({
          name: "Rooms API",
          status: "error",
          message: "Failed to fetch rooms",
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Rooms API",
        status: "error",
        message: `Rooms API error: ${error}`,
      })
    }

    // Check 4: Room Types API
    try {
      const response = await fetch("/api/room-types")
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.room_types && data.room_types.length > 0) {
          newChecks.push({
            name: "Room Types API",
            status: "success",
            message: `${data.room_types.length} room types available`,
            details: data.room_types,
          })
        } else {
          newChecks.push({
            name: "Room Types API",
            status: "warning",
            message: "No room types found",
          })
        }
      } else {
        newChecks.push({
          name: "Room Types API",
          status: "error",
          message: "Failed to fetch room types",
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Room Types API",
        status: "error",
        message: `Room Types API error: ${error}`,
      })
    }

    // Check 5: Equipment API
    try {
      const response = await fetch("/api/equipment")
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.equipment && data.equipment.length > 0) {
          newChecks.push({
            name: "Equipment API",
            status: "success",
            message: `${data.equipment.length} equipment items available`,
            details: data.equipment,
          })
        } else {
          newChecks.push({
            name: "Equipment API",
            status: "warning",
            message: "No equipment found",
          })
        }
      } else {
        newChecks.push({
          name: "Equipment API",
          status: "error",
          message: "Failed to fetch equipment",
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Equipment API",
        status: "error",
        message: `Equipment API error: ${error}`,
      })
    }

    // Check 6: Clients API
    try {
      const response = await fetch("/api/clients")
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.clients && data.clients.length > 0) {
          newChecks.push({
            name: "Clients API",
            status: "success",
            message: `${data.clients.length} clients in system`,
            details: data.clients,
          })
        } else {
          newChecks.push({
            name: "Clients API",
            status: "warning",
            message: "No clients found",
          })
        }
      } else {
        newChecks.push({
          name: "Clients API",
          status: "error",
          message: "Failed to fetch clients",
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Clients API",
        status: "error",
        message: `Clients API error: ${error}`,
      })
    }

    // Check 7: Appointments API
    try {
      const response = await fetch("/api/appointments/integrated")
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          newChecks.push({
            name: "Appointments API",
            status: "success",
            message: `${data.appointments?.length || 0} appointments in system`,
            details: data.appointments,
          })
        } else {
          newChecks.push({
            name: "Appointments API",
            status: "warning",
            message: "No appointments found",
          })
        }
      } else {
        newChecks.push({
          name: "Appointments API",
          status: "error",
          message: "Failed to fetch appointments",
        })
      }
    } catch (error) {
      newChecks.push({
        name: "Appointments API",
        status: "error",
        message: `Appointments API error: ${error}`,
      })
    }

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
              {check.details && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-800">
                    View Details ({Array.isArray(check.details) ? check.details.length : "1"} items)
                  </summary>
                  <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-40">
                    {JSON.stringify(check.details, null, 2)}
                  </pre>
                </details>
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
    </div>
  )
}
