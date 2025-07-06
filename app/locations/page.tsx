"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { getAllLocations, type Location } from "@/lib/locations"
import { LocationManagementDialog } from "@/components/location-management-dialog"
import { Plus, Search, MapPin, Phone, Mail, Settings, AlertCircle, RefreshCw, Building } from "lucide-react"

interface DebugInfo {
  environmentCheck: {
    hasSupabaseUrl: boolean
    hasAnonKey: boolean
    hasServiceKey: boolean
    supabaseUrlLength: number
    anonKeyLength: number
    serviceKeyLength: number
  }
  functionCalled: boolean
  functionResult: any
  connectionStatus: string
  errorDetails: any
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [managementDialogOpen, setManagementDialogOpen] = useState(false)
  const [showDebug, setShowDebug] = useState(false)
  const [debugInfo, setDebugInfo] = useState<DebugInfo>({
    environmentCheck: {
      hasSupabaseUrl: false,
      hasAnonKey: false,
      hasServiceKey: false,
      supabaseUrlLength: 0,
      anonKeyLength: 0,
      serviceKeyLength: 0,
    },
    functionCalled: false,
    functionResult: null,
    connectionStatus: "Not tested",
    errorDetails: null,
  })

  const loadLocations = async () => {
    console.log("🔍 [CLIENT] Starting loadLocations...")
    setLoading(true)
    setError(null)

    // Environment check
    const envCheck = {
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      supabaseUrlLength: process.env.NEXT_PUBLIC_SUPABASE_URL?.length || 0,
      anonKeyLength: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length || 0,
      serviceKeyLength: process.env.SUPABASE_SERVICE_ROLE_KEY?.length || 0,
    }

    console.log("🔍 [CLIENT] Environment check:", envCheck)

    setDebugInfo((prev) => ({
      ...prev,
      environmentCheck: envCheck,
    }))

    try {
      console.log("🔍 [CLIENT] Calling getAllLocations...")
      setDebugInfo((prev) => ({ ...prev, functionCalled: true }))

      const result = await getAllLocations()
      console.log("🔍 [CLIENT] getAllLocations result:", result)

      setDebugInfo((prev) => ({
        ...prev,
        functionResult: result,
        connectionStatus: result.success ? "Success" : "Failed",
        errorDetails: result.error || null,
      }))

      if (result.success && result.locations) {
        console.log("🔍 [CLIENT] Setting locations:", result.locations.length)
        setLocations(result.locations)
      } else {
        console.error("🔍 [CLIENT] Error:", result.error)
        setError(result.error || "Failed to load locations")
      }
    } catch (err) {
      console.error("🔍 [CLIENT] Unexpected error:", err)
      const errorMessage = err instanceof Error ? err.message : "Unexpected error occurred"
      setError(errorMessage)
      setDebugInfo((prev) => ({
        ...prev,
        connectionStatus: "Error",
        errorDetails: errorMessage,
      }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLocations()
  }, [])

  const handleLocationClick = (locationId: string) => {
    setSelectedLocationId(locationId)
    setManagementDialogOpen(true)
  }

  const handleLocationUpdated = () => {
    loadLocations() // Reload locations when one is updated
  }

  const filteredLocations = locations.filter(
    (location) =>
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Debug Panel - Only show if there are issues */}
        {(showDebug || error || locations.length === 0) && (
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-orange-800">
                  <AlertCircle className="h-5 w-5" />
                  Debug Information
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDebug(!showDebug)}
                  className="text-orange-700 hover:text-orange-800"
                >
                  {showDebug ? "Hide" : "Show"}
                </Button>
              </div>
            </CardHeader>
            {showDebug && (
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 className="font-semibold mb-2">Environment Variables:</h4>
                    <ul className="space-y-1">
                      <li className={debugInfo.environmentCheck.hasSupabaseUrl ? "text-green-600" : "text-red-600"}>
                        {debugInfo.environmentCheck.hasSupabaseUrl ? "✅" : "❌"} Supabase URL (
                        {debugInfo.environmentCheck.supabaseUrlLength} chars)
                      </li>
                      <li className={debugInfo.environmentCheck.hasAnonKey ? "text-green-600" : "text-red-600"}>
                        {debugInfo.environmentCheck.hasAnonKey ? "✅" : "❌"} Anon Key (
                        {debugInfo.environmentCheck.anonKeyLength} chars)
                      </li>
                      <li className={debugInfo.environmentCheck.hasServiceKey ? "text-green-600" : "text-red-600"}>
                        {debugInfo.environmentCheck.hasServiceKey ? "✅" : "❌"} Service Key (
                        {debugInfo.environmentCheck.serviceKeyLength} chars)
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Function Status:</h4>
                    <ul className="space-y-1">
                      <li className={debugInfo.functionCalled ? "text-green-600" : "text-red-600"}>
                        {debugInfo.functionCalled ? "✅" : "❌"} getAllLocations() called
                      </li>
                      <li className={debugInfo.connectionStatus === "Success" ? "text-green-600" : "text-red-600"}>
                        {debugInfo.connectionStatus === "Success" ? "✅" : "❌"} Connection:{" "}
                        {debugInfo.connectionStatus}
                      </li>
                      <li>📊 Locations found: {locations.length}</li>
                    </ul>
                  </div>
                </div>

                {debugInfo.errorDetails && (
                  <Alert className="border-red-200 bg-red-50">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-red-800">
                      <strong>Error:</strong> {debugInfo.errorDetails}
                    </AlertDescription>
                  </Alert>
                )}

                <Button onClick={loadLocations} variant="outline" size="sm" className="mt-4 bg-transparent">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry Loading
                </Button>
              </CardContent>
            )}
          </Card>
        )}

        {locations.length > 0 && <Separator />}

        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
            <p className="text-muted-foreground">Manage your business locations and their configurations</p>
          </div>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Location
          </Button>
        </div>

        {/* Search */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <Alert className="border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800">
              <strong>Error loading locations:</strong> {error}
            </AlertDescription>
          </Alert>
        ) : filteredLocations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchTerm ? "No locations found" : "No locations found. Click 'Add Location' to get started"}
              </h3>
              {searchTerm && (
                <p className="text-muted-foreground text-center">
                  Try adjusting your search terms or clear the search to see all locations.
                </p>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredLocations.map((location) => (
              <Card
                key={location.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => handleLocationClick(location.id)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Building className="h-5 w-5 text-blue-600" />
                        {location.name}
                      </CardTitle>
                      <CardDescription>
                        {location.city}, {location.state}
                      </CardDescription>
                    </div>
                    <Badge variant={location.is_active ? "default" : "secondary"}>
                      {location.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{location.address}</span>
                    </div>
                    {location.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{location.phone}</span>
                      </div>
                    )}
                    {location.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span>{location.email}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 bg-transparent"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleLocationClick(location.id)
                      }}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Manage
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Location Management Dialog */}
        {selectedLocationId && (
          <LocationManagementDialog
            location={locations.find((loc) => loc.id === selectedLocationId) || null}
            isOpen={managementDialogOpen}
            onClose={() => {
              setManagementDialogOpen(false)
              setSelectedLocationId(null)
            }}
            onLocationUpdated={handleLocationUpdated}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
