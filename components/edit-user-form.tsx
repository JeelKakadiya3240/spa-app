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
import { ScrollArea } from "@/components/ui/scroll-area"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "sonner"
import { updateUser, getUserDisplayName, type UserWithLocations, type Location, type UpdateUserData } from "@/lib/user"
import { Users, MapPin, Shield, AlertTriangle, Info, CheckCircle, Bug, Loader2 } from "lucide-react"

interface EditUserFormProps {
  user: UserWithLocations
  locations: Location[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (user: UserWithLocations) => void
  onCancel: () => void
}

export function EditUserForm({ user, locations, open, onOpenChange, onSuccess, onCancel }: EditUserFormProps) {
  const [loading, setLoading] = useState(false)
  const [showDebug, setShowDebug] = useState(false)
  const [debugLogs, setDebugLogs] = useState<string[]>([])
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

  const addDebugLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    const logMessage = `[${timestamp}] ${message}`
    console.log(`🐛 [FORM DEBUG] ${logMessage}`)
    setDebugLogs((prev) => [logMessage, ...prev.slice(0, 49)]) // Keep last 50 logs
  }

  // Validate form whenever formData changes
  useEffect(() => {
    addDebugLog(`Form data changed: ${JSON.stringify(formData)}`)
    validateForm()
  }, [formData])

  // Reset form when user changes
  useEffect(() => {
    addDebugLog(`User prop changed, resetting form for user: ${user.email}`)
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

  if (!locations || !Array.isArray(locations)) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          <div className="p-4">
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                Error: Locations data is not available. Please try refreshing the page.
              </AlertDescription>
            </Alert>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  // Get role-based constraints
  const getRoleConstraints = (role: string) => {
    const constraints = {
      admin: {
        forceViewAllLocations: true,
        canChangeViewAllLocations: false,
        requiresLocationAssignment: false,
        requiresCurrentLocation: false,
        description: "Admins always have access to all locations and cannot be restricted to specific locations.",
      },
      office: {
        forceViewAllLocations: false,
        canChangeViewAllLocations: true,
        requiresLocationAssignment: true,
        requiresCurrentLocation: true,
        description: "Office staff can have access to all locations or be assigned to specific locations.",
      },
      aesthetician: {
        forceViewAllLocations: false,
        canChangeViewAllLocations: false,
        requiresLocationAssignment: true,
        requiresCurrentLocation: true,
        description: "Aestheticians must be assigned to specific locations and cannot have access to all locations.",
      },
      consultant: {
        forceViewAllLocations: false,
        canChangeViewAllLocations: false,
        requiresLocationAssignment: true,
        requiresCurrentLocation: true,
        description: "Consultants must be assigned to specific locations and cannot have access to all locations.",
      },
    }

    return constraints[role as keyof typeof constraints] || constraints.office
  }

  const roleConstraints = getRoleConstraints(formData.role)

  // Handle role change
  const handleRoleChange = (newRole: string) => {
    addDebugLog(`Role changing from ${formData.role} to ${newRole}`)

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
      addDebugLog("Admin role selected - forcing view_all_locations = true")
    } else if (newRole === "aesthetician" || newRole === "consultant") {
      updatedFormData.view_all_locations = false
      addDebugLog("Staff role selected - forcing view_all_locations = false")
    }

    setFormData(updatedFormData)
    validateForm(updatedFormData)
  }

  // Handle view all locations toggle
  const handleViewAllLocationsChange = (checked: boolean) => {
    addDebugLog(`View all locations changing to: ${checked}`)

    const updatedFormData = {
      ...formData,
      view_all_locations: checked,
    }

    if (checked) {
      // Switching to all locations access
      updatedFormData.location_ids = []
      updatedFormData.current_location_id = ""
      addDebugLog("Cleared location assignments for all locations access")
    } else {
      // Switching to specific locations access
      // Keep existing assignments or require new ones
      if (formData.location_ids.length === 0) {
        // Pre-select user's current assignments if any
        updatedFormData.location_ids = user.location_ids || []
        if (user.current_location_id && user.location_ids?.includes(user.current_location_id)) {
          updatedFormData.current_location_id = user.current_location_id
        }
        addDebugLog("Restored original location assignments")
      }
    }

    setFormData(updatedFormData)
    validateForm(updatedFormData)
  }

  // Handle location selection
  const handleLocationToggle = (locationId: string) => {
    addDebugLog(`Location toggle: ${locationId}`)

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
      addDebugLog(`Current location updated to: ${updatedFormData.current_location_id}`)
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

    addDebugLog(`Validation completed. Errors: ${errors.length}`)
    setValidationErrors(errors)
    return errors.length === 0
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    addDebugLog("Form submission started")

    if (!validateForm()) {
      addDebugLog("Form validation failed - stopping submission")
      toast.error("Please fix the validation errors before submitting")
      return
    }

    setLoading(true)
    addDebugLog("Setting loading state to true")

    try {
      addDebugLog("Preparing update user data...")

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

      addDebugLog(`Calling updateUser with: ${JSON.stringify(updateData)}`)

      const result = await updateUser(user.id, updateData)

      addDebugLog(`Update user result: ${JSON.stringify(result)}`)

      if (result.success && result.user) {
        addDebugLog("User update successful - calling onSuccess")
        toast.success("User updated successfully")
        onSuccess(result.user as UserWithLocations)
      } else {
        addDebugLog(`User update failed: ${result.error}`)
        toast.error(result.error || "Failed to update user")
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error"
      addDebugLog(`Unexpected error: ${errorMessage}`)
      console.error("❌ [DEBUG] Submit error:", error)
      toast.error("An unexpected error occurred")
    } finally {
      addDebugLog("Setting loading state to false")
      setLoading(false)
    }
  }

  // Replace the existing availableCurrentLocations calculation with:
  const availableCurrentLocations = formData.view_all_locations
    ? locations || []
    : (locations || []).filter((loc) => formData.location_ids.includes(loc.id))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold">Edit User</div>
              <div className="text-sm text-muted-foreground font-normal">Editing: {getUserDisplayName(user)}</div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Debug Toggle */}
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowDebug(!showDebug)}>
              <Bug className="h-4 w-4 mr-2" />
              {showDebug ? "Hide Debug" : "Show Debug"}
            </Button>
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

          {/* Debug Panel */}
          {showDebug && (
            <Card className="border-orange-200 bg-orange-50">
              <CardHeader>
                <CardTitle className="text-orange-800 flex items-center gap-2">
                  <Bug className="h-5 w-5" />
                  Debug Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-orange-800">Original User Data:</Label>
                  <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                    {JSON.stringify(user, null, 2)}
                  </pre>
                </div>

                <div>
                  <Label className="text-sm font-medium text-orange-800">Current Form Data:</Label>
                  <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                    {JSON.stringify(formData, null, 2)}
                  </pre>
                </div>

                <div>
                  <Label className="text-sm font-medium text-orange-800">Validation Errors:</Label>
                  <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                    {JSON.stringify(validationErrors, null, 2)}
                  </pre>
                </div>

                <div>
                  <Label className="text-sm font-medium text-orange-800">Recent Debug Logs:</Label>
                  <ScrollArea className="h-32 mt-1 p-2 bg-white rounded border">
                    <div className="space-y-1">
                      {debugLogs.map((log, index) => (
                        <div key={index} className="text-xs font-mono">
                          {log}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </CardContent>
            </Card>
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
                      addDebugLog(`First name changed to: ${e.target.value}`)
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
                      addDebugLog(`Last name changed to: ${e.target.value}`)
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
                    addDebugLog(`Active status changed to: ${checked}`)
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
                      {(locations || []).map((location) => (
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
                        onValueChange={(value) => {
                          setFormData({ ...formData, current_location_id: value })
                          addDebugLog(`Current location changed to: ${value}`)
                        }}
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
                          const location = (locations || []).find((l) => l.id === locationId)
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
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update User"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
