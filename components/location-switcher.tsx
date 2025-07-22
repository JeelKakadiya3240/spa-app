"use client"

import { useState, useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { MapPin, Building2 } from "lucide-react"
import { getAllLocations } from "@/lib/locations"

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  is_active: boolean
}

interface LocationSwitcherProps {
  currentLocationId?: string
  onLocationChange?: (locationId: string) => void
  showDetails?: boolean
  variant?: "default" | "compact"
}

export function LocationSwitcher({
  currentLocationId = "",
  onLocationChange,
  showDetails = false,
  variant = "default",
}: LocationSwitcherProps) {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState(currentLocationId)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const result = await getAllLocations()
        if (result.success && result.locations) {
          setLocations(result.locations)

          // Set default location if none selected
          if (!currentLocationId && result.locations.length > 0) {
            setSelectedLocationId(result.locations[0].id)
            onLocationChange?.(result.locations[0].id)
          }
        }
      } catch (error) {
        console.error("Error fetching locations:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchLocations()
  }, [currentLocationId, onLocationChange])

  const handleLocationChange = (locationId: string) => {
    setSelectedLocationId(locationId)
    onLocationChange?.(locationId)
  }

  const currentLocation = locations.find((loc) => loc.id === selectedLocationId)

  if (isLoading) {
    return <div>Loading locations...</div>
  }

  if (variant === "compact") {
    return (
      <Select value={selectedLocationId || ""} onValueChange={handleLocationChange}>
        <SelectTrigger className="w-[200px]">
          <MapPin className="h-4 w-4 mr-2" />
          <SelectValue placeholder="Select location" />
        </SelectTrigger>
        <SelectContent>
          {locations.map((location) => (
            <SelectItem key={location.id} value={location.id}>
              <div className="flex items-center space-x-2">
                <Building2 className="h-4 w-4" />
                <span>{location.name}</span>
                {!location.is_active && <Badge variant="secondary">Inactive</Badge>}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Select Location</h3>
        <Badge variant="outline">{locations.length} locations</Badge>
      </div>

      <Select value={selectedLocationId || ""} onValueChange={handleLocationChange}>
        <SelectTrigger>
          <SelectValue placeholder="Choose a location to manage" />
        </SelectTrigger>
        <SelectContent>
          {locations.map((location) => (
            <SelectItem key={location.id} value={location.id}>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center space-x-2">
                  <Building2 className="h-4 w-4" />
                  <span className="font-medium">{location.name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  {!location.is_active && <Badge variant="secondary">Inactive</Badge>}
                </div>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {showDetails && currentLocation && (
        <div className="p-4 border rounded-lg bg-muted/50">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">{currentLocation.name}</h4>
              <Badge variant={currentLocation.is_active ? "default" : "secondary"}>
                {currentLocation.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              {currentLocation.address && (
                <div className="flex items-center space-x-2">
                  <MapPin className="h-3 w-3" />
                  <span>{currentLocation.address}</span>
                </div>
              )}
              {currentLocation.phone && (
                <div className="flex items-center space-x-2">
                  <span>📞</span>
                  <span>{currentLocation.phone}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
