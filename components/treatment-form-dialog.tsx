"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, Clock, DollarSign, MapPin, Package } from 'lucide-react'

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  treatment_categories: string
  is_active: boolean
  consent_required: boolean
  consent_text?: string
  category?: {
    id: string
    name: string
    color: string
  }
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
  color: string
  icon?: string
}

interface TreatmentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: any) => void
  treatment?: Treatment | null
  locations: Location[]
  categories: Category[]
}

export function TreatmentFormDialog({
  open,
  onOpenChange,
  onSubmit,
  treatment,
  locations,
  categories,
}: TreatmentFormDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    duration: "",
    base_price: "",
    treatment_categories: "",
    consent_required: false,
    consent_text: "",
  })

  const [locationSettings, setLocationSettings] = useState<Record<string, { custom_price: string; is_available: boolean }>>({})
  const [activeTab, setActiveTab] = useState("basic")

  // Initialize form data when treatment changes
  useEffect(() => {
    if (treatment) {
      setFormData({
        name: treatment.name,
        description: treatment.description,
        duration: treatment.duration.toString(),
        base_price: treatment.base_price.toString(),
        treatment_categories: treatment.treatment_categories,
        consent_required: treatment.consent_required,
        consent_text: treatment.consent_text || "",
      })

      // Initialize location settings
      const settings: Record<string, { custom_price: string; is_available: boolean }> = {}
      locations.forEach((location) => {
        const locationSetting = treatment.location_settings?.find(ls => ls.location_id === location.id)
        settings[location.id] = {
          custom_price: locationSetting?.custom_price?.toString() || "",
          is_available: locationSetting?.is_available || false,
        }
      })
      setLocationSettings(settings)
    } else {
      // Reset form for new treatment
      setFormData({
        name: "",
        description: "",
        duration: "",
        base_price: "",
        treatment_categories: "",
        consent_required: false,
        consent_text: "",
      })

      // Initialize empty location settings
      const settings: Record<string, { custom_price: string; is_available: boolean }> = {}
      locations.forEach((location) => {
        settings[location.id] = {
          custom_price: "",
          is_available: false,
        }
      })
      setLocationSettings(settings)
    }
  }, [treatment, locations])

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      return
    }

    const treatmentData = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      duration: parseInt(formData.duration) || 0,
      base_price: parseFloat(formData.base_price) || 0,
      treatment_categories: formData.treatment_categories,
      consent_required: formData.consent_required,
      consent_text: formData.consent_required ? formData.consent_text.trim() : "",
      location_settings: Object.entries(locationSettings).map(([locationId, settings]) => ({
        location_id: locationId,
        location_name: locations.find(l => l.id === locationId)?.name || "",
        custom_price: settings.custom_price ? parseFloat(settings.custom_price) : undefined,
        is_available: settings.is_available,
      })),
    }

    onSubmit(treatmentData)
  }

  const updateLocationSetting = (locationId: string, field: string, value: any) => {
    setLocationSettings(prev => ({
      ...prev,
      [locationId]: {
        ...prev[locationId],
        [field]: value,
      }
    }))
  }

  const selectedCategory = categories.find(c => c.id === formData.treatment_categories)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {treatment ? "Edit Treatment" : "Create New Treatment"}
          </DialogTitle>
          <DialogDescription>
            {treatment 
              ? "Update the treatment details and location availability"
              : "Add a new treatment service to your spa menu"
            }
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Basic Details</TabsTrigger>
            <TabsTrigger value="locations">Location Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="name">Treatment Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Deep Cleansing Facial"
                />
              </div>

              <div className="col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the treatment and its benefits..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.treatment_categories}
                  onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: category.color }}
                          />
                          {category.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="1"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="60"
                />
              </div>

              <div className="col-span-2">
                <Label htmlFor="price">Base Price ($)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.base_price}
                  onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                  placeholder="120.00"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  This is the default price. You can set custom prices per location.
                </p>
              </div>

              <div className="col-span-2 space-y-3">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="consent"
                    checked={formData.consent_required}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, consent_required: checked })
                    }
                  />
                  <Label htmlFor="consent">Requires consent form</Label>
                </div>

                {formData.consent_required && (
                  <div>
                    <Label htmlFor="consent-text">Consent Text</Label>
                    <Textarea
                      id="consent-text"
                      value={formData.consent_text}
                      onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                      placeholder="Enter the consent text that clients must agree to..."
                      rows={3}
                    />
                  </div>
                )}
              </div>

              {selectedCategory && (
                <div className="col-span-2">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: selectedCategory.color }}
                        />
                        {selectedCategory.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-sm text-muted-foreground">
                        {selectedCategory.description}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="locations" className="space-y-4">
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium mb-2">Location Availability</h4>
                <p className="text-xs text-muted-foreground mb-4">
                  Configure which locations offer this treatment and set custom pricing
                </p>
              </div>

              {locations.map((location) => (
                <Card key={location.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <CardTitle className="text-sm">{location.name}</CardTitle>
                        {location.city && location.state && (
                          <Badge variant="outline" className="text-xs">
                            {location.city}, {location.state}
                          </Badge>
                        )}
                      </div>
                      <Switch
                        checked={locationSettings[location.id]?.is_available || false}
                        onCheckedChange={(checked) => 
                          updateLocationSetting(location.id, 'is_available', checked)
                        }
                      />
                    </div>
                  </CardHeader>
                  
                  {locationSettings[location.id]?.is_available && (
                    <CardContent className="pt-0">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor={`price-${location.id}`} className="text-xs">
                            Custom Price ($)
                          </Label>
                          <Input
                            id={`price-${location.id}`}
                            type="number"
                            min="0"
                            step="0.01"
                            value={locationSettings[location.id]?.custom_price || ""}
                            onChange={(e) => 
                              updateLocationSetting(location.id, 'custom_price', e.target.value)
                            }
                            placeholder={`${formData.base_price || '0'} (base price)`}
                          />
                        </div>
                        <div className="flex items-end">
                          <div className="text-xs text-muted-foreground">
                            {locationSettings[location.id]?.custom_price 
                              ? `$${locationSettings[location.id].custom_price}` 
                              : `$${formData.base_price || '0'} (base)`
                            }
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  )}
                </Card>
              ))}

              {locations.length === 0 && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    No locations available. Please create locations first.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {formData.consent_required && !formData.consent_text.trim() && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Consent text is required when consent is enabled
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={!formData.name.trim() || (formData.consent_required && !formData.consent_text.trim())}
          >
            {treatment ? "Update Treatment" : "Create Treatment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
