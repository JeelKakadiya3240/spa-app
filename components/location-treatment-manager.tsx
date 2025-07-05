"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, Copy, DollarSign, Clock, MapPin, Plus, Minus } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { getAllTreatments, getAllTreatmentAddons } from "@/lib/treatments"
import {
  getAllLocations,
  getLocationTreatments,
  getLocationAddons,
  copyTreatmentsToLocation,
  updateLocationTreatment,
  updateLocationAddon,
} from "@/lib/locations"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  category: string
  is_active: boolean
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  category: string
  is_active: boolean
}

interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  price_adjustment: number
  treatments?: Treatment
}

interface LocationAddon {
  id: string
  location_id: string
  addon_id: string
  is_available: boolean
  price_adjustment: number
  treatment_addons?: TreatmentAddon
}

interface Location {
  id: string
  name: string
  city: string
  state: string
}

interface LocationTreatmentManagerProps {
  locationId: string
  locationName: string
}

export function LocationTreatmentManager({ locationId, locationName }: LocationTreatmentManagerProps) {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [locationAddons, setLocationAddons] = useState<LocationAddon[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copyFromLocation, setCopyFromLocation] = useState<string>("")
  const [copying, setCopying] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")

  useEffect(() => {
    loadData()
  }, [locationId])

  const loadData = async () => {
    setLoading(true)
    setError(null)

    try {
      const [treatmentsResult, addonsResult, locationTreatmentsResult, locationAddonsResult, locationsResult] =
        await Promise.all([
          getAllTreatments(),
          getAllTreatmentAddons(),
          getLocationTreatments(locationId),
          getLocationAddons(locationId),
          getAllLocations(),
        ])

      if (treatmentsResult.error) throw new Error(treatmentsResult.error)
      if (addonsResult.error) throw new Error(addonsResult.error)
      if (locationTreatmentsResult.error) throw new Error(locationTreatmentsResult.error)
      if (locationAddonsResult.error) throw new Error(locationAddonsResult.error)
      if (locationsResult.error) throw new Error(locationsResult.error)

      setTreatments(treatmentsResult.treatments || [])
      setAddons(addonsResult.addons || [])
      setLocationTreatments(locationTreatmentsResult.treatments || [])
      setLocationAddons(locationAddonsResult.addons || [])
      setLocations(locationsResult.locations?.filter((loc) => loc.id !== locationId) || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleCopyTreatments = async () => {
    if (!copyFromLocation) return

    setCopying(true)
    try {
      const result = await copyTreatmentsToLocation(copyFromLocation, locationId)
      if (result.error) {
        throw new Error(result.error)
      }

      await loadData() // Reload data
      setCopyFromLocation("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to copy treatments")
    } finally {
      setCopying(false)
    }
  }

  const handleTreatmentToggle = async (treatmentId: string, isAvailable: boolean) => {
    try {
      const result = await updateLocationTreatment(locationId, treatmentId, { is_available: isAvailable })
      if (result.error) {
        throw new Error(result.error)
      }
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update treatment")
    }
  }

  const handleAddonToggle = async (addonId: string, isAvailable: boolean) => {
    try {
      const result = await updateLocationAddon(locationId, addonId, { is_available: isAvailable })
      if (result.error) {
        throw new Error(result.error)
      }
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update addon")
    }
  }

  const handlePriceAdjustment = async (type: "treatment" | "addon", id: string, adjustment: number) => {
    try {
      if (type === "treatment") {
        const result = await updateLocationTreatment(locationId, id, { price_adjustment: adjustment })
        if (result.error) throw new Error(result.error)
      } else {
        const result = await updateLocationAddon(locationId, id, { price_adjustment: adjustment })
        if (result.error) throw new Error(result.error)
      }
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update price")
    }
  }

  const getLocationTreatment = (treatmentId: string) => {
    return locationTreatments.find((lt) => lt.treatment_id === treatmentId)
  }

  const getLocationAddon = (addonId: string) => {
    return locationAddons.find((la) => la.addon_id === addonId)
  }

  const calculateAdjustedPrice = (basePrice: number, adjustment: number) => {
    return basePrice + adjustment
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || addon.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const categories = [...new Set([...treatments.map((t) => t.category), ...addons.map((a) => a.category)])]

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading treatment configuration...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Treatment Configuration</h1>
          <p className="text-gray-600 flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            {locationName}
          </p>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2 bg-transparent">
              <Copy className="h-4 w-4" />
              Copy from Location
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Copy Treatments from Another Location</DialogTitle>
              <DialogDescription>Select a location to copy all treatment configurations from.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="copy-location">Source Location</Label>
                <Select value={copyFromLocation} onValueChange={setCopyFromLocation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select location to copy from" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name} - {location.city}, {location.state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button onClick={handleCopyTreatments} disabled={!copyFromLocation || copying}>
                  {copying ? "Copying..." : "Copy Treatments"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search treatments and add-ons..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
          <TabsTrigger value="addons">Add-ons ({filteredAddons.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          {filteredTreatments.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No treatments found matching your criteria.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredTreatments.map((treatment) => {
                const locationTreatment = getLocationTreatment(treatment.id)
                const isAvailable = locationTreatment?.is_available ?? false
                const priceAdjustment = locationTreatment?.price_adjustment ?? 0
                const adjustedPrice = calculateAdjustedPrice(treatment.base_price, priceAdjustment)

                return (
                  <Card key={treatment.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-lg">{treatment.name}</CardTitle>
                          <CardDescription>{treatment.description}</CardDescription>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              Base: ${treatment.base_price}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {treatment.duration} min
                            </span>
                            <Badge variant="secondary">{treatment.category}</Badge>
                          </div>
                        </div>
                        <Switch
                          checked={isAvailable}
                          onCheckedChange={(checked) => handleTreatmentToggle(treatment.id, checked)}
                        />
                      </div>
                    </CardHeader>
                    {isAvailable && (
                      <CardContent className="pt-0">
                        <Separator className="mb-4" />
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label htmlFor={`price-${treatment.id}`}>Price Adjustment</Label>
                            <div className="text-sm font-medium">Final Price: ${adjustedPrice}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePriceAdjustment("treatment", treatment.id, priceAdjustment - 5)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <Input
                              id={`price-${treatment.id}`}
                              type="number"
                              value={priceAdjustment}
                              onChange={(e) => {
                                const value = Number.parseFloat(e.target.value) || 0
                                handlePriceAdjustment("treatment", treatment.id, value)
                              }}
                              className="text-center"
                              step="0.01"
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePriceAdjustment("treatment", treatment.id, priceAdjustment + 5)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    )}
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          {filteredAddons.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No add-ons found matching your criteria.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredAddons.map((addon) => {
                const locationAddon = getLocationAddon(addon.id)
                const isAvailable = locationAddon?.is_available ?? false
                const priceAdjustment = locationAddon?.price_adjustment ?? 0
                const adjustedPrice = calculateAdjustedPrice(addon.base_price, priceAdjustment)

                return (
                  <Card key={addon.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-lg">{addon.name}</CardTitle>
                          <CardDescription>{addon.description}</CardDescription>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              Base: ${addon.base_price}
                            </span>
                            <Badge variant="secondary">{addon.category}</Badge>
                          </div>
                        </div>
                        <Switch
                          checked={isAvailable}
                          onCheckedChange={(checked) => handleAddonToggle(addon.id, checked)}
                        />
                      </div>
                    </CardHeader>
                    {isAvailable && (
                      <CardContent className="pt-0">
                        <Separator className="mb-4" />
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label htmlFor={`addon-price-${addon.id}`}>Price Adjustment</Label>
                            <div className="text-sm font-medium">Final Price: ${adjustedPrice}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePriceAdjustment("addon", addon.id, priceAdjustment - 5)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <Input
                              id={`addon-price-${addon.id}`}
                              type="number"
                              value={priceAdjustment}
                              onChange={(e) => {
                                const value = Number.parseFloat(e.target.value) || 0
                                handlePriceAdjustment("addon", addon.id, value)
                              }}
                              className="text-center"
                              step="0.01"
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePriceAdjustment("addon", addon.id, priceAdjustment + 5)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    )}
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

// Export as default
export default LocationTreatmentManager
