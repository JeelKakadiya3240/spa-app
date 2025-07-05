"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, Copy, DollarSign, Plus, Settings, TrendingUp, Clock } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { updateLocationTreatment, updateLocationAddon, copyLocationTreatments, getAllLocations } from "@/lib/locations"
import { getAllTreatments, getAllTreatmentAddons } from "@/lib/treatments"
import { toast } from "@/hooks/use-toast"

interface Location {
  id: string
  name: string
  city: string
  state: string
  slug: string
  is_active: boolean
}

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
  treatment_id: string
  price_adjustment: number
  is_available: boolean
  treatment: Treatment
  final_price: number
}

interface LocationAddon {
  id: string
  addon_id: string
  price_adjustment: number
  is_available: boolean
  addon: TreatmentAddon
  final_price: number
}

interface LocationTreatmentManagerProps {
  location: Location
  locationTreatments: LocationTreatment[]
  locationAddons: LocationAddon[]
}

export default function LocationTreatmentManager({
  location,
  locationTreatments,
  locationAddons,
}: LocationTreatmentManagerProps) {
  const [treatments, setTreatments] = useState<LocationTreatment[]>(locationTreatments)
  const [addons, setAddons] = useState<LocationAddon[]>(locationAddons)
  const [allTreatments, setAllTreatments] = useState<Treatment[]>([])
  const [allAddons, setAllAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(false)
  const [locations, setLocations] = useState<Location[]>([])
  const [copyFromLocation, setCopyFromLocation] = useState("")
  const [priceAdjustment, setPriceAdjustment] = useState(0)
  const [showCopyDialog, setShowCopyDialog] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [treatmentsResult, addonsResult, locationsResult] = await Promise.all([
        getAllTreatments(),
        getAllTreatmentAddons(),
        getAllLocations(),
      ])

      if (treatmentsResult.success) {
        setAllTreatments(treatmentsResult.treatments || [])
      }
      if (addonsResult.success) {
        setAllAddons(addonsResult.addons || [])
      }
      if (locationsResult.success) {
        setLocations((locationsResult.locations || []).filter((l) => l.id !== location.id && l.is_active))
      }
    } catch (error) {
      console.error("Error loading data:", error)
    }
  }

  const handleTreatmentUpdate = async (
    treatmentId: string,
    updates: { price_adjustment: number; is_available: boolean },
  ) => {
    setLoading(true)
    try {
      const result = await updateLocationTreatment(location.id, treatmentId, updates)

      if (result.success) {
        setTreatments((prev) =>
          prev.map((t) =>
            t.treatment_id === treatmentId
              ? {
                  ...t,
                  price_adjustment: updates.price_adjustment,
                  is_available: updates.is_available,
                  final_price: t.treatment.base_price + updates.price_adjustment,
                }
              : t,
          ),
        )
        toast({
          title: "Treatment Updated",
          description: "Treatment settings have been saved successfully.",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update treatment",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddonUpdate = async (addonId: string, updates: { price_adjustment: number; is_available: boolean }) => {
    setLoading(true)
    try {
      const result = await updateLocationAddon(location.id, addonId, updates)

      if (result.success) {
        setAddons((prev) =>
          prev.map((a) =>
            a.addon_id === addonId
              ? {
                  ...a,
                  price_adjustment: updates.price_adjustment,
                  is_available: updates.is_available,
                  final_price: a.addon.base_price + updates.price_adjustment,
                }
              : a,
          ),
        )
        toast({
          title: "Add-on Updated",
          description: "Add-on settings have been saved successfully.",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update add-on",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddTreatment = async (treatmentId: string) => {
    setLoading(true)
    try {
      const result = await updateLocationTreatment(location.id, treatmentId, {
        price_adjustment: 0,
        is_available: true,
      })

      if (result.success) {
        // Find the treatment from allTreatments
        const treatment = allTreatments.find((t) => t.id === treatmentId)
        if (treatment) {
          const newLocationTreatment: LocationTreatment = {
            id: `new-${treatmentId}`,
            treatment_id: treatmentId,
            price_adjustment: 0,
            is_available: true,
            treatment: treatment,
            final_price: treatment.base_price,
          }
          setTreatments((prev) => [...prev, newLocationTreatment])
        }
        toast({
          title: "Treatment Added",
          description: "Treatment has been added to this location.",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to add treatment",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddAddon = async (addonId: string) => {
    setLoading(true)
    try {
      const result = await updateLocationAddon(location.id, addonId, {
        price_adjustment: 0,
        is_available: true,
      })

      if (result.success) {
        // Find the addon from allAddons
        const addon = allAddons.find((a) => a.id === addonId)
        if (addon) {
          const newLocationAddon: LocationAddon = {
            id: `new-${addonId}`,
            addon_id: addonId,
            price_adjustment: 0,
            is_available: true,
            addon: addon,
            final_price: addon.base_price,
          }
          setAddons((prev) => [...prev, newLocationAddon])
        }
        toast({
          title: "Add-on Added",
          description: "Add-on has been added to this location.",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to add add-on",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCopyTreatments = async () => {
    if (!copyFromLocation) return

    setLoading(true)
    try {
      const result = await copyLocationTreatments(copyFromLocation, location.id, priceAdjustment)

      if (result.success) {
        toast({
          title: "Treatments Copied",
          description: `Successfully copied ${result.copiedCount} treatments with ${priceAdjustment >= 0 ? "+" : ""}$${priceAdjustment} adjustment.`,
        })
        setShowCopyDialog(false)
        // Refresh the page to show updated data
        window.location.reload()
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to copy treatments",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const groupTreatmentsByCategory = (treatments: LocationTreatment[]) => {
    return treatments.reduce(
      (groups, treatment) => {
        const category = treatment.treatment.category || "Uncategorized"
        if (!groups[category]) {
          groups[category] = []
        }
        groups[category].push(treatment)
        return groups
      },
      {} as Record<string, LocationTreatment[]>,
    )
  }

  const groupAddonsByCategory = (addons: LocationAddon[]) => {
    return addons.reduce(
      (groups, addon) => {
        const category = addon.addon.category || "Uncategorized"
        if (!groups[category]) {
          groups[category] = []
        }
        groups[category].push(addon)
        return groups
      },
      {} as Record<string, LocationAddon[]>,
    )
  }

  const getAvailableTreatments = () => {
    const assignedIds = new Set(treatments.map((t) => t.treatment_id))
    return allTreatments.filter((t) => !assignedIds.has(t.id))
  }

  const getAvailableAddons = () => {
    const assignedIds = new Set(addons.map((a) => a.addon_id))
    return allAddons.filter((a) => !assignedIds.has(a.id))
  }

  const treatmentGroups = groupTreatmentsByCategory(treatments)
  const addonGroups = groupAddonsByCategory(addons)
  const availableTreatments = treatments.filter((t) => t.is_available)
  const availableAddons = addons.filter((a) => a.is_available)

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start">
        <div className="flex flex-wrap gap-2">
          <Dialog open={showCopyDialog} onOpenChange={setShowCopyDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2 bg-transparent">
                <Copy className="h-4 w-4" />
                Copy from Location
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Copy Treatments from Another Location</DialogTitle>
                <DialogDescription>
                  Copy all treatments and add-ons from another location with optional price adjustment.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="source-location">Source Location</Label>
                  <Select value={copyFromLocation} onValueChange={setCopyFromLocation}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select location to copy from" />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map((loc) => (
                        <SelectItem key={loc.id} value={loc.id}>
                          {loc.name} - {loc.city}, {loc.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="price-adjustment">Price Adjustment</Label>
                  <Input
                    id="price-adjustment"
                    type="number"
                    step="0.01"
                    value={priceAdjustment}
                    onChange={(e) => setPriceAdjustment(Number.parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Enter positive or negative amount to adjust all prices (e.g., 10 for +$10, -5 for -$5)
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleCopyTreatments} disabled={!copyFromLocation || loading}>
                    {loading ? "Copying..." : "Copy Treatments"}
                  </Button>
                  <Button variant="outline" onClick={() => setShowCopyDialog(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            <span>{availableTreatments.length} treatments available</span>
          </div>
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            <span>{availableAddons.length} add-ons available</span>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{treatments.length}</div>
            <p className="text-xs text-gray-500">{availableTreatments.length} available</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Add-ons</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{addons.length}</div>
            <p className="text-xs text-gray-500">{availableAddons.length} available</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Price Range</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {availableTreatments.length > 0
                ? `${formatPrice(Math.min(...availableTreatments.map((t) => t.final_price)))} - ${formatPrice(Math.max(...availableTreatments.map((t) => t.final_price)))}`
                : "N/A"}
            </div>
            <p className="text-xs text-gray-500">Treatment price range</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments ({treatments.length})</TabsTrigger>
          <TabsTrigger value="addons">Add-ons ({addons.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-6">
          {/* Available Treatments to Add */}
          {getAvailableTreatments().length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Add Treatments
                </CardTitle>
                <CardDescription>Select treatments from the global catalog to add to this location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {getAvailableTreatments().map((treatment) => (
                  <div key={treatment.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{treatment.name}</h4>
                      <p className="text-sm text-gray-600">{treatment.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <Badge variant="outline">
                          <DollarSign className="h-3 w-3 mr-1" />
                          {formatPrice(treatment.base_price)}
                        </Badge>
                        <Badge variant="outline">
                          <Clock className="h-3 w-3 mr-1" />
                          {treatment.duration}min
                        </Badge>
                        <Badge variant="secondary">{treatment.category}</Badge>
                      </div>
                    </div>
                    <Button onClick={() => handleAddTreatment(treatment.id)} disabled={loading}>
                      Add to Location
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Configured Treatments */}
          {Object.keys(treatmentGroups).length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No treatments configured for this location. Add treatments from the global catalog above or use "Copy
                from Location".
              </AlertDescription>
            </Alert>
          ) : (
            Object.entries(treatmentGroups).map(([category, categoryTreatments]) => (
              <Card key={category}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    {category}
                  </CardTitle>
                  <CardDescription>{categoryTreatments.length} treatments in this category</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {categoryTreatments.map((treatment) => (
                    <TreatmentRow
                      key={treatment.treatment_id}
                      treatment={treatment}
                      onUpdate={handleTreatmentUpdate}
                      loading={loading}
                    />
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-6">
          {/* Available Add-ons to Add */}
          {getAvailableAddons().length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Add Add-ons
                </CardTitle>
                <CardDescription>Select add-ons from the global catalog to add to this location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {getAvailableAddons().map((addon) => (
                  <div key={addon.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{addon.name}</h4>
                      <p className="text-sm text-gray-600">{addon.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <Badge variant="outline">
                          <DollarSign className="h-3 w-3 mr-1" />
                          {formatPrice(addon.base_price)}
                        </Badge>
                        <Badge variant="secondary">{addon.category}</Badge>
                      </div>
                    </div>
                    <Button onClick={() => handleAddAddon(addon.id)} disabled={loading}>
                      Add to Location
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Configured Add-ons */}
          {Object.keys(addonGroups).length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No add-ons configured for this location. Add add-ons from the global catalog above or use "Copy from
                Location".
              </AlertDescription>
            </Alert>
          ) : (
            Object.entries(addonGroups).map(([category, categoryAddons]) => (
              <Card key={category}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    {category}
                  </CardTitle>
                  <CardDescription>{categoryAddons.length} add-ons in this category</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {categoryAddons.map((addon) => (
                    <AddonRow key={addon.addon_id} addon={addon} onUpdate={handleAddonUpdate} loading={loading} />
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function TreatmentRow({
  treatment,
  onUpdate,
  loading,
}: {
  treatment: LocationTreatment
  onUpdate: (treatmentId: string, updates: { price_adjustment: number; is_available: boolean }) => void
  loading: boolean
}) {
  const [priceAdjustment, setPriceAdjustment] = useState(treatment.price_adjustment)
  const [isAvailable, setIsAvailable] = useState(treatment.is_available)
  const [hasChanges, setHasChanges] = useState(false)

  useEffect(() => {
    const changed = priceAdjustment !== treatment.price_adjustment || isAvailable !== treatment.is_available
    setHasChanges(changed)
  }, [priceAdjustment, isAvailable, treatment])

  const handleSave = () => {
    onUpdate(treatment.treatment_id, { price_adjustment: priceAdjustment, is_available: isAvailable })
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const finalPrice = treatment.treatment.base_price + priceAdjustment

  return (
    <div className="border rounded-lg p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="font-medium">{treatment.treatment.name}</h4>
            <Badge variant={isAvailable ? "default" : "secondary"}>{isAvailable ? "Available" : "Unavailable"}</Badge>
          </div>
          <p className="text-sm text-gray-600 mb-2">{treatment.treatment.description}</p>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>{treatment.treatment.duration} minutes</span>
            <span>Base: {formatPrice(treatment.treatment.base_price)}</span>
            <span className="flex items-center gap-1">
              <DollarSign className="h-3 w-3" />
              Final: {formatPrice(finalPrice)}
            </span>
          </div>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <Label htmlFor={`available-${treatment.treatment_id}`}>Availability</Label>
          <div className="flex items-center space-x-2 mt-1">
            <Switch id={`available-${treatment.treatment_id}`} checked={isAvailable} onCheckedChange={setIsAvailable} />
            <span className="text-sm">{isAvailable ? "Available" : "Unavailable"}</span>
          </div>
        </div>

        <div>
          <Label htmlFor={`adjustment-${treatment.treatment_id}`}>Price Adjustment ($)</Label>
          <Input
            id={`adjustment-${treatment.treatment_id}`}
            type="number"
            step="0.01"
            value={priceAdjustment}
            onChange={(e) => setPriceAdjustment(Number.parseFloat(e.target.value) || 0)}
            placeholder="0.00"
          />
          <p className="text-xs text-gray-500 mt-1">
            {priceAdjustment === 0
              ? "No adjustment"
              : `${priceAdjustment > 0 ? "+" : ""}${formatPrice(priceAdjustment)}`}
          </p>
        </div>

        <div>
          <Button onClick={handleSave} disabled={!hasChanges || loading} className="w-full">
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function AddonRow({
  addon,
  onUpdate,
  loading,
}: {
  addon: LocationAddon
  onUpdate: (addonId: string, updates: { price_adjustment: number; is_available: boolean }) => void
  loading: boolean
}) {
  const [priceAdjustment, setPriceAdjustment] = useState(addon.price_adjustment)
  const [isAvailable, setIsAvailable] = useState(addon.is_available)
  const [hasChanges, setHasChanges] = useState(false)

  useEffect(() => {
    const changed = priceAdjustment !== addon.price_adjustment || isAvailable !== addon.is_available
    setHasChanges(changed)
  }, [priceAdjustment, isAvailable, addon])

  const handleSave = () => {
    onUpdate(addon.addon_id, { price_adjustment: priceAdjustment, is_available: isAvailable })
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const finalPrice = addon.addon.base_price + priceAdjustment

  return (
    <div className="border rounded-lg p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="font-medium">{addon.addon.name}</h4>
            <Badge variant={isAvailable ? "default" : "secondary"}>{isAvailable ? "Available" : "Unavailable"}</Badge>
          </div>
          <p className="text-sm text-gray-600 mb-2">{addon.addon.description}</p>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>Base: {formatPrice(addon.addon.base_price)}</span>
            <span className="flex items-center gap-1">
              <DollarSign className="h-3 w-3" />
              Final: {formatPrice(finalPrice)}
            </span>
          </div>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <Label htmlFor={`available-${addon.addon_id}`}>Availability</Label>
          <div className="flex items-center space-x-2 mt-1">
            <Switch id={`available-${addon.addon_id}`} checked={isAvailable} onCheckedChange={setIsAvailable} />
            <span className="text-sm">{isAvailable ? "Available" : "Unavailable"}</span>
          </div>
        </div>

        <div>
          <Label htmlFor={`adjustment-${addon.addon_id}`}>Price Adjustment ($)</Label>
          <Input
            id={`adjustment-${addon.addon_id}`}
            type="number"
            step="0.01"
            value={priceAdjustment}
            onChange={(e) => setPriceAdjustment(Number.parseFloat(e.target.value) || 0)}
            placeholder="0.00"
          />
          <p className="text-xs text-gray-500 mt-1">
            {priceAdjustment === 0
              ? "No adjustment"
              : `${priceAdjustment > 0 ? "+" : ""}${formatPrice(priceAdjustment)}`}
          </p>
        </div>

        <div>
          <Button onClick={handleSave} disabled={!hasChanges || loading} className="w-full">
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  )
}
