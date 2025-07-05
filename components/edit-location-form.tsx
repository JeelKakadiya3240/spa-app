"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Save, X } from "lucide-react"
import { type Location, type LocationFormData, updateLocation, getLocationById } from "@/lib/locations"

interface EditLocationFormProps {
  locationId: string
  onSuccess: (location: Location) => void
  onCancel: () => void
}

export function EditLocationForm({ locationId, onSuccess, onCancel }: EditLocationFormProps) {
  const [formData, setFormData] = useState<LocationFormData>({
    name: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    phone: "",
    email: "",
    timezone: "America/New_York",
    is_active: true,
  })
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  // Load location data
  useEffect(() => {
    async function loadLocation() {
      try {
        setInitialLoading(true)
        const location = await getLocationById(locationId)

        if (!location) {
          setError("Location not found")
          return
        }

        setFormData({
          name: location.name,
          address: location.address || "",
          city: location.city || "",
          state: location.state || "",
          zip_code: location.zip_code || "",
          phone: location.phone || "",
          email: location.email || "",
          timezone: location.timezone || "America/New_York",
          is_active: location.is_active,
        })
      } catch (err) {
        console.error("Error loading location:", err)
        setError(err instanceof Error ? err.message : "Failed to load location")
      } finally {
        setInitialLoading(false)
      }
    }

    loadLocation()
  }, [locationId])

  // Real-time validation
  useEffect(() => {
    const errors: Record<string, string> = {}

    if (formData.name && formData.name.length > 100) {
      errors.name = "Name must be 100 characters or less"
    }

    if (formData.email && formData.email.trim() !== "") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.email)) {
        errors.email = "Invalid email format"
      }
    }

    if (formData.state && formData.state.trim() !== "") {
      if (formData.state.length !== 2) {
        errors.state = "State must be exactly 2 characters"
      }
    }

    if (formData.zip_code && formData.zip_code.trim() !== "") {
      const zipRegex = /^\d{5}(-\d{4})?$/
      if (!zipRegex.test(formData.zip_code)) {
        errors.zip_code = "Invalid ZIP code format (use 12345 or 12345-6789)"
      }
    }

    setValidationErrors(errors)
  }, [formData])

  const handleInputChange = (field: keyof LocationFormData, value: string | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim()) {
      setError("Location name is required")
      return
    }

    if (Object.keys(validationErrors).length > 0) {
      setError("Please fix validation errors before submitting")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const updatedLocation = await updateLocation(locationId, formData)
      onSuccess(updatedLocation)
    } catch (err) {
      console.error("Error updating location:", err)
      setError(err instanceof Error ? err.message : "Failed to update location")
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading location...</span>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Edit Location
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert className="mb-6" variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="name">
                Location Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Enter location name"
                className={validationErrors.name ? "border-red-500" : ""}
                required
              />
              {validationErrors.name && <p className="text-sm text-red-500 mt-1">{validationErrors.name}</p>}
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => handleInputChange("address", e.target.value)}
                placeholder="Enter street address"
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleInputChange("city", e.target.value)}
                placeholder="Enter city"
              />
            </div>

            <div>
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => handleInputChange("state", e.target.value.toUpperCase())}
                placeholder="CA"
                maxLength={2}
                className={validationErrors.state ? "border-red-500" : ""}
              />
              {validationErrors.state && <p className="text-sm text-red-500 mt-1">{validationErrors.state}</p>}
            </div>

            <div>
              <Label htmlFor="zip_code">ZIP Code</Label>
              <Input
                id="zip_code"
                value={formData.zip_code}
                onChange={(e) => handleInputChange("zip_code", e.target.value)}
                placeholder="12345 or 12345-6789"
                className={validationErrors.zip_code ? "border-red-500" : ""}
              />
              {validationErrors.zip_code && <p className="text-sm text-red-500 mt-1">{validationErrors.zip_code}</p>}
            </div>

            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                placeholder="(555) 123-4567"
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="location@example.com"
                className={validationErrors.email ? "border-red-500" : ""}
              />
              {validationErrors.email && <p className="text-sm text-red-500 mt-1">{validationErrors.email}</p>}
            </div>

            <div>
              <Label htmlFor="timezone">Timezone</Label>
              <select
                id="timezone"
                value={formData.timezone}
                onChange={(e) => handleInputChange("timezone", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="America/New_York">Eastern Time</option>
                <option value="America/Chicago">Central Time</option>
                <option value="America/Denver">Mountain Time</option>
                <option value="America/Los_Angeles">Pacific Time</option>
                <option value="America/Anchorage">Alaska Time</option>
                <option value="Pacific/Honolulu">Hawaii Time</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) => handleInputChange("is_active", checked)}
            />
            <Label htmlFor="is_active">Active Location</Label>
          </div>

          <div className="flex gap-4 pt-4">
            <Button type="submit" disabled={loading || Object.keys(validationErrors).length > 0}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Update Location
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
