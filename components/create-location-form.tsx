"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MapPin, Loader2, CheckCircle } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { createLocation } from "@/lib/locations"

interface CreateLocationFormProps {
  onLocationCreated?: () => void
  onCancel?: () => void
}

interface LocationFormData {
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
}

export function CreateLocationForm({ onLocationCreated, onCancel }: CreateLocationFormProps) {
  const [formData, setFormData] = useState<LocationFormData>({
    name: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    phone: "",
    email: "",
    is_active: true,
  })
  const [saving, setSaving] = useState(false)

  const updateFormData = (updates: Partial<LocationFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim() || !formData.address.trim() || !formData.city.trim() || !formData.state.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      console.log("🏢 Creating location:", formData)

      await createLocation(formData)

      toast({
        title: "Location Created",
        description: `${formData.name} has been created successfully`,
      })

      onLocationCreated?.()
    } catch (error) {
      console.error("❌ Error creating location:", error)
      toast({
        title: "Error Creating Location",
        description: error instanceof Error ? error.message : "Failed to create location",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="h-full flex flex-col max-h-screen">
      {/* Fixed Header */}
      <div className="flex-shrink-0 p-4 sm:p-6 border-b bg-white">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          <h2 className="text-lg sm:text-xl font-semibold">Create New Location</h2>
        </div>
        <p className="text-sm text-muted-foreground mt-1">Add a new business location to your system</p>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4 sm:p-6 pb-24 sm:pb-6">
            <div className="space-y-4 sm:space-y-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Basic Information</CardTitle>
                  <CardDescription className="text-sm">Enter the basic details for the new location</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Location Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => updateFormData({ name: e.target.value })}
                        placeholder="e.g., Downtown Spa"
                        required
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => updateFormData({ phone: e.target.value })}
                        placeholder="(555) 123-4567"
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateFormData({ email: e.target.value })}
                      placeholder="location@example.com"
                      className="w-full"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Address Information</CardTitle>
                  <CardDescription className="text-sm">Enter the physical address of the location</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="address">Street Address *</Label>
                    <Input
                      id="address"
                      value={formData.address}
                      onChange={(e) => updateFormData({ address: e.target.value })}
                      placeholder="123 Main Street"
                      required
                      className="w-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => updateFormData({ city: e.target.value })}
                        placeholder="New York"
                        required
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state">State *</Label>
                      <Input
                        id="state"
                        value={formData.state}
                        onChange={(e) => updateFormData({ state: e.target.value })}
                        placeholder="NY"
                        required
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="zip">ZIP Code</Label>
                      <Input
                        id="zip"
                        value={formData.zip_code}
                        onChange={(e) => updateFormData({ zip_code: e.target.value })}
                        placeholder="10001"
                        className="w-full"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Settings</CardTitle>
                  <CardDescription className="text-sm">
                    Configure the initial settings for this location
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) => updateFormData({ is_active: checked })}
                    />
                    <Label htmlFor="active" className="text-sm">
                      Location is active
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Active locations are available for appointments and staff assignments
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Fixed Footer with Buttons */}
      <div className="flex-shrink-0 border-t bg-white">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row justify-end gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={saving}
              className="w-full sm:w-auto order-2 sm:order-1 bg-transparent"
            >
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={saving} className="w-full sm:w-auto order-1 sm:order-2">
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Create Location
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
