"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MapPin, ChevronDown, Check, Globe } from "lucide-react"
import { setCurrentLocation } from "@/lib/user"

interface LocationSwitcherProps {
  currentLocation?: any
  availableLocations?: any[]
  userRole?: string
  onLocationChange?: (location: any) => void
}

export function LocationSwitcher({
  currentLocation,
  availableLocations = [],
  userRole = "staff",
  onLocationChange,
}: LocationSwitcherProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleLocationChange = async (location: any) => {
    if (location.id === currentLocation?.id) return

    setIsLoading(true)
    try {
      const result = await setCurrentLocation(location.id)

      if (result.error) {
        console.error("Failed to change location:", result.error)
        return
      }

      onLocationChange?.(location)
    } catch (error) {
      console.error("Error changing location:", error)
    } finally {
      setIsLoading(false)
    }
  }

  // Admin and office users can switch between all locations
  const canSwitchLocations = userRole === "admin" || userRole === "office" || availableLocations.length > 1

  if (!canSwitchLocations) {
    // Single location or no switching allowed - show read-only
    return (
      <div className="flex items-center space-x-2 px-3 py-2 bg-gray-50 rounded-md">
        <MapPin className="h-4 w-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">
          {currentLocation?.isAllLocations ? "All Locations" : currentLocation?.name || "No Location"}
        </span>
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex items-center space-x-2 bg-transparent" disabled={isLoading}>
          {currentLocation?.isAllLocations ? <Globe className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
          <span className="hidden sm:inline">
            {currentLocation?.isAllLocations ? "All Locations" : currentLocation?.name || "Select Location"}
          </span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center space-x-2">
          <MapPin className="h-4 w-4" />
          <span>Switch Location</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {userRole === "admin" || userRole === "office" ? (
          <>
            <DropdownMenuLabel className="text-xs text-gray-500 font-normal">System Wide</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => handleLocationChange({ id: "all", name: "All Locations", isAllLocations: true })}
              className="flex items-center justify-between"
            >
              <div className="flex items-center space-x-2">
                <Globe className="h-4 w-4 text-blue-600" />
                <div className="flex flex-col">
                  <span className="font-medium">All Locations</span>
                  <span className="text-xs text-gray-500">System-wide view</span>
                </div>
              </div>
              {currentLocation?.id === "all" && <Check className="h-4 w-4 text-blue-600" />}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-gray-500 font-normal">Individual Locations</DropdownMenuLabel>
            {availableLocations.map((location) => (
              <DropdownMenuItem
                key={location.id}
                onClick={() => handleLocationChange(location)}
                className="flex items-center justify-between"
              >
                <div className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <div className="flex flex-col">
                    <span className="font-medium">{location.name}</span>
                    {location.city && <span className="text-xs text-gray-500">{location.city}</span>}
                  </div>
                </div>
                {currentLocation?.id === location.id && <Check className="h-4 w-4 text-blue-600" />}
              </DropdownMenuItem>
            ))}
          </>
        ) : (
          <>
            <DropdownMenuLabel className="text-xs text-gray-500 font-normal">Your Locations</DropdownMenuLabel>
            {availableLocations.map((location) => (
              <DropdownMenuItem
                key={location.id}
                onClick={() => handleLocationChange(location)}
                className="flex items-center justify-between"
              >
                <div className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <div className="flex flex-col">
                    <span className="font-medium">{location.name}</span>
                    {location.city && <span className="text-xs text-gray-500">{location.city}</span>}
                  </div>
                </div>
                {currentLocation?.id === location.id && <Check className="h-4 w-4 text-blue-600" />}
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
