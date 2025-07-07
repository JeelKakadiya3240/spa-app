"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ScrollArea } from "@/components/ui/scroll-area"
import { updateUser, type UserProfile, type UpdateUserData } from "@/lib/user"
import { getAllLocations, type Location } from "@/lib/locations"
import { User, MapPin, Shield, AlertCircle, Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"

interface EditUserFormProps {
  user: UserProfile
  onSuccess: () => void
  onCancel: () => void
}

export function EditUserForm({ user, onSuccess, onCancel }: EditUserFormProps) {
  const [formData, setFormData] = useState({
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    role: user.role,
    is_active: user.is_active,
    view_all_locations: user.view_all_locations || false,
    location_ids: user.location_ids || [],
    current_location_id: user.current_location_id || "",
  })

  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showDebug, setShowDebug] = useState(false)

  // Load locations
  useEffect(() => {
    async function loadLocations() {
      console.log("🔍 [DEBUG] Loading locations for edit form")
      const result = await getAllLocations()
      if (result.success && result.locations) {
        setLocations(result.locations)
        console.log("✅ [DEBUG] Locations loaded:", result.locations.length)
      } else {
        console.error("❌ [DEBUG] Failed to load locations:", result.error)
      }
    }
    loadLocations()
  }, [])

  // Get assigned locations for display
  const assignedLocations = locations.filter((loc) => formData.location_ids.includes(loc.id))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    console.log("🚀 [DEBUG] Form submission started")
    console.log("📝 [DEBUG] Original user data:", JSON.stringify(user, null, 2))
    console.log("📝 [DEBUG] Form data being submitted:", JSON.stringify(formData, null, 2))

    try {
      const updates: UpdateUserData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        is_active: formData.is_active,
        view_all_locations: formData.view_all_locations,
        location_ids: formData.location_ids,
        current_location_id: formData.current_location_id || null,
      }

      console.log("📤 [DEBUG] Update payload:", JSON.stringify(updates, null, 2))

      const result = await updateUser(user.id, updates)

      console.log("📡 [DEBUG] Update result:", result)

      if (result.success) {
        console.log("✅ [DEBUG] User updated successfully")
        toast.success("User updated successfully")
        onSuccess()
      } else {
        console.error("❌ [DEBUG] Update failed:", result.error)
        setError(result.error || "Failed to update user")
        toast.error(result.error || "Failed to update user")
      }
    } catch (err) {
      console.error("❌ [DEBUG] Form submission error:", err)
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    console.log("🔄 [DEBUG] Location toggle:", { locationId, checked })

    setFormData((prev) => {
      const newLocationIds = checked
        ? [...prev.location_ids, locationId]
        : prev.location_ids.filter((id) => id !== locationId)

      console.log("📍 [DEBUG] Updated location_ids:", newLocationIds)

      return {
        ...prev,
        location_ids: newLocationIds,
      }
    })
  }

  const handleFieldChange = (field: string, value: any) => {
    console.log("🔄 [DEBUG] Field change:", { field, value })
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      <div className="space-y-6 p-4">
        {/* Debug Information */}
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Edit User</h2>
          <Button type="button" variant="outline" size="sm" onClick={() => setShowDebug(!showDebug)}>
            {showDebug ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
            {showDebug ? "Hide Debug" : "Show Debug"}
          </Button>
        </div>

        <p className="text-muted-foreground">Update user information, permissions, and location access.</p>

        {showDebug && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader>
              <CardTitle className="text-yellow-800 flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Debug Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-h-64 overflow-y-auto">
              <div>
                <Label className="text-sm font-medium text-yellow-800">Original User Data:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                  {JSON.stringify(user, null, 2)}
                </pre>
              </div>

              <div>
                <Label className="text-sm font-medium text-yellow-800">Current Form Data:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                  {JSON.stringify(formData, null, 2)}
                </pre>
              </div>

              <div>
                <Label className="text-sm font-medium text-yellow-800">Available Locations:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                  {JSON.stringify(locations, null, 2)}
                </pre>
              </div>

              <div>
                <Label className="text-sm font-medium text-yellow-800">Assigned Locations:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                  {JSON.stringify(assignedLocations, null, 2)}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Error: {error}
              <br />
              <strong>User ID:</strong> {user.id}
              <br />
              <em>Check browser console for detailed logs</em>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Basic Information
              </CardTitle>
              <CardDescription>Update the user's personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" type="email" value={user.email} disabled className="bg-muted" />
                <p className="text-sm text-muted-foreground">Email cannot be changed</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => handleFieldChange("first_name", e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => handleFieldChange("last_name", e.target.value)}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Role & Permissions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Role & Permissions
              </CardTitle>
              <CardDescription>Set the user's role and access permissions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select value={formData.role} onValueChange={(value) => handleFieldChange("role", value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrator</SelectItem>
                    <SelectItem value="office">Office Staff</SelectItem>
                    <SelectItem value="aesthetician">Aesthetician</SelectItem>
                    <SelectItem value="consultant">Consultant</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Account Status</Label>
                  <p className="text-sm text-muted-foreground">Enable or disable user access</p>
                </div>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => handleFieldChange("is_active", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>View All Locations</Label>
                  <p className="text-sm text-muted-foreground">Allow access to all locations</p>
                </div>
                <Switch
                  checked={formData.view_all_locations}
                  onCheckedChange={(checked) => handleFieldChange("view_all_locations", checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Location Access */}
          {!formData.view_all_locations && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Location Access
                </CardTitle>
                <CardDescription>Select which locations this user can access</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-32 md:h-48">
                  <div className="space-y-3">
                    {locations.map((location) => (
                      <div key={location.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={location.id}
                          checked={formData.location_ids.includes(location.id)}
                          onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                        />
                        <Label htmlFor={location.id} className="flex-1">
                          <div>
                            <div className="font-medium">{location.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {location.address}, {location.city}, {location.state}
                            </div>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {assignedLocations.length > 0 && (
                  <div className="mt-4">
                    <Label className="text-sm font-medium">Selected Locations:</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {assignedLocations.map((location) => (
                        <Badge key={location.id} variant="secondary">
                          {location.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Current Location */}
          <Card>
            <CardHeader>
              <CardTitle>Current Location</CardTitle>
              <CardDescription>Set the user's current working location</CardDescription>
            </CardHeader>
            <CardContent>
              <Select
                value={formData.current_location_id || "default"}
                onValueChange={(value) => handleFieldChange("current_location_id", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select current location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">No specific location</SelectItem>
                  {(formData.view_all_locations ? locations : assignedLocations).map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name} - {location.city}, {location.state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update User"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
