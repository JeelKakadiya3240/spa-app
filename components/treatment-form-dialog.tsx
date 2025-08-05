"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MapPin, Clock, DollarSign, Package, AlertCircle } from "lucide-react"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  category: string
  is_active: boolean
  location_settings?: {
    location_id: string
    location_name: string
    custom_price?: number
    is_available: boolean
  }[]
}

interface Location {
  id: string
  name: string
  slug: string
  city?: string
  state?: string
}

interface Category {
  id: string
  name: string
  description: string
}

interface LocationSetting {
  location_id: string
  location_name: string
  custom_price?: number
  is_available: boolean
}

interface TreatmentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: any) => void
  treatment?: Treatment | null
  locations?: Location[]
  categories?: Category[]
}

export function TreatmentFormDialog({
  open,
  onOpenChange,
  onSubmit,
  treatment,
  locations = [],
  categories = [],
}: TreatmentFormDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    duration: 60,
    base_price: 100,
    category: "",
  })

  const [locationSettings, setLocationSettings] = useState<LocationSetting[]>([])
  const [loading, setLoading] = useState(false)

  // Initialize form data when treatment changes
  useEffect(() => {
    if (treatment) {
      setFormData({
        name: treatment.name,
        description: treatment.description,
        duration: treatment.duration,
        base_price: treatment.base_price,
        category: treatment.category,
      })
      setLocationSettings(treatment.location_settings || [])
    } else {
      setFormData({
        name: "",
        description: "",
        duration: 60,
        base_price: 100,
        category: "",
      })
      // Initialize location settings for all locations
      setLocationSettings(
        locations.map((location) => ({
          location_id: location.id,
          location_name: location.name,
          is_available: true,
        })),
      )
    }
  }, [treatment, locations])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const submitData = {
        ...formData,
        location_settings: locationSettings,
      }

      await onSubmit(submitData)
    } catch (error) {
      console.error("Error submitting treatment:", error)
    } finally {
      setLoading(false)
    }
  }

  const updateLocationSetting = (locationId: string, updates: Partial<LocationSetting>) => {
    setLocationSettings((prev) =>
      prev.map((setting) => (setting.location_id === locationId ? { ...setting, ...updates } : setting)),
    )
  }

  const isFormValid = formData.name.trim() && formData.description.trim() && formData.category

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{treatment ? "Edit Treatment" : "Create New Treatment"}</DialogTitle>
          <DialogDescription>
            {treatment
              ? "Update treatment details and location-specific settings"
              : "Add a new treatment to your spa menu with location-specific pricing"}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Treatment Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Deep Cleansing Facial"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.name}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe the treatment, its benefits, and what clients can expect..."
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="duration" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Duration (minutes) *
                    </Label>
                    <Input
                      id="duration"
                      type="number"
                      min="15"
                      max="300"
                      step="15"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 60 })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="base_price" className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      Base Price *
                    </Label>
                    <Input
                      id="base_price"
                      type="number"
                      min="0"
                      step="5"
                      value={formData.base_price}
                      onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Location Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Location Settings
                </CardTitle>
                <CardDescription>Configure availability and custom pricing for each location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {locations.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                    <p>No locations available. Please add locations first.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {locations.map((location) => {
                      const setting = locationSettings.find((s) => s.location_id === location.id) || {
                        location_id: location.id,
                        location_name: location.name,
                        is_available: true,
                      }

                      return (
                        <div key={location.id} className="border rounded-lg p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{location.name}</span>
                              {location.city && location.state && (
                                <Badge variant="outline" className="text-xs">
                                  {location.city}, {location.state}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Label htmlFor={`available-${location.id}`} className="text-sm">
                                Available
                              </Label>
                              <Switch
                                id={`available-${location.id}`}
                                checked={setting.is_available}
                                onCheckedChange={(checked) =>
                                  updateLocationSetting(location.id, { is_available: checked })
                                }
                              />
                            </div>
                          </div>

                          {setting.is_available && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor={`price-${location.id}`} className="text-sm">
                                  Custom Price (optional)
                                </Label>
                                <Input
                                  id={`price-${location.id}`}
                                  type="number"
                                  min="0"
                                  step="5"
                                  value={setting.custom_price || ""}
                                  onChange={(e) =>
                                    updateLocationSetting(location.id, {
                                      custom_price: e.target.value ? Number.parseFloat(e.target.value) : undefined,
                                    })
                                  }
                                  placeholder={`Base price: $${formData.base_price}`}
                                />
                              </div>
                              <div className="flex items-end">
                                <div className="text-sm text-muted-foreground">
                                  Final Price: ${setting.custom_price || formData.base_price}
                                  {setting.custom_price && setting.custom_price !== formData.base_price && (
                                    <Badge variant="outline" className="ml-2">
                                      {setting.custom_price > formData.base_price ? "+" : ""}
                                      {(
                                        ((setting.custom_price - formData.base_price) / formData.base_price) *
                                        100
                                      ).toFixed(0)}
                                      %
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </form>
        </ScrollArea>

        <Separator />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" onClick={handleSubmit} disabled={!isFormValid || loading}>
            {loading ? "Saving..." : treatment ? "Update Treatment" : "Create Treatment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
