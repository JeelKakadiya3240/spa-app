"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2, AlertTriangle, MapPin } from "lucide-react"
import type { Location } from "@/lib/locations"

interface User {
  id: string
  email: string
  full_name: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  location_ids: string[]
  view_all_locations: boolean
  created_at: string
  updated_at: string
  user_location_assignments?: Array<{
    id: string
    location_id: string
    assigned_at: string
    assigned_until?: string
    is_active: boolean
    locations: {
      id: string
      name: string
      slug: string
      city: string
      state: string
      is_active: boolean
    }
  }>
}

interface EditUserFormProps {
  user: User
  locations: Location[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (user: User) => void
  onCancel: () => void
}

export function EditUserForm({ user, locations, open, onOpenChange, onSuccess, onCancel }: EditUserFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    email: "",
    first_name: "",
    last_name: "",
    role: "",
    is_active: true,
    view_all_locations: false,
    location_ids: [] as string[],
  })

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        email: user.email || "",
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        role: user.role || "",
        is_active: user.is_active ?? true,
        view_all_locations: user.view_all_locations || false,
        location_ids: user.location_ids || [],
      })
      setError(null)
    }
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      console.log("🔄 [FORM] Updating user:", user.id)

      const response = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
          email: formData.email,
          first_name: formData.first_name,
          last_name: formData.last_name,
          full_name: `${formData.first_name} ${formData.last_name}`.trim(),
          role: formData.role,
          is_active: formData.is_active,
          view_all_locations: formData.view_all_locations,
          location_ids: formData.view_all_locations ? [] : formData.location_ids,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update user")
      }

      console.log("✅ [FORM] User updated successfully")
      toast.success("User updated successfully")

      // Create updated user object for callback
      const updatedUser: User = {
        ...user,
        email: formData.email,
        first_name: formData.first_name,
        last_name: formData.last_name,
        full_name: `${formData.first_name} ${formData.last_name}`.trim(),
        role: formData.role,
        is_active: formData.is_active,
        view_all_locations: formData.view_all_locations,
        location_ids: formData.view_all_locations ? [] : formData.location_ids,
        updated_at: new Date().toISOString(),
      }

      onSuccess(updatedUser)
    } catch (err) {
      console.error("❌ [FORM] Error updating user:", err)
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      location_ids: checked ? [...prev.location_ids, locationId] : prev.location_ids.filter((id) => id !== locationId),
    }))
  }

  const getSelectedLocationNames = () => {
    if (formData.view_all_locations) {
      return "All Locations"
    }
    if (formData.location_ids.length === 0) {
      return "No locations selected"
    }
    return formData.location_ids
      .map((id) => {
        const location = locations.find((loc) => loc.id === id)
        return location ? `${location.name} (${location.city})` : "Unknown Location"
      })
      .join(", ")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>Update user account details and permissions</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Information</CardTitle>
              <CardDescription>User account details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                    placeholder="Enter first name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                    placeholder="Enter last name"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, role: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrator</SelectItem>
                    <SelectItem value="office">Office Staff</SelectItem>
                    <SelectItem value="aesthetician">Aesthetician</SelectItem>
                    <SelectItem value="consultant">Consultant</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_active: !!checked }))}
                />
                <Label htmlFor="is_active">Active User</Label>
              </div>
            </CardContent>
          </Card>

          {/* Location Access */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Location Access</CardTitle>
              <CardDescription>Configure which locations this user can access</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="view_all_locations"
                  checked={formData.view_all_locations}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      view_all_locations: !!checked,
                      location_ids: !!checked ? [] : prev.location_ids,
                    }))
                  }
                />
                <Label htmlFor="view_all_locations">Access to All Locations</Label>
              </div>

              {!formData.view_all_locations && (
                <div className="space-y-3">
                  <Label>Specific Locations</Label>
                  <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto border rounded-md p-3">
                    {locations.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No locations available</p>
                    ) : (
                      locations.map((location) => (
                        <div key={location.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`location-${location.id}`}
                            checked={formData.location_ids.includes(location.id)}
                            onCheckedChange={(checked) => handleLocationToggle(location.id, !!checked)}
                          />
                          <Label htmlFor={`location-${location.id}`} className="text-sm">
                            {location.name} ({location.city}, {location.state})
                          </Label>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Current Selection Summary */}
              <div className="p-3 bg-muted rounded-md">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Current Access:</span>
                  <span>{getSelectedLocationNames()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update User
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
