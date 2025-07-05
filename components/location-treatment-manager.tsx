"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Plus, Copy, DollarSign, Clock, Tag } from "lucide-react"
import { getAllTreatments, getAllTreatmentAddons, createTreatment, createTreatmentAddon } from "@/lib/treatments"
import {
  getLocationTreatments,
  getLocationAddons,
  updateLocationTreatment,
  updateLocationAddon,
  copyLocationTreatments,
  getAllLocations,
} from "@/lib/locations"

interface LocationTreatmentManagerProps {
  locationId: string
  locationName: string
}

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  category: string
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  category: string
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

interface Location {
  id: string
  name: string
  city: string
  state: string
}

export default function LocationTreatmentManager({ locationId, locationName }: LocationTreatmentManagerProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Data states
  const [allTreatments, setAllTreatments] = useState<Treatment[]>([])
  const [allAddons, setAllAddons] = useState<TreatmentAddon[]>([])
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [locationAddons, setLocationAddons] = useState<LocationAddon[]>([])
  const [allLocations, setAllLocations] = useState<Location[]>([])

  // Dialog states
  const [showNewTreatmentDialog, setShowNewTreatmentDialog] = useState(false)
  const [showNewAddonDialog, setShowNewAddonDialog] = useState(false)
  const [showCopyDialog, setShowCopyDialog] = useState(false)

  // Form states
  const [newTreatment, setNewTreatment] = useState({
    name: "",
    description: "",
    base_price: 0,
    duration: 30,
    category: "",
  })

  const [newAddon, setNewAddon] = useState({
    name: "",
    description: "",
    base_price: 0,
    category: "",
  })

  const [copySettings, setCopySettings] = useState({
    fromLocationId: "",
    priceAdjustment: 0,
  })

  useEffect(() => {
    loadData()
  }, [locationId])

  const loadData = async () => {
    setLoading(true)
    try {
      const [treatmentsRes, addonsRes, locationTreatmentsRes, locationAddonsRes, locationsRes] = await Promise.all([
        getAllTreatments(),
        getAllTreatmentAddons(),
        getLocationTreatments(locationId),
        getLocationAddons(locationId),
        getAllLocations(),
      ])

      if (treatmentsRes.success) setAllTreatments(treatmentsRes.treatments || [])
      if (addonsRes.success) setAllAddons(addonsRes.addons || [])
      if (locationTreatmentsRes.success) setLocationTreatments(locationTreatmentsRes.treatments || [])
      if (locationAddonsRes.success) setLocationAddons(locationAddonsRes.addons || [])
      if (locationsRes.success) {
        setAllLocations((locationsRes.locations || []).filter((loc: Location) => loc.id !== locationId))
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load treatment data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleTreatmentUpdate = async (
    treatmentId: string,
    data: { price_adjustment: number; is_available: boolean },
  ) => {
    setSaving(true)
    try {
      const result = await updateLocationTreatment(locationId, treatmentId, data)
      if (result.success) {
        await loadData()
        toast({
          title: "Success",
          description: "Treatment updated successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleAddonUpdate = async (addonId: string, data: { price_adjustment: number; is_available: boolean }) => {
    setSaving(true)
    try {
      const result = await updateLocationAddon(locationId, addonId, data)
      if (result.success) {
        await loadData()
        toast({
          title: "Success",
          description: "Add-on updated successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error updating add-on:", error)
      toast({
        title: "Error",
        description: "Failed to update add-on",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCreateTreatment = async () => {
    if (!newTreatment.name || !newTreatment.category) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const result = await createTreatment(newTreatment)
      if (result.success) {
        setNewTreatment({ name: "", description: "", base_price: 0, duration: 30, category: "" })
        setShowNewTreatmentDialog(false)
        await loadData()
        toast({
          title: "Success",
          description: "Treatment created successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCreateAddon = async () => {
    if (!newAddon.name || !newAddon.category) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const result = await createTreatmentAddon(newAddon)
      if (result.success) {
        setNewAddon({ name: "", description: "", base_price: 0, category: "" })
        setShowNewAddonDialog(false)
        await loadData()
        toast({
          title: "Success",
          description: "Add-on created successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error creating add-on:", error)
      toast({
        title: "Error",
        description: "Failed to create add-on",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCopyTreatments = async () => {
    if (!copySettings.fromLocationId) {
      toast({
        title: "Error",
        description: "Please select a location to copy from",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const result = await copyLocationTreatments(copySettings.fromLocationId, locationId, copySettings.priceAdjustment)
      if (result.success) {
        setCopySettings({ fromLocationId: "", priceAdjustment: 0 })
        setShowCopyDialog(false)
        await loadData()
        toast({
          title: "Success",
          description: `Copied ${result.copiedCount} treatments successfully`,
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error copying treatments:", error)
      toast({
        title: "Error",
        description: "Failed to copy treatments",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const groupTreatmentsByCategory = (treatments: LocationTreatment[]) => {
    const grouped: Record<string, LocationTreatment[]> = {}
    treatments.forEach((treatment) => {
      const category = treatment.treatment?.category || "Uncategorized"
      if (!grouped[category]) grouped[category] = []
      grouped[category].push(treatment)
    })
    return grouped
  }

  const groupAddonsByCategory = (addons: LocationAddon[]) => {
    const grouped: Record<string, LocationAddon[]> = {}
    addons.forEach((addon) => {
      const category = addon.addon?.category || "Uncategorized"
      if (!grouped[category]) grouped[category] = []
      grouped[category].push(addon)
    })
    return grouped
  }

  const getAvailableTreatments = () => {
    const assignedIds = new Set(locationTreatments.map((lt) => lt.treatment_id))
    return allTreatments.filter((t) => !assignedIds.has(t.id))
  }

  const getAvailableAddons = () => {
    const assignedIds = new Set(locationAddons.map((la) => la.addon_id))
    return allAddons.filter((a) => !assignedIds.has(a.id))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading treatments...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Treatment Management</h1>
          <p className="text-muted-foreground">Manage treatments and pricing for {locationName}</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showCopyDialog} onOpenChange={setShowCopyDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Copy className="h-4 w-4 mr-2" />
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
                  <Label htmlFor="fromLocation">Source Location</Label>
                  <Select
                    value={copySettings.fromLocationId}
                    onValueChange={(value) => setCopySettings((prev) => ({ ...prev, fromLocationId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select location to copy from" />
                    </SelectTrigger>
                    <SelectContent>
                      {allLocations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          {location.name} - {location.city}, {location.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="priceAdjustment">Price Adjustment ($)</Label>
                  <Input
                    id="priceAdjustment"
                    type="number"
                    step="0.01"
                    value={copySettings.priceAdjustment}
                    onChange={(e) =>
                      setCopySettings((prev) => ({
                        ...prev,
                        priceAdjustment: Number.parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder="0.00"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Positive values increase prices, negative values decrease them
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCopyDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCopyTreatments} disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Copy Treatments
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments ({locationTreatments.length})</TabsTrigger>
          <TabsTrigger value="addons">Add-ons ({locationAddons.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Location Treatments</h2>
            <Dialog open={showNewTreatmentDialog} onOpenChange={setShowNewTreatmentDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create New Treatment
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Treatment</DialogTitle>
                  <DialogDescription>
                    Add a new treatment to the global catalog. It will be available for all locations.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="treatmentName">Name *</Label>
                    <Input
                      id="treatmentName"
                      value={newTreatment.name}
                      onChange={(e) => setNewTreatment((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Treatment name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="treatmentDescription">Description</Label>
                    <Input
                      id="treatmentDescription"
                      value={newTreatment.description}
                      onChange={(e) => setNewTreatment((prev) => ({ ...prev, description: e.target.value }))}
                      placeholder="Treatment description"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="treatmentPrice">Base Price ($)</Label>
                      <Input
                        id="treatmentPrice"
                        type="number"
                        step="0.01"
                        value={newTreatment.base_price}
                        onChange={(e) =>
                          setNewTreatment((prev) => ({
                            ...prev,
                            base_price: Number.parseFloat(e.target.value) || 0,
                          }))
                        }
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <Label htmlFor="treatmentDuration">Duration (minutes)</Label>
                      <Input
                        id="treatmentDuration"
                        type="number"
                        value={newTreatment.duration}
                        onChange={(e) =>
                          setNewTreatment((prev) => ({
                            ...prev,
                            duration: Number.parseInt(e.target.value) || 30,
                          }))
                        }
                        placeholder="30"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="treatmentCategory">Category *</Label>
                    <Input
                      id="treatmentCategory"
                      value={newTreatment.category}
                      onChange={(e) => setNewTreatment((prev) => ({ ...prev, category: e.target.value }))}
                      placeholder="e.g., Facial, Body Treatment, etc."
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowNewTreatmentDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateTreatment} disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Create Treatment
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {Object.entries(groupTreatmentsByCategory(locationTreatments)).map(([category, treatments]) => (
            <Card key={category}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  {category}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {treatments.map((locationTreatment) => (
                  <TreatmentCard
                    key={locationTreatment.id}
                    locationTreatment={locationTreatment}
                    onUpdate={handleTreatmentUpdate}
                    saving={saving}
                  />
                ))}
              </CardContent>
            </Card>
          ))}

          {getAvailableTreatments().length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Available Treatments</CardTitle>
                <CardDescription>Treatments not yet configured for this location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {getAvailableTreatments().map((treatment) => (
                  <div key={treatment.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{treatment.name}</h4>
                      <p className="text-sm text-muted-foreground">{treatment.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <Badge variant="outline">
                          <DollarSign className="h-3 w-3 mr-1" />${treatment.base_price}
                        </Badge>
                        <Badge variant="outline">
                          <Clock className="h-3 w-3 mr-1" />
                          {treatment.duration}min
                        </Badge>
                        <Badge variant="secondary">{treatment.category}</Badge>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleTreatmentUpdate(treatment.id, { price_adjustment: 0, is_available: true })}
                      disabled={saving}
                    >
                      Add to Location
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Location Add-ons</h2>
            <Dialog open={showNewAddonDialog} onOpenChange={setShowNewAddonDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create New Add-on
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Add-on</DialogTitle>
                  <DialogDescription>
                    Add a new add-on to the global catalog. It will be available for all locations.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="addonName">Name *</Label>
                    <Input
                      id="addonName"
                      value={newAddon.name}
                      onChange={(e) => setNewAddon((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Add-on name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="addonDescription">Description</Label>
                    <Input
                      id="addonDescription"
                      value={newAddon.description}
                      onChange={(e) => setNewAddon((prev) => ({ ...prev, description: e.target.value }))}
                      placeholder="Add-on description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="addonPrice">Base Price ($)</Label>
                    <Input
                      id="addonPrice"
                      type="number"
                      step="0.01"
                      value={newAddon.base_price}
                      onChange={(e) =>
                        setNewAddon((prev) => ({
                          ...prev,
                          base_price: Number.parseFloat(e.target.value) || 0,
                        }))
                      }
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="addonCategory">Category *</Label>
                    <Input
                      id="addonCategory"
                      value={newAddon.category}
                      onChange={(e) => setNewAddon((prev) => ({ ...prev, category: e.target.value }))}
                      placeholder="e.g., Enhancement, Aftercare, etc."
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowNewAddonDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateAddon} disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Create Add-on
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {Object.entries(groupAddonsByCategory(locationAddons)).map(([category, addons]) => (
            <Card key={category}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  {category}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {addons.map((locationAddon) => (
                  <AddonCard
                    key={locationAddon.id}
                    locationAddon={locationAddon}
                    onUpdate={handleAddonUpdate}
                    saving={saving}
                  />
                ))}
              </CardContent>
            </Card>
          ))}

          {getAvailableAddons().length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Available Add-ons</CardTitle>
                <CardDescription>Add-ons not yet configured for this location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {getAvailableAddons().map((addon) => (
                  <div key={addon.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{addon.name}</h4>
                      <p className="text-sm text-muted-foreground">{addon.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <Badge variant="outline">
                          <DollarSign className="h-3 w-3 mr-1" />${addon.base_price}
                        </Badge>
                        <Badge variant="secondary">{addon.category}</Badge>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleAddonUpdate(addon.id, { price_adjustment: 0, is_available: true })}
                      disabled={saving}
                    >
                      Add to Location
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface TreatmentCardProps {
  locationTreatment: LocationTreatment
  onUpdate: (treatmentId: string, data: { price_adjustment: number; is_available: boolean }) => void
  saving: boolean
}

function TreatmentCard({ locationTreatment, onUpdate, saving }: TreatmentCardProps) {
  const [priceAdjustment, setPriceAdjustment] = useState(locationTreatment.price_adjustment)
  const [isAvailable, setIsAvailable] = useState(locationTreatment.is_available)

  const handleUpdate = () => {
    onUpdate(locationTreatment.treatment_id, {
      price_adjustment: priceAdjustment,
      is_available: isAvailable,
    })
  }

  const finalPrice = (locationTreatment.treatment?.base_price || 0) + priceAdjustment

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <h4 className="font-medium">{locationTreatment.treatment?.name}</h4>
          <Switch checked={isAvailable} onCheckedChange={setIsAvailable} disabled={saving} />
          <span className="text-sm text-muted-foreground">{isAvailable ? "Available" : "Unavailable"}</span>
        </div>
        <p className="text-sm text-muted-foreground mb-2">{locationTreatment.treatment?.description}</p>
        <div className="flex items-center gap-4">
          <Badge variant="outline">
            <Clock className="h-3 w-3 mr-1" />
            {locationTreatment.treatment?.duration}min
          </Badge>
          <Badge variant="secondary">{locationTreatment.treatment?.category}</Badge>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-sm text-muted-foreground">Base Price</div>
          <div className="font-medium">${locationTreatment.treatment?.base_price}</div>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor={`adjustment-${locationTreatment.id}`} className="text-sm">
            Adjustment ($)
          </Label>
          <Input
            id={`adjustment-${locationTreatment.id}`}
            type="number"
            step="0.01"
            value={priceAdjustment}
            onChange={(e) => setPriceAdjustment(Number.parseFloat(e.target.value) || 0)}
            className="w-24"
            disabled={saving}
          />
        </div>
        <div className="text-right">
          <div className="text-sm text-muted-foreground">Final Price</div>
          <div className="font-bold text-lg">${finalPrice.toFixed(2)}</div>
        </div>
        <Button onClick={handleUpdate} disabled={saving} size="sm">
          {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Update
        </Button>
      </div>
    </div>
  )
}

interface AddonCardProps {
  locationAddon: LocationAddon
  onUpdate: (addonId: string, data: { price_adjustment: number; is_available: boolean }) => void
  saving: boolean
}

function AddonCard({ locationAddon, onUpdate, saving }: AddonCardProps) {
  const [priceAdjustment, setPriceAdjustment] = useState(locationAddon.price_adjustment)
  const [isAvailable, setIsAvailable] = useState(locationAddon.is_available)

  const handleUpdate = () => {
    onUpdate(locationAddon.addon_id, {
      price_adjustment: priceAdjustment,
      is_available: isAvailable,
    })
  }

  const finalPrice = (locationAddon.addon?.base_price || 0) + priceAdjustment

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <h4 className="font-medium">{locationAddon.addon?.name}</h4>
          <Switch checked={isAvailable} onCheckedChange={setIsAvailable} disabled={saving} />
          <span className="text-sm text-muted-foreground">{isAvailable ? "Available" : "Unavailable"}</span>
        </div>
        <p className="text-sm text-muted-foreground mb-2">{locationAddon.addon?.description}</p>
        <Badge variant="secondary">{locationAddon.addon?.category}</Badge>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-sm text-muted-foreground">Base Price</div>
          <div className="font-medium">${locationAddon.addon?.base_price}</div>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor={`addon-adjustment-${locationAddon.id}`} className="text-sm">
            Adjustment ($)
          </Label>
          <Input
            id={`addon-adjustment-${locationAddon.id}`}
            type="number"
            step="0.01"
            value={priceAdjustment}
            onChange={(e) => setPriceAdjustment(Number.parseFloat(e.target.value) || 0)}
            className="w-24"
            disabled={saving}
          />
        </div>
        <div className="text-right">
          <div className="text-sm text-muted-foreground">Final Price</div>
          <div className="font-bold text-lg">${finalPrice.toFixed(2)}</div>
        </div>
        <Button onClick={handleUpdate} disabled={saving} size="sm">
          {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Update
        </Button>
      </div>
    </div>
  )
}
