"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { MapPin, DollarSign, Clock, AlertCircle, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { createTreatment, updateTreatment } from "@/lib/treatments"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_categories?: string
  consent_required: boolean
  consent_text?: string
  is_active: boolean
  location_settings?: Array<{
    id: string
    location_id: string
    treatment_id: string
    is_available: boolean
    price?: number
    duration?: number
  }>
}

interface Location {
  id: string
  name: string
  slug: string
  city: string
  state: string
  is_active: boolean
}

interface Category {
  id: string
  name: string
  color: string
  description?: string
}

interface LocationSetting {
  location_id: string
  is_available: boolean
  price?: number
  duration_minutes?: number
}

interface TreatmentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  treatment?: Treatment | null
  locations: Location[]
  categories: Category[]
  onSaved: () => void
}

export function TreatmentFormDialog({
  open,
  onOpenChange,
  treatment,
  locations,
  categories,
  onSaved,
}: TreatmentFormDialogProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: 0,
    duration: 60,
    treatment_categories: "",
    consent_required: false,
    consent_text: "",
    is_active: true,
  })
  const [locationSettings, setLocationSettings] = useState<LocationSetting[]>([])
  const { toast } = useToast()

  useEffect(() => {
    if (treatment) {
      setFormData({
        name: treatment.name || "",
        description: treatment.description || "",
        base_price: treatment.base_price || 0,
        duration: treatment.duration || 60,
        treatment_categories: treatment.treatment_categories || "",
        consent_required: treatment.consent_required || false,
        consent_text: treatment.consent_text || "",
        is_active: treatment.is_active !== false,
      })

      // Set location settings
      const settings = locations.map((location) => {
        const existingSetting = treatment.location_settings?.find((ls) => ls.location_id === location.id)
        return {
          location_id: location.id,
          is_available: existingSetting?.is_available || false,
          price: existingSetting?.price,
          duration_minutes: existingSetting?.duration,
        }
      })
      setLocationSettings(settings)
    } else {
      // Reset form for new treatment
      setFormData({
        name: "",
        description: "",
        base_price: 0,
        duration: 60,
        treatment_categories: "",
        consent_required: false,
        consent_text: "",
        is_active: true,
      })

      // Initialize location settings as all unavailable
      const settings = locations.map((location) => ({
        location_id: location.id,
        is_available: false,
        price: undefined,
        duration_minutes: undefined,
      }))
      setLocationSettings(settings)
    }
  }, [treatment, locations, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Treatment name is required",
        variant: "destructive",
      })
      return
    }

    if (formData.base_price < 0) {
      toast({
        title: "Error",
        description: "Price cannot be negative",
        variant: "destructive",
      })
      return
    }

    if (formData.duration < 1) {
      toast({
        title: "Error",
        description: "Duration must be at least 1 minute",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)

      const treatmentData = {
        ...formData,
        location_settings: locationSettings.filter((ls) => ls.is_available),
      }

      if (treatment) {
        await updateTreatment(treatment.id, treatmentData)
        toast({
          title: "Success",
          description: "Treatment updated successfully",
        })
      } else {
        await createTreatment(treatmentData)
        toast({
          title: "Success",
          description: "Treatment created successfully",
        })
      }

      onSaved()
    } catch (error) {
      console.error("Error saving treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save treatment",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const updateLocationSetting = (locationId: string, updates: Partial<LocationSetting>) => {
    setLocationSettings((prev) =>
      prev.map((setting) => (setting.location_id === locationId ? { ...setting, ...updates } : setting)),
    )
  }

  const getLocationSetting = (locationId: string) => {
    return locationSettings.find((ls) => ls.location_id === locationId)
  }

  const selectedCategory = categories.find((cat) => cat.id === formData.treatment_categories)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{treatment ? "Edit Treatment" : "Create New Treatment"}</DialogTitle>
          <DialogDescription>
            {treatment ? "Update treatment details and location settings" : "Add a new treatment to your spa services"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Treatment Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Deep Tissue Massage"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.treatment_categories}
                    onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category">
                        {selectedCategory && (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedCategory.color }} />
                            {selectedCategory.name}
                          </div>
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No category</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                            {category.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the treatment, its benefits, and what clients can expect..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="base_price">Base Price ($) *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="base_price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.base_price}
                      onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 60 })}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active (available for booking)</Label>
              </div>
            </CardContent>
          </Card>

          {/* Consent Requirements */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Consent Requirements</CardTitle>
              <CardDescription>Configure if this treatment requires special client consent</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="consent_required"
                  checked={formData.consent_required}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="consent_required">Requires client consent</Label>
              </div>

              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="consent_text">Consent Text</Label>
                  <Textarea
                    id="consent_text"
                    value={formData.consent_text}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Enter the consent text that clients must agree to..."
                    rows={3}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Location Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Location Availability
              </CardTitle>
              <CardDescription>
                Configure which locations offer this treatment and any location-specific pricing
              </CardDescription>
            </CardHeader>
            <CardContent>
              {locations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                  <p>No locations available. Please create locations first.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {locations.map((location) => {
                    const setting = getLocationSetting(location.id)
                    const isAvailable = setting?.is_available || false
                    const hasCustomPrice = setting?.price !== undefined && setting.price !== formData.base_price
                    const hasCustomDuration =
                      setting?.duration_minutes !== undefined && setting.duration_minutes !== formData.duration

                    return (
                      <div key={location.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <Switch
                              checked={isAvailable}
                              onCheckedChange={(checked) =>
                                updateLocationSetting(location.id, { is_available: checked })
                              }
                            />
                            <div>
                              <div className="font-medium">{location.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {location.city}, {location.state}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {hasCustomPrice && (
                              <Badge variant="outline" className="text-xs">
                                Custom Price
                              </Badge>
                            )}
                            {hasCustomDuration && (
                              <Badge variant="outline" className="text-xs">
                                Custom Duration
                              </Badge>
                            )}
                          </div>
                        </div>

                        {isAvailable && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t">
                            <div className="space-y-2">
                              <Label className="text-sm">Custom Price (optional)</Label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-3 h-3 w-3 text-muted-foreground" />
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={setting?.price || ""}
                                  onChange={(e) =>
                                    updateLocationSetting(location.id, {
                                      price: e.target.value ? Number.parseFloat(e.target.value) : undefined,
                                    })
                                  }
                                  placeholder={`Default: $${formData.base_price}`}
                                  className="pl-10 text-sm"
                                />
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label className="text-sm">Custom Duration (optional)</Label>
                              <div className="relative">
                                <Clock className="absolute left-3 top-3 h-3 w-3 text-muted-foreground" />
                                <Input
                                  type="number"
                                  min="1"
                                  value={setting?.duration_minutes || ""}
                                  onChange={(e) =>
                                    updateLocationSetting(location.id, {
                                      duration_minutes: e.target.value ? Number.parseInt(e.target.value) : undefined,
                                    })
                                  }
                                  placeholder={`Default: ${formData.duration}m`}
                                  className="pl-10 text-sm"
                                />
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

          <Separator />

          {/* Form Actions */}
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {treatment ? "Update Treatment" : "Create Treatment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
