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
import { toast } from "sonner"
import { createUser, type Location, type CreateUserData } from "@/lib/user"
import { Users, MapPin, Shield, AlertTriangle, Info, CheckCircle, Eye, EyeOff, Bug } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface CreateUserFormProps {
  locations: Location[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  onCancel: () => void
}

export function CreateUserForm({ locations, open, onOpenChange, onSuccess, onCancel }: CreateUserFormProps) {
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showDebug, setShowDebug] = useState(false)
  const [debugLogs, setDebugLogs] = useState<string[]>([])
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    role: "office" as "admin" | "office" | "aesthetician" | "consultant",
    view_all_locations: false,
    location_ids: [] as string[],
    current_location_id: "",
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
      // Default to first location if available
      if (locations.length > 0) {
        updatedFormData.location_ids = [locations[0].id]
        updatedFormData.current_location_id = locations[0].id
        addDebugLog(`Auto-selected first location: ${locations[0].name}`)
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
    if (!data.email.trim()) {
      errors.push("Email is required")
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push("Please enter a valid email address")
    }

    if (!data.password.trim()) {
      errors.push("Password is required")
    } else if (data.password.length < 6) {
      errors.push("Password must be at least 6 characters long")
    }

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
      addDebugLog("Preparing create user data...")

      const createData: CreateUserData = {
        email: formData.email.trim(),
        password: formData.password,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        full_name: `${formData.first_name.trim()} ${formData.last_name.trim()}`.trim(),
        role: formData.role,
        location_ids: formData.view_all_locations ? [] : formData.location_ids,
        current_location_id: formData.view_all_locations ? null : formData.current_location_id || null,
      }

      addDebugLog(`Calling createUser with: ${JSON.stringify({ ...createData, password: "[REDACTED]" })}`)

      const result = await createUser(createData)

      addDebugLog(`Create user result: ${JSON.stringify(result)}`)

      if (result.success) {
        addDebugLog("User creation successful - calling onSuccess")
        toast.success("User created successfully")
        onSuccess()
      } else {
        addDebugLog(`User creation failed: ${result.error}`)
        toast.error(result.error || "Failed to create user")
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

  // Get available locations for current location selection
  const availableCurrentLocations = formData.view_all_locations
    ? locations
    : locations.filter((loc) => formData.location_ids.includes(loc.id))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold">Create New User</div>
              <div className="text-sm text-muted-foreground font-normal">Add a new team member to the system</div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Remove the existing header section since it's now in DialogHeader */}

          {/* Debug Toggle */}
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowDebug(!showDebug)}>
              <Bug className="h-4 w-4 mr-2" />
              {showDebug ? "Hide Debug" : "Show Debug"}
            </Button>
          </div>

          {/* Rest of the form content remains the same */}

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
                  <Label className="text-sm font-medium text-orange-800">Current Form Data:</Label>
                  <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                    {JSON.stringify({ ...formData, password: "[REDACTED]" }, null, 2)}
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
              <CardDescription>Enter the user's personal and login information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => {
                    const newFormData = { ...formData, email: e.target.value }
                    setFormData(newFormData)
                    addDebugLog(`Email changed to: ${e.target.value}`)
                  }}
                  placeholder="Enter email address"
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">This will be used for signing in to the system</p>
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => {
                      const newFormData = { ...formData, password: e.target.value }
                      setFormData(newFormData)
                      addDebugLog(`Password changed (length: ${e.target.value.length})`)
                    }}
                    placeholder="Enter password"
                    required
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
                <p className="text-xs text-muted-foreground mt-1">Must be at least 6 characters long</p>
              </div>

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
                    <p className="text-sm">This user will have access to all current and future locations.</p>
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
              {loading ? "Creating..." : "Create User"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
