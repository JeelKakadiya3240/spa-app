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
import { MapPin, Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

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
  currentLocationId: string
  onLocationChange: (locationId: string) => void
  className?: string
}

export function LocationSwitcher({ locations, currentLocationId, onLocationChange, className }: LocationSwitcherProps) {
  const [open, setOpen] = useState(false)

  const currentLocation = locations.find((loc) => loc.id === currentLocationId)

  if (locations.length === 0) {
    return null
  }

  if (locations.length === 1) {
    return (
      <div className={cn("flex items-center space-x-2 px-2 py-1", className)}>
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{locations[0].name}</p>
          <p className="text-xs text-muted-foreground truncate">
            {locations[0].city}, {locations[0].state}
          </p>
        </div>
      </div>
    )
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between", className)}
        >
          <div className="flex items-center space-x-2 min-w-0">
            <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <div className="flex-1 min-w-0 text-left">
              {currentLocation ? (
                <>
                  <p className="text-sm font-medium truncate">{currentLocation.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {currentLocation.city}, {currentLocation.state}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Select location...</p>
              )}
            </div>
          </div>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[300px]" align="start">
        <DropdownMenuLabel>Switch Location</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {locations.map((location) => (
          <DropdownMenuItem
            key={location.id}
            onClick={() => {
              onLocationChange(location.id)
              setOpen(false)
            }}
            className="flex items-center justify-between"
          >
            <div className="flex items-center space-x-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">{location.name}</p>
                <p className="text-xs text-muted-foreground">
                  {location.city}, {location.state}
                </p>
              </div>
            </div>
            {currentLocationId === location.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
