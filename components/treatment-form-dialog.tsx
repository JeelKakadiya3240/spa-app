"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, DollarSign, Clock, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  base_duration_minutes: number
  category_id: string
  requires_consent: boolean
  consent_text?: string
  is_active: boolean
  location_settings?: LocationSetting[]
}

interface LocationSetting {
  id?: string
  location_id: string
  location_name?: string
  is_available: boolean
  price?: number
  duration_minutes?: number
}

interface Location {
  id: string
  name: string
  slug: string
}

interface Category {
  id: string
  name: string
  color: string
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
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: 0,
    base_duration_minutes: 60,
    category_id: "",
    requires_consent: false,
    consent_text: "",
    is_active: true,
  })

  const [locationSettings, setLocationSettings] = useState<LocationSetting[]>([])
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (treatment) {
      setFormData({
        name: treatment.name,
        description: treatment.description,
        base_price: treatment.base_price,
        base_duration_minutes: treatment.base_duration_minutes,
        category_id: treatment.category_id,
        requires_consent: treatment.requires_consent,
        consent_text: treatment.consent_text || "",
        is_active: treatment.is_active,
      })

      // Initialize location settings
      const settings = locations.map((location) => {
        const existing = treatment.location_settings?.find((ls) => ls.location_id === location.id)
        return {
          location_id: location.id,
          location_name: location.name,
          is_available: existing?.is_available || false,
          price: existing?.price,
          duration_minutes: existing?.duration_minutes,
        }
      })
      setLocationSettings(settings)
    } else {
      // Reset form for new treatment
      setFormData({
        name: "",
        description: "",
        base_price: 0,
        base_duration_minutes: 60,
        category_id: "",
        requires_consent: false,
        consent_text: "",
        is_active: true,
      })

      // Initialize empty location settings
      const settings = locations.map((location) => ({
        location_id: location.id,
        location_name: location.name,
        is_available: false,
        price: undefined,
        duration_minutes: undefined,
      }))
      setLocationSettings(settings)
    }
  }, [treatment, locations, open])

  const handleLocationSettingChange = (locationId: string, field: keyof LocationSetting, value: any) => {
    setLocationSettings((prev) =>
      prev.map((setting) => (setting.location_id === locationId ? { ...setting, [field]: value } : setting)),
    )
  }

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

    if (!formData.category_id) {
      toast({
        title: "Error",
        description: "Please select a category",
        variant: "destructive",
      })
      return
    }

    setLoading(true)

    try {
      const payload = {
        ...formData,
        location_settings: locationSettings.filter((ls) => ls.is_available),
      }

      const url = treatment ? `/api/treatments/${treatment.id}` : "/api/treatments"
      const method = treatment ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to save treatment")
      }

      toast({
        title: "Success",
        description: `Treatment ${treatment ? "updated" : "created"} successfully`,
      })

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

  const selectedCategory = categories.find((c) => c.id === formData.category_id)
  const availableLocations = locationSettings.filter((ls) => ls.is_available)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{treatment ? "Edit Treatment" : "Create New Treatment"}</DialogTitle>
          <DialogDescription>
            {treatment ? "Update treatment details and location settings" : "Add a new treatment to your spa menu"}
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
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Swedish Massage"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, category_id: value }))}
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
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe the treatment..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="base_price">Base Price ($)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="base_price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.base_price}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, base_price: Number.parseFloat(e.target.value) || 0 }))
                      }
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="base_duration">Base Duration (minutes)</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="base_duration"
                      type="number"
                      min="1"
                      value={formData.base_duration_minutes}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          base_duration_minutes: Number.parseInt(e.target.value) || 60,
                        }))
                      }
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_active: checked }))}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </CardContent>
          </Card>

          {/* Consent Requirements */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Consent Requirements</CardTitle>
              <CardDescription>Configure if this treatment requires client consent</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="requires_consent"
                  checked={formData.requires_consent}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, requires_consent: checked }))}
                />
                <Label htmlFor="requires_consent">Requires client consent</Label>
              </div>

              {formData.requires_consent && (
                <div className="space-y-2">
                  <Label htmlFor="consent_text">Consent Text</Label>
                  <Textarea
                    id="consent_text"
                    value={formData.consent_text}
                    onChange={(e) => setFormData((prev) => ({ ...prev, consent_text: e.target.value }))}
                    placeholder="Enter the consent text that clients must agree to..."
                    rows={3}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Location Availability */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Location Availability
              </CardTitle>
              <CardDescription>
                Configure which locations offer this treatment and set location-specific pricing
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {availableLocations.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {availableLocations.map((setting) => (
                    <Badge key={setting.location_id} variant="secondary">
                      {setting.location_name}
                      {setting.price && setting.price !== formData.base_price && (
                        <span className="ml-1">${setting.price}</span>
                      )}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="space-y-4">
                {locationSettings.map((setting) => (
                  <div key={setting.location_id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={setting.is_available}
                          onCheckedChange={(checked) =>
                            handleLocationSettingChange(setting.location_id, "is_available", checked)
                          }
                        />
                        <Label className="font-medium">{setting.location_name}</Label>
                      </div>
                    </div>

                    {setting.is_available && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                        <div className="space-y-2">
                          <Label>Custom Price (optional)</Label>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={setting.price || ""}
                              onChange={(e) =>
                                handleLocationSettingChange(
                                  setting.location_id,
                                  "price",
                                  e.target.value ? Number.parseFloat(e.target.value) : undefined,
                                )
                              }
                              placeholder={`Default: $${formData.base_price}`}
                              className="pl-10"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Custom Duration (optional)</Label>
                          <div className="relative">
                            <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="number"
                              min="1"
                              value={setting.duration_minutes || ""}
                              onChange={(e) =>
                                handleLocationSettingChange(
                                  setting.location_id,
                                  "duration_minutes",
                                  e.target.value ? Number.parseInt(e.target.value) : undefined,
                                )
                              }
                              placeholder={`Default: ${formData.base_duration_minutes}min`}
                              className="pl-10"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {availableLocations.length === 0 && (
                <div className="text-center py-6 text-muted-foreground">
                  <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                  <p>No locations selected</p>
                  <p className="text-sm">Enable at least one location to make this treatment bookable</p>
                </div>
              )}
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : treatment ? "Update Treatment" : "Create Treatment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
