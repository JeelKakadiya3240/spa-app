"use client"

import { useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { MapPin, Building2 } from "lucide-react"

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
}

export function LocationSwitcher({
  locations = [
    { id: "all", name: "All Locations", slug: "all" },
    { id: "1", name: "Downtown Spa", slug: "downtown", city: "Downtown", state: "CA", is_active: true },
    { id: "2", name: "Wellness Center", slug: "wellness", city: "Midtown", state: "CA", is_active: true },
    { id: "3", name: "Resort Spa", slug: "resort", city: "Resort", state: "CA", is_active: true },
  ],
  selectedLocation = "all",
  onLocationChange,
  variant = "default",
}: LocationSwitcherProps) {
  const [currentLocation, setCurrentLocation] = useState(selectedLocation)

  const handleLocationChange = (locationId: string) => {
    setCurrentLocation(locationId)
    onLocationChange?.(locationId)
  }

  const selectedLocationData = locations.find((loc) => loc.id === currentLocation)

  if (variant === "compact") {
    return (
      <Select value={currentLocation} onValueChange={handleLocationChange}>
        <SelectTrigger className="w-48">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            <SelectValue />
          </div>
        </SelectTrigger>
        <SelectContent>
          {locations.map((location) => (
            <SelectItem key={location.id} value={location.id}>
              <div className="flex items-center gap-2">
                {location.id === "all" ? <Building2 className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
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
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">Location:</span>
      </div>
      <Select value={currentLocation} onValueChange={handleLocationChange}>
        <SelectTrigger className="w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {locations.map((location) => (
            <SelectItem key={location.id} value={location.id}>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  {location.id === "all" ? <Building2 className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  <span>{location.name}</span>
                </div>
                {location.city && location.state && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    {location.city}, {location.state}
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
