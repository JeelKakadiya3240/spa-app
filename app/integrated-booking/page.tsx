"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { IntegratedTreatmentBooking } from "@/components/integrated-treatment-booking"

interface Location {
  id: string
  name: string
  slug: string
  city: string
  state: string
  is_active: boolean
}

export default function IntegratedBookingPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchLocations() {
      try {
        const response = await fetch("/api/locations")
        if (!response.ok) {
          throw new Error("Failed to fetch locations")
        }
        const data = await response.json()
        setLocations(data.locations || [])

        // Auto-select first location if available
        if (data.locations && data.locations.length > 0) {
          setSelectedLocationId(data.locations[0].id)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load locations")
      } finally {
        setLoading(false)
      }
    }

    fetchLocations()
  }, [])

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading locations...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600">
              <p>Error: {error}</p>
              <Button onClick={() => window.location.reload()} className="mt-4" variant="outline">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (locations.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <p>No locations available for booking.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const selectedLocation = locations.find((loc) => loc.id === selectedLocationId)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Book Treatment</h1>
        <p className="text-muted-foreground mt-2">Select a location and book your spa treatment</p>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Select Location</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a location" />
            </SelectTrigger>
            <SelectContent>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name} - {location.city}, {location.state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedLocation && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <h3 className="font-semibold">{selectedLocation.name}</h3>
              <p className="text-sm text-muted-foreground">
                {selectedLocation.city}, {selectedLocation.state}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedLocationId && <IntegratedTreatmentBooking locationId={selectedLocationId} />}
    </div>
  )
}
