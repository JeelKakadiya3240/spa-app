"use client"

import { useState, useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { MapPin, Building2, Users } from "lucide-react"

interface Location {
  id: string
  name: string
  slug: string
  address: string
  phone: string
  is_active: boolean
  staff_count: number
  manager_name: string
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

  // Mock data - replace with actual API call
  useEffect(() => {
    const mockLocations: Location[] = [
      {
        id: "loc-1",
        name: "Downtown Spa",
        slug: "downtown-spa",
        address: "123 Main St, Downtown",
        phone: "(555) 123-4567",
        is_active: true,
        staff_count: 8,
        manager_name: "Sarah Johnson",
      },
      {
        id: "loc-2",
        name: "Uptown Spa",
        slug: "uptown-spa",
        address: "456 Oak Ave, Uptown",
        phone: "(555) 234-5678",
        is_active: true,
        staff_count: 6,
        manager_name: "Mike Chen",
      },
      {
        id: "loc-3",
        name: "Mall Spa",
        slug: "mall-spa",
        address: "789 Shopping Center, Mall",
        phone: "(555) 345-6789",
        is_active: true,
        staff_count: 4,
        manager_name: "Lisa Wong",
      },
    ]

    setLocations(mockLocations)
    setIsLoading(false)

    // Set default location if none selected
    if (!currentLocationId && mockLocations.length > 0) {
      setSelectedLocationId(mockLocations[0].id)
      onLocationChange?.(mockLocations[0].id)
    }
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
                  <Users className="h-3 w-3" />
                  <span className="text-xs">{location.staff_count}</span>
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
              <div className="flex items-center space-x-2">
                <MapPin className="h-3 w-3" />
                <span>{currentLocation.address}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span>📞</span>
                <span>{currentLocation.phone}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="h-3 w-3" />
                <span>{currentLocation.staff_count} staff members</span>
              </div>
              <div className="flex items-center space-x-2">
                <span>👤</span>
                <span>Manager: {currentLocation.manager_name}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
