"use client"

import type React from "react"

import { useState } from "react"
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
import { Loader2, AlertTriangle, MapPin, Eye, EyeOff } from "lucide-react"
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

interface CreateUserFormProps {
  locations: Location[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (user: User) => void
  onCancel: () => void
}

export function CreateUserForm({ locations, open, onOpenChange, onSuccess, onCancel }: CreateUserFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    first_name: "",
    last_name: "",
    password: "",
    role: "",
    view_all_locations: false,
    location_ids: [] as string[],
  })

  const resetForm = () => {
    setFormData({
      email: "",
      first_name: "",
      last_name: "",
      password: "",
      role: "",
      view_all_locations: false,
      location_ids: [],
    })
    setError(null)
    setShowPassword(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      console.log("🔄 [FORM] Creating user:", formData.email)

      if (!formData.email || !formData.password || !formData.role) {
        throw new Error("Email, password, and role are required")
      }

      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          first_name: formData.first_name,
          last_name: formData.last_name,
          full_name: `${formData.first_name} ${formData.last_name}`.trim(),
          password: formData.password,
          role: formData.role,
          view_all_locations: formData.view_all_locations,
          location_ids: formData.view_all_locations ? [] : formData.location_ids,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create user")
      }

      console.log("✅ [FORM] User created successfully:", data.user)
      toast.success("User created successfully")

      // Pass the complete user object from the API response
      onSuccess(data.user)
      resetForm()
    } catch (err) {
      console.error("❌ [FORM] Error creating user:", err)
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

  const handleCancel = () => {
    resetForm()
    onCancel()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
          <DialogDescription>Add a new user to the system</DialogDescription>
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
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="Enter password"
                    required
                    minLength={8}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Password must be at least 8 characters long</p>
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
            </CardContent>
          </Card>

          {/* Location Access */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Location Access</CardTitle>
              <CardDescription>Manage which locations this user can access</CardDescription>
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
            <Button type="button" variant="outline" onClick={handleCancel} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create User
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
