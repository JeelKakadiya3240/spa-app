"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DollarSign, Clock, MapPin, Package, AlertCircle, CheckCircle, Settings } from "lucide-react"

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
  treatment?: Treatment
  locations: Location[]
  categories: Category[]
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
    is_active: true,
  })

  const [locationSettings, setLocationSettings] = useState<LocationSetting[]>([])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Initialize form data when treatment changes
  useEffect(() => {
    if (treatment) {
      setFormData({
        name: treatment.name,
        description: treatment.description,
        duration: treatment.duration,
        base_price: treatment.base_price,
        category: treatment.category,
        is_active: treatment.is_active,
      })

      // Initialize location settings
      const settings = locations.map((location) => {
        const existingSetting = (treatment.location_settings || []).find((ls) => ls.location_id === location.id)
        return {
          location_id: location.id,
          location_name: location.name,
          custom_price: existingSetting?.custom_price,
          is_available: existingSetting?.is_available ?? true,
        }
      })
      setLocationSettings(settings)
    } else {
      // Reset form for new treatment
      setFormData({
        name: "",
        description: "",
        duration: 60,
        base_price: 100,
        category: "",
        is_active: true,
      })

      // Initialize location settings for new treatment
      const settings = locations.map((location) => ({
        location_id: location.id,
        location_name: location.name,
        custom_price: undefined,
        is_available: true,
      }))
      setLocationSettings(settings)
    }

    setErrors({})
  }, [treatment, locations, open])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Treatment name is required"
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required"
    }

    if (formData.duration <= 0) {
      newErrors.duration = "Duration must be greater than 0"
    }

    if (formData.base_price <= 0) {
      newErrors.base_price = "Base price must be greater than 0"
    }

    if (!formData.category) {
      newErrors.category = "Category is required"
    }

    // Validate location settings
    locationSettings.forEach((setting, index) => {
      if (setting.custom_price !== undefined && setting.custom_price <= 0) {
        newErrors[`location_${index}`] = "Custom price must be greater than 0"
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setLoading(true)
    try {
      const submitData = {
        ...formData,
        location_settings: locationSettings,
      }

      await onSubmit(submitData)
      onOpenChange(false)
    } catch (error) {
      console.error("Error submitting treatment:", error)
      setErrors({ submit: "Failed to save treatment. Please try again." })
    } finally {
      setLoading(false)
    }
  }

  const updateLocationSetting = (locationId: string, field: keyof LocationSetting, value: any) => {
    setLocationSettings((prev) =>
      prev.map((setting) => (setting.location_id === locationId ? { ...setting, [field]: value } : setting)),
    )
  }

  const getEffectivePrice = (setting: LocationSetting) => {
    return setting.custom_price || formData.base_price
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{treatment ? "Edit Treatment" : "Create New Treatment"}</DialogTitle>
          <DialogDescription>
            {treatment
              ? "Update treatment details and location-specific settings"
              : "Add a new treatment to your service catalog"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="basic">Basic Information</TabsTrigger>
              <TabsTrigger value="locations">Location Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Treatment Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Deep Cleansing Facial"
                    className={errors.name ? "border-destructive" : ""}
                  />
                  {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger className={errors.category ? "border-destructive" : ""}>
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
                  {errors.category && <p className="text-sm text-destructive">{errors.category}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe the treatment, its benefits, and what clients can expect..."
                  rows={3}
                  className={errors.description ? "border-destructive" : ""}
                />
                {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      value={formData.duration}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, duration: Number.parseInt(e.target.value) || 0 }))
                      }
                      className={`pl-10 ${errors.duration ? "border-destructive" : ""}`}
                    />
                  </div>
                  {errors.duration && <p className="text-sm text-destructive">{errors.duration}</p>}
                </div>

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
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, base_price: Number.parseFloat(e.target.value) || 0 }))
                      }
                      className={`pl-10 ${errors.base_price ? "border-destructive" : ""}`}
                    />
                  </div>
                  {errors.base_price && <p className="text-sm text-destructive">{errors.base_price}</p>}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_active: checked }))}
                />
                <Label htmlFor="is_active">Active Treatment</Label>
              </div>
            </TabsContent>

            <TabsContent value="locations" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Settings className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h3 className="font-medium">Location-Specific Settings</h3>
                    <p className="text-sm text-muted-foreground">
                      Configure availability and custom pricing for each location
                    </p>
                  </div>
                </div>

                {locationSettings.map((setting, index) => (
                  <Card key={setting.location_id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <CardTitle className="text-base">{setting.location_name}</CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={setting.is_available}
                            onCheckedChange={(checked) =>
                              updateLocationSetting(setting.location_id, "is_available", checked)
                            }
                          />
                          <Badge variant={setting.is_available ? "default" : "secondary"}>
                            {setting.is_available ? (
                              <>
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Available
                              </>
                            ) : (
                              <>
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Unavailable
                              </>
                            )}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Custom Price (optional)</Label>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder={`Base price: $${formData.base_price}`}
                              value={setting.custom_price || ""}
                              onChange={(e) =>
                                updateLocationSetting(
                                  setting.location_id,
                                  "custom_price",
                                  e.target.value ? Number.parseFloat(e.target.value) : undefined,
                                )
                              }
                              className={`pl-10 ${errors[`location_${index}`] ? "border-destructive" : ""}`}
                              disabled={!setting.is_available}
                            />
                          </div>
                          {errors[`location_${index}`] && (
                            <p className="text-sm text-destructive">{errors[`location_${index}`]}</p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label>Effective Price</Label>
                          <div className="flex items-center h-10 px-3 border rounded-md bg-muted">
                            <DollarSign className="h-4 w-4 mr-2 text-muted-foreground" />
                            <span className="font-medium">{getEffectivePrice(setting).toFixed(2)}</span>
                            {setting.custom_price && (
                              <Badge variant="outline" className="ml-2">
                                Custom
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          {errors.submit && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{errors.submit}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Package className="h-4 w-4 mr-2 animate-spin" />
                  {treatment ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  <Package className="h-4 w-4 mr-2" />
                  {treatment ? "Update Treatment" : "Create Treatment"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
