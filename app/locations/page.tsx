"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { AlertCircle, MapPin, Settings, Users, Calendar, Plus, Bug } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import Link from "next/link"
import { getAllLocations } from "@/lib/locations"
import { DashboardLayout } from "@/components/dashboard-layout"

interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
}

interface DebugInfo {
  functionCalled: boolean
  functionResult: any
  errorDetails: any
  supabaseConnection: boolean
  environmentVars: {
    hasSupabaseUrl: boolean
    hasAnonKey: boolean
    hasServiceKey: boolean
  }
  timestamp: string
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null)
  const [showDebug, setShowDebug] = useState(true)

  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    setLoading(true)
    setError(null)

    const debug: DebugInfo = {
      functionCalled: false,
      functionResult: null,
      errorDetails: null,
      supabaseConnection: false,
      environmentVars: {
        hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        hasServiceKey: false, // Can't check service key from client
      },
      timestamp: new Date().toISOString(),
    }

    try {
      console.log("🔍 Starting location fetch...")
      console.log("Environment check:", {
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ Present" : "❌ Missing",
        anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "✅ Present" : "❌ Missing",
      })

      debug.functionCalled = true

      console.log("📞 Calling getAllLocations()...")
      const result = await getAllLocations()

      debug.functionResult = result
      console.log("📊 getAllLocations result:", result)

      if (!result) {
        throw new Error("getAllLocations returned null/undefined")
      }

      if (result.error) {
        debug.errorDetails = result.error
        throw new Error(result.error)
      }

      if (!result.success) {
        debug.errorDetails = "Function returned success: false"
        throw new Error("Function returned success: false")
      }

      debug.supabaseConnection = true

      const locationData = result.locations || []
      console.log("📍 Location data:", locationData)
      console.log("📊 Found locations count:", locationData.length)

      if (locationData.length > 0) {
        console.log("🎯 Sample location:", locationData[0])
      }

      setLocations(locationData)
    } catch (err) {
      console.error("❌ Error loading locations:", err)
      debug.errorDetails = {
        message: err instanceof Error ? err.message : "Unknown error",
        stack: err instanceof Error ? err.stack : null,
        type: typeof err,
        stringified: JSON.stringify(err, null, 2),
      }
      setError(err instanceof Error ? err.message : "Failed to load locations")
    } finally {
      setDebugInfo(debug)
      setLoading(false)
      console.log("🏁 Location loading complete")
    }
  }

  const filteredLocations = locations.filter(
    (location) =>
      location.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading locations...</p>
            <p className="text-xs text-gray-400 mt-2">Checking database connection...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Debug Information Panel */}
        {showDebug && debugInfo && (
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bug className="h-4 w-4 text-orange-600" />
                  <CardTitle className="text-sm text-orange-800">Debug Information</CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDebug(false)}
                  className="text-orange-600 hover:text-orange-800"
                >
                  Hide
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-orange-800 mb-2">Function Status</h4>
                  <div className="space-y-1">
                    <div>Function Called: {debugInfo.functionCalled ? "✅ Yes" : "❌ No"}</div>
                    <div>Supabase Connection: {debugInfo.supabaseConnection ? "✅ Success" : "❌ Failed"}</div>
                    <div>Locations Found: {locations.length}</div>
                    <div>Timestamp: {debugInfo.timestamp}</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-orange-800 mb-2">Environment</h4>
                  <div className="space-y-1">
                    <div>Supabase URL: {debugInfo.environmentVars.hasSupabaseUrl ? "✅ Set" : "❌ Missing"}</div>
                    <div>Anon Key: {debugInfo.environmentVars.hasAnonKey ? "✅ Set" : "❌ Missing"}</div>
                  </div>
                </div>
              </div>

              {debugInfo.functionResult && (
                <div>
                  <h4 className="font-semibold text-orange-800 mb-2">Function Result</h4>
                  <pre className="bg-white p-2 rounded text-xs overflow-auto max-h-32">
                    {JSON.stringify(debugInfo.functionResult, null, 2)}
                  </pre>
                </div>
              )}

              {debugInfo.errorDetails && (
                <div>
                  <h4 className="font-semibold text-red-800 mb-2">Error Details</h4>
                  <pre className="bg-red-50 p-2 rounded text-xs overflow-auto max-h-32 text-red-700">
                    {JSON.stringify(debugInfo.errorDetails, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <div>{error}</div>
                {!showDebug && (
                  <Button variant="outline" size="sm" onClick={() => setShowDebug(true)} className="mt-2">
                    Show Debug Info
                  </Button>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Locations</h1>
            <p className="text-gray-600">Manage your business locations and their configurations</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadLocations}
              className="flex items-center gap-2 bg-transparent"
            >
              🔄 Retry
            </Button>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Location
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="max-w-md">
          <Input placeholder="Search locations..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>

        {/* Locations Grid */}
        {filteredLocations.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-gray-500">
              <div className="space-y-2">
                <div>
                  {searchTerm
                    ? "No locations found matching your search."
                    : "No locations found. Click 'Add Location' to get started."}
                </div>
                {!searchTerm && locations.length === 0 && (
                  <div className="text-xs text-gray-400">Total locations in database: {locations.length}</div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredLocations.map((location) => (
              <Card key={location.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{location.name}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {location.city}, {location.state}
                      </CardDescription>
                    </div>
                    <Badge variant={location.is_active ? "default" : "secondary"}>
                      {location.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-sm text-gray-600">
                    <p>{location.address}</p>
                    <p>
                      {location.city}, {location.state} {location.zip_code}
                    </p>
                    <p>{location.phone}</p>
                    <p>{location.email}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link href={`/locations/${location.id}/treatments`}>
                      <Button size="sm" variant="outline" className="flex items-center gap-1 bg-transparent">
                        <Settings className="h-3 w-3" />
                        Treatments
                      </Button>
                    </Link>
                    <Button size="sm" variant="outline" className="flex items-center gap-1 bg-transparent">
                      <Users className="h-3 w-3" />
                      Staff
                    </Button>
                    <Button size="sm" variant="outline" className="flex items-center gap-1 bg-transparent">
                      <Calendar className="h-3 w-3" />
                      Schedule
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
