"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { updateUser, getUserDisplayName, type UserWithLocations, type Location, type UpdateUserData } from "@/lib/user"
import { Users, MapPin, Shield, AlertTriangle, Info, CheckCircle } from "lucide-react"

interface EditUserFormProps {
  user: UserWithLocations
  locations: Location[]
  onSuccess: (user: UserWithLocations) => void
  onCancel: () => void
}

export function EditUserForm({ user, locations, onSuccess, onCancel }: EditUserFormProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    role: user.role as "admin" | "office" | "aesthetician" | "consultant",
    view_all_locations: user.view_all_locations || false,
    location_ids: user.location_ids || [],
    current_location_id: user.current_location_id || "",
    is_active: user.is_active,
  })
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  // Validate form whenever formData changes
  useEffect(() => {
    validateForm()
  }, [formData])

  // Reset form when user changes
  useEffect(() => {
    setFormData({
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      role: user.role as "admin" | "office" | "aesthetician" | "consultant",
      view_all_locations: user.view_all_locations || false,
      location_ids: user.location_ids || [],
      current_location_id: user.current_location_id || "",
      is_active: user.is_active,
    })
    setValidationErrors([])
  }, [user])

  // Get role-based constraints
  const getRoleConstraints = (role: string) => {
    switch (role) {
      case "admin":
        return {
          forceViewAllLocations: true,
          canChangeViewAllLocations: false,
          requiresLocationAssignment: false,
          requiresCurrentLocation: false,
          description: "Admins always have access to all locations and cannot be restricted to specific locations.",
        }
      case "office":
        return {
          forceViewAllLocations: false,
          canChangeViewAllLocations: true,
          requiresLocationAssignment: true,
          requiresCurrentLocation: true,
          description: "Office staff can have access to all locations or be assigned to specific locations.",
        }
      case "aesthetician":
      case "consultant":
        return {
          forceViewAllLocations: false,
          canChangeViewAllLocations: false,
          requiresLocationAssignment: true,
          requiresCurrentLocation: true,
          description: `${role.charAt(0).toUpperCase() + role.slice(1)}s must be assigned to specific locations and cannot have access to all locations.`,
        }
      default:
        return {
          forceViewAllLocations: false,
          canChangeViewAllLocations: true,
          requiresLocationAssignment: true,
          requiresCurrentLocation: true,
          description: "Standard location access rules apply.",
        }
    }
  }

  const roleConstraints = getRoleConstraints(formData.role)

  // Handle role change
  const handleRoleChange = (newRole: string) => {
    const newConstraints = getRoleConstraints(newRole)
    const updatedFormData = {
      ...formData,
      role: newRole as "admin" | "office" | "aesthetician" | "consultant",
    }

    // Apply role-based constraints
    if (newConstraints.forceViewAllLocations) {
      updatedFormData.view_all_locations = true
      updatedFormData.location_ids = []
      updatedFormData.current_location_id = ""
    } else if (newRole === "aesthetician" || newRole === "consultant") {
      updatedFormData.view_all_locations = false
      // Keep existing location assignments if any
    }

    setFormData(updatedFormData)
    validateForm(updatedFormData)
  }

  // Handle view all locations toggle
  const handleViewAllLocationsChange = (checked: boolean) => {
    const updatedFormData = {
      ...formData,
      view_all_locations: checked,
    }

    if (checked) {
      // Switching to all locations access
      updatedFormData.location_ids = []
      updatedFormData.current_location_id = ""
    } else {
      // Switching to specific locations access
      // Keep existing assignments or require new ones
      if (formData.location_ids.length === 0) {
        // Pre-select user's current assignments if any
        updatedFormData.location_ids = user.location_ids || []
        if (user.current_location_id && user.location_ids?.includes(user.current_location_id)) {
          updatedFormData.current_location_id = user.current_location_id
        }
      }
    }

    setFormData(updatedFormData)
    validateForm(updatedFormData)
  }

  // Handle location selection
  const handleLocationToggle = (locationId: string) => {
    const updatedLocationIds = formData.location_ids.includes(locationId)
      ? formData.location_ids.filter((id) => id !== locationId)
      : [...formData.location_ids, locationId]

    const updatedFormData = {
      ...formData,
      location_ids: updatedLocationIds,
    }

    // If current location is no longer in the selected locations, clear it
    if (!updatedLocationIds.includes(formData.current_location_id)) {
      updatedFormData.current_location_id = updatedLocationIds.length > 0 ? updatedLocationIds[0] : ""
    }

    setFormData(updatedFormData)
    validateForm(updatedFormData)
  }

  // Validate form
  const validateForm = (data = formData) => {
    const errors: string[] = []

    // Basic validation
    if (!data.first_name.trim()) {
      errors.push("First name is required")
    }
    if (!data.last_name.trim()) {
      errors.push("Last name is required")
    }

    // Role-based validation
    const constraints = getRoleConstraints(data.role)

    if (!data.view_all_locations) {
      // Specific location access validation
      if (constraints.requiresLocationAssignment && data.location_ids.length === 0) {
        errors.push(
          `${data.role.charAt(0).toUpperCase() + data.role.slice(1)}s must have at least one location assigned`,
        )
      }

      if (constraints.requiresCurrentLocation && data.location_ids.length > 0 && !data.current_location_id) {
        errors.push("A current location must be selected")
      }

      if (data.current_location_id && !data.location_ids.includes(data.current_location_id)) {
        errors.push("Current location must be one of the assigned locations")
      }
    }

    setValidationErrors(errors)
    return errors.length === 0
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      toast.error("Please fix the validation errors before submitting")
      return
    }

    setLoading(true)

    try {
      console.log("🔄 [DEBUG] Submitting user update:", formData)

      const updateData: UpdateUserData = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        role: formData.role,
        view_all_locations: formData.view_all_locations,
        is_active: formData.is_active,
      }

      // Only include location data if not using view_all_locations
      if (!formData.view_all_locations) {
        updateData.location_ids = formData.location_ids
        updateData.current_location_id = formData.current_location_id || null
      }

      const result = await updateUser(user.id, updateData)

      if (result.success && result.user) {
        toast.success("User updated successfully")
        onSuccess(result.user as UserWithLocations)
      } else {
        console.error("❌ [DEBUG] Update failed:", result.error)
        toast.error(result.error || "Failed to update user")
      }
    } catch (error) {
      console.error("❌ [DEBUG] Submit error:", error)
      toast.error("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  // Get available locations for current location selection
  const availableCurrentLocations = formData.view_all_locations
    ? locations
    : locations.filter((loc) => formData.location_ids.includes(loc.id))

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
          <Users className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">Edit User</h3>
          <p className="text-sm text-muted-foreground">Editing: {getUserDisplayName(user)}</p>
        </div>
      </div>

      {/* Status Alert */}
      {!user.is_active && (
        <Alert className="border-amber-200 bg-amber-50">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800">
            This user is currently deactivated. Their name will still appear in historical records.
          </AlertDescription>
        </Alert>
      )}

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <div className="font-medium mb-2">Please fix the following errors:</div>
            <ul className="list-disc list-inside space-y-1">
              {validationErrors.map((error, index) => (
                <li key={index} className="text-sm">
                  {error}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic Information</CardTitle>
          <CardDescription>Update the user's personal information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="first_name">First Name</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => {
                  const newFormData = { ...formData, first_name: e.target.value }
                  setFormData(newFormData)
                  validateForm(newFormData)
                }}
                placeholder="Enter first name"
                required
              />
            </div>
            <div>
              <Label htmlFor="last_name">Last Name</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => {
                  const newFormData = { ...formData, last_name: e.target.value }
                  setFormData(newFormData)
                  validateForm(newFormData)
                }}
                placeholder="Enter last name"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" value={user.email} disabled className="bg-muted text-muted-foreground" />
            <p className="text-xs text-muted-foreground mt-1">
              Email addresses cannot be changed after account creation
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Role and Permissions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Role and Permissions
          </CardTitle>
          <CardDescription>Configure the user's role and access level</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="role">Role</Label>
            <Select value={formData.role} onValueChange={handleRoleChange}>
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

          {/* Role-based constraints info */}
          <Alert className="border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <div className="font-medium mb-1">Role-based Access Rules:</div>
              <p className="text-sm">{roleConstraints.description}</p>
            </AlertDescription>
          </Alert>

          {/* Account Status */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) => {
                const newFormData = { ...formData, is_active: checked as boolean }
                setFormData(newFormData)
                validateForm(newFormData)
              }}
            />
            <Label htmlFor="is_active" className="flex items-center gap-2">
              Account Active
              {formData.is_active ? (
                <Badge variant="default" className="text-xs">
                  Active
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-xs">
                  Inactive
                </Badge>
              )}
            </Label>
          </div>
          {!formData.is_active && (
            <p className="text-xs text-muted-foreground">
              Inactive users cannot sign in but their data remains in historical records
            </p>
          )}
        </CardContent>
      </Card>

      {/* Location Access */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Location Access
          </CardTitle>
          <CardDescription>Configure which locations this user can access</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* All Locations Toggle */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="view_all_locations"
              checked={formData.view_all_locations}
              onCheckedChange={handleViewAllLocationsChange}
              disabled={!roleConstraints.canChangeViewAllLocations}
            />
            <Label htmlFor="view_all_locations" className="flex items-center gap-2">
              Access to All Locations
              {roleConstraints.forceViewAllLocations && (
                <Badge variant="secondary" className="text-xs">
                  Required for Role
                </Badge>
              )}
              {!roleConstraints.canChangeViewAllLocations && formData.role !== "admin" && (
                <Badge variant="outline" className="text-xs">
                  Not Available for Role
                </Badge>
              )}
            </Label>
          </div>

          {formData.view_all_locations ? (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                <div className="font-medium mb-1">All Locations Access</div>
                <p className="text-sm">This user has access to all current and future locations.</p>
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {/* Location Selection */}
              <div>
                <Label className="text-sm font-medium">Assigned Locations</Label>
                <p className="text-xs text-muted-foreground mb-3">Select which locations this user can access</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {locations.map((location) => (
                    <div key={location.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`location-${location.id}`}
                        checked={formData.location_ids.includes(location.id)}
                        onCheckedChange={() => handleLocationToggle(location.id)}
                      />
                      <Label htmlFor={`location-${location.id}`} className="text-sm">
                        <div>
                          <div className="font-medium">{location.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {location.city}, {location.state}
                          </div>
                        </div>
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Current Location Selection */}
              {formData.location_ids.length > 0 && (
                <div>
                  <Label htmlFor="current_location">Current Location</Label>
                  <Select
                    value={formData.current_location_id}
                    onValueChange={(value) => setFormData({ ...formData, current_location_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select current location" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableCurrentLocations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          {location.name} - {location.city}, {location.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    The location this user will see by default when they sign in
                  </p>
                </div>
              )}

              {/* Selected Locations Summary */}
              {formData.location_ids.length > 0 && (
                <div>
                  <Label className="text-sm font-medium">Selected Locations ({formData.location_ids.length})</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.location_ids.map((locationId) => {
                      const location = locations.find((l) => l.id === locationId)
                      return location ? (
                        <Badge key={locationId} variant="secondary" className="text-xs">
                          {location.name}
                          {formData.current_location_id === locationId && (
                            <span className="ml-1 text-primary">• Current</span>
                          )}
                        </Badge>
                      ) : null
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading || validationErrors.length > 0}>
          {loading ? "Updating..." : "Update User"}
        </Button>
      </div>
    </form>
  )
}
