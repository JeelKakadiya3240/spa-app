"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, MapPin, DollarSign, Clock, Loader2 } from 'lucide-react'
import { toast } from "@/hooks/use-toast"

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
  onSubmit: (data: any) => Promise<void> | void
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
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Initialize form data when treatment changes
  useEffect(() => {
    if (treatment) {
      console.log('🔄 Initializing form with treatment:', treatment)
      setFormData({
        name: treatment.name || "",
        description: treatment.description || "",
        duration: treatment.duration?.toString() || "",
        base_price: treatment.base_price?.toString() || "",
        treatment_categories: treatment.treatment_categories || "",
        consent_required: treatment.consent_required || false,
        consent_text: treatment.consent_text || "",
      })

      // Initialize location settings
      const settings: Record<string, { custom_price: string; is_available: boolean }> = {}
      locations.forEach(location => {
        const locationSetting = treatment.location_settings?.find(ls => ls.location_id === location.id)
        settings[location.id] = {
          custom_price: locationSetting?.custom_price?.toString() || "",
          is_available: locationSetting?.is_available || false,
        }
      })
      setLocationSettings(settings)
    } else {
      // Reset form for new treatment
      console.log('🔄 Resetting form for new treatment')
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
      locations.forEach(location => {
        settings[location.id] = {
          custom_price: "",
          is_available: false,
        }
      })
      setLocationSettings(settings)
    }
  }, [treatment, locations])

  // Reset submitting state when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setIsSubmitting(false)
    }
  }, [open])

  const handleSubmit = async () => {
    if (isSubmitting) return

    // Validation
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Treatment name is required",
        variant: "destructive",
      })
      return
    }

    if (!formData.base_price || parseFloat(formData.base_price) <= 0) {
      toast({
        title: "Error",
        description: "Valid base price is required",
        variant: "destructive",
      })
      return
    }

    if (!formData.duration || parseInt(formData.duration) <= 0) {
      toast({
        title: "Error",
        description: "Valid duration is required",
        variant: "destructive",
      })
      return
    }

    if (!formData.treatment_categories) {
      toast({
        title: "Error",
        description: "Please select a category",
        variant: "destructive",
      })
      return
    }

    if (formData.consent_required && !formData.consent_text.trim()) {
      toast({
        title: "Error",
        description: "Consent text is required when consent is enabled",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Prepare location settings
      const location_settings = locations.map(location => ({
        location_id: location.id,
        location_name: location.name,
        custom_price: locationSettings[location.id]?.custom_price 
          ? parseFloat(locationSettings[location.id].custom_price) 
          : undefined,
        is_available: locationSettings[location.id]?.is_available || false,
      }))

      // Submit data
      const submitData = {
        ...formData,
        duration: parseInt(formData.duration),
        base_price: parseFloat(formData.base_price),
        location_settings,
      }

      console.log('🔄 Submitting treatment data:', submitData)
      await onSubmit(submitData)
      
      // Only close dialog if submission was successful
      // The parent component should handle success/error feedback
    } catch (error) {
      console.error('❌ Error submitting treatment:', error)
      toast({
        title: "Error",
        description: "Failed to save treatment. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateLocationSetting = (locationId: string, field: 'custom_price' | 'is_available', value: string | boolean) => {
    setLocationSettings(prev => ({
      ...prev,
      [locationId]: {
        ...prev[locationId],
        [field]: value,
      }
    }))
  }

  const selectedCategory = categories.find(c => c.id === formData.treatment_categories)

  const isFormValid = () => {
    return (
      formData.name.trim() &&
      formData.base_price &&
      parseFloat(formData.base_price) > 0 &&
      formData.duration &&
      parseInt(formData.duration) > 0 &&
      formData.treatment_categories &&
      (!formData.consent_required || formData.consent_text.trim())
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {treatment ? "Edit Treatment" : "Create New Treatment"}
          </DialogTitle>
          <DialogDescription>
            {treatment 
              ? "Update the treatment details and location settings."
              : "Add a new treatment service to your spa menu."
            }
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Basic Details</TabsTrigger>
            <TabsTrigger value="locations">Location Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Treatment Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Deep Cleansing Facial"
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the treatment..."
                  rows={3}
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="1"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="60"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="base_price">Base Price ($) *</Label>
                  <Input
                    id="base_price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                    placeholder="120.00"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="category">Category *</Label>
                <Select 
                  value={formData.treatment_categories} 
                  onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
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
                {selectedCategory && (
                  <div className="flex items-center gap-2 mt-1">
                    <Badge 
                      variant="outline" 
                      style={{ 
                        borderColor: selectedCategory.color,
                        color: selectedCategory.color 
                      }}
                    >
                      {selectedCategory.name}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {selectedCategory.description}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="consent"
                  checked={formData.consent_required}
                  onCheckedChange={(checked) => 
                    setFormData({ ...formData, consent_required: checked })
                  }
                  disabled={isSubmitting}
                />
                <Label htmlFor="consent">Requires client consent</Label>
              </div>

              {formData.consent_required && (
                <div className="grid gap-2">
                  <Label htmlFor="consent-text">Consent Text *</Label>
                  <Textarea
                    id="consent-text"
                    value={formData.consent_text}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Enter the consent text that clients must agree to..."
                    rows={4}
                    disabled={isSubmitting}
                  />
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      This text will be displayed to clients during booking and they must agree to proceed.
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="locations" className="space-y-4">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium">Location Availability & Pricing</h3>
                <p className="text-sm text-muted-foreground">
                  Configure which locations offer this treatment and set custom pricing.
                </p>
              </div>

              {locations.length === 0 ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    No locations available. Please add locations first.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-4">
                  {locations.map((location) => (
                    <Card key={location.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <CardTitle className="text-base">{location.name}</CardTitle>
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
                            disabled={isSubmitting}
                          />
                        </div>
                      </CardHeader>
                      
                      {locationSettings[location.id]?.is_available && (
                        <CardContent className="pt-0">
                          <div className="grid gap-3">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <DollarSign className="h-4 w-4" />
                                Base Price: ${formData.base_price || "0.00"}
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                Duration: {formData.duration || "0"} min
                              </div>
                            </div>
                            
                            <div className="grid gap-2">
                              <Label htmlFor={`price-${location.id}`}>
                                Custom Price (optional)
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
                                placeholder={`Default: $${formData.base_price || "0.00"}`}
                                disabled={isSubmitting}
                              />
                              <p className="text-xs text-muted-foreground">
                                Leave empty to use base price. Set a custom price for this location.
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={!isFormValid() || isSubmitting}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {treatment ? "Update Treatment" : "Create Treatment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
