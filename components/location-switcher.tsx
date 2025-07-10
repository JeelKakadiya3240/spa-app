"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { MapPin, ChevronDown, Check, Building2 } from "lucide-react"

interface Location {
  id: string
  name: string
  city: string
  state: string
  slug: string
  is_active: boolean
}

interface LocationSwitcherProps {
  locations: Location[]
  currentLocationId: string | null
  onLocationChange: (locationId: string) => void
}

export function LocationSwitcher({ locations, currentLocationId, onLocationChange }: LocationSwitcherProps) {
  const [open, setOpen] = useState(false)

  const currentLocation = locations.find((loc) => loc.id === currentLocationId)

  const handleLocationSelect = (locationId: string) => {
    onLocationChange(locationId)
    setOpen(false)
  }

  const getLocationDisplay = (location: Location) => {
    if (location.id === "all") {
      return location.name
    }
    return `${location.name} • ${location.city}, ${location.state}`
  }

  const getLocationShortName = (location: Location) => {
    if (location.id === "all") {
      return location.name
    }
    return location.name
  }

  if (locations.length <= 1) {
    return null
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex items-center space-x-2 min-w-[200px] justify-between bg-transparent">
          <div className="flex items-center space-x-2">
            {currentLocationId === "all" ? <Building2 className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
            <span className="truncate">
              {currentLocation ? getLocationShortName(currentLocation) : "Select Location"}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[300px]">
        {locations.map((location) => (
          <DropdownMenuItem
            key={location.id}
            onClick={() => handleLocationSelect(location.id)}
            className="flex items-center justify-between p-3"
          >
            <div className="flex items-center space-x-3">
              {location.id === "all" ? (
                <Building2 className="h-4 w-4 text-blue-500" />
              ) : (
                <MapPin className="h-4 w-4 text-gray-500" />
              )}
              <div className="flex flex-col">
                <span className="font-medium">{location.name}</span>
                {location.city && location.state && (
                  <span className="text-sm text-gray-500">
                    {location.city}, {location.state}
                  </span>
                )}
              </div>
            </div>
            {currentLocationId === location.id && (
              <div className="flex items-center space-x-2">
                <Badge variant="secondary" className="text-xs">
                  Current
                </Badge>
                <Check className="h-4 w-4 text-green-500" />
              </div>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
