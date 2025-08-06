"use client"

import { useState, useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { MapPin, Globe, Loader2 } from 'lucide-react'

interface Location {
  id: string
  name: string
  slug: string
  city?: string
  state?: string
  is_active?: boolean
}

interface LocationSwitcherProps {
  locations?: Location[]
  selectedLocation?: string
  onLocationChange?: (locationId: string) => void
  variant?: "default" | "compact"
  showAllOption?: boolean
  loading?: boolean
}

export function LocationSwitcher({
  locations = [],
  selectedLocation = "all",
  onLocationChange,
  variant = "default",
  showAllOption = true,
  loading = false,
}: LocationSwitcherProps) {
  const [currentLocation, setCurrentLocation] = useState(selectedLocation)

  // Update current location when prop changes
  useEffect(() => {
    setCurrentLocation(selectedLocation)
  }, [selectedLocation])

  // Add "All Locations" option if showAllOption is true
  const allLocationsOption = { 
    id: "all", 
    name: "All Locations", 
    slug: "all",
    is_active: true 
  }
  const locationOptions = showAllOption ? [allLocationsOption, ...locations] : locations

  const handleLocationChange = (locationId: string) => {
    setCurrentLocation(locationId)
    onLocationChange?.(locationId)
  }

  const selectedLocationData = locationOptions.find((loc) => loc.id === currentLocation)

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Loading locations...</span>
      </div>
    )
  }

  if (variant === "compact") {
    return (
      <Select value={currentLocation} onValueChange={handleLocationChange}>
        <SelectTrigger className="w-48">
          <div className="flex items-center gap-2">
            {currentLocation === "all" ? <Globe className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
            <SelectValue />
          </div>
        </SelectTrigger>
        <SelectContent>
          {locationOptions.map((location) => (
            <SelectItem key={location.id} value={location.id}>
              <div className="flex items-center gap-2">
                {location.id === "all" ? <Globe className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                <span>{location.name}</span>
                {location.city && location.state && (
                  <span className="text-xs text-muted-foreground">
                    {location.city}, {location.state}
                  </span>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2">
        {currentLocation === "all" ? (
          <Globe className="h-4 w-4 text-muted-foreground" />
        ) : (
          <MapPin className="h-4 w-4 text-muted-foreground" />
        )}
        <span className="text-sm font-medium">Location:</span>
      </div>
      <Select value={currentLocation} onValueChange={handleLocationChange}>
        <SelectTrigger className="w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {locationOptions.map((location) => (
            <SelectItem key={location.id} value={location.id}>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  {location.id === "all" ? (
                    <>
                      <Globe className="h-4 w-4" />
                      <span className="font-medium">{location.name}</span>
                    </>
                  ) : (
                    <>
                      <MapPin className="h-4 w-4" />
                      <span>{location.name}</span>
                    </>
                  )}
                </div>
                {location.city && location.state && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    {location.city}, {location.state}
                  </Badge>
                )}
                {location.id === "all" && (
                  <Badge variant="default" className="ml-2 text-xs">
                    {locations.length} locations
                  </Badge>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
