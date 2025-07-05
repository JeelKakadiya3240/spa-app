"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { MapPin, Building } from "lucide-react"
import { setCurrentLocation } from "@/lib/user"

interface LocationSelectorModalProps {
  open: boolean
  locations: any[]
  onLocationSelected: (location: any) => void
}

export function LocationSelectorModal({ open, locations, onLocationSelected }: LocationSelectorModalProps) {
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)

  const handleLocationSelect = async () => {
    if (!selectedLocationId) return

    setIsLoading(true)
    try {
      const result = await setCurrentLocation(selectedLocationId)

      if (result.error) {
        console.error("Failed to set location:", result.error)
        return
      }

      const selectedLocation = locations.find((loc) => loc.id === selectedLocationId)
      onLocationSelected(selectedLocation)
    } catch (error) {
      console.error("Error setting location:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={() => {}} modal>
      <DialogContent className="max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Select Your Location
          </DialogTitle>
          <DialogDescription>Choose the location you'll be working at today</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {locations.map((location) => (
            <Card
              key={location.id}
              className={`cursor-pointer transition-all hover:shadow-md ${
                selectedLocationId === location.id ? "ring-2 ring-blue-500 bg-blue-50" : ""
              }`}
              onClick={() => setSelectedLocationId(location.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-4 h-4 rounded-full border-2 ${
                      selectedLocationId === location.id ? "bg-blue-500 border-blue-500" : "border-gray-300"
                    }`}
                  />
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-gray-500" />
                      <h3 className="font-medium">{location.name}</h3>
                    </div>
                    {location.address && (
                      <p className="text-sm text-gray-600 mt-1">
                        {location.address}
                        {location.city && `, ${location.city}`}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-end pt-4">
          <Button onClick={handleLocationSelect} disabled={!selectedLocationId || isLoading}>
            {isLoading ? "Setting Location..." : "Continue"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
