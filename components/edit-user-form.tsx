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
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, User, Mail, MapPin, Shield, AlertCircle, CheckCircle2, Bug } from "lucide-react"
import { updateUser, type UserProfile, type UpdateUserData } from "@/lib/user"
import { getAllLocations, type Location } from "@/lib/locations"

interface EditUserFormProps {
  user: UserProfile
  onSuccess: (updatedUser: UserProfile) => void
  onCancel: () => void
}

export function EditUserForm({ user, onSuccess, onCancel }: EditUserFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [locations, setLocations] = useState<Location[]>([])
  const [loadingLocations, setLoadingLocations] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showDebug, setShowDebug] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    role: user.role,
    is_active: user.is_active,
    view_all_locations: user.view_all_locations || false,
    location_ids: user.location_ids || [],
    current_location_id: user.current_location_id || "",
  })

  // Debug logging
  useEffect(() => {
    console.log("🐛 [DEBUG] EditUserForm mounted with user:", {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_active: user.is_active,
      view_all_locations: user.view_all_locations,
      location_ids: user.location_ids,
      current_location_id: user.current_location_id,
    })
    console.log("🐛 [DEBUG] Initial form data:", formData)
  }, [user, formData])

  // Load locations on mount
  useEffect(() => {
    async function loadLocations() {
      try {
        setLoadingLocations(true)
        console.log("🐛 [DEBUG] Loading locations...")
        const result = await getAllLocations()
        console.log("🐛 [DEBUG] Locations result:", result)

        if (result.success && result.locations) {
          setLocations(result.locations)
          console.log("🐛 [DEBUG] Loaded locations:", result.locations.length)
        } else {
          console.error("🐛 [DEBUG] Failed to load locations:", result.error)
        }
      } catch (error) {
        console.error("🐛 [DEBUG] Error loading locations:", error)
      } finally {
        setLoadingLocations(false)
      }
    }

    loadLocations()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      console.log("🐛 [DEBUG] Form submission started")
      console.log("🐛 [DEBUG] User ID:", user.id)
      console.log("🐛 [DEBUG] Current form data:", formData)

      const updateData: UpdateUserData = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        role: formData.role,
        is_active: formData.is_active,
        view_all_locations: formData.view_all_locations,
        location_ids: formData.location_ids,
        current_location_id: formData.current_location_id || null,
      }

      console.log("🐛 [DEBUG] Update payload:", updateData)
      console.log("🐛 [DEBUG] Calling updateUser with:", { userId: user.id, updateData })

      const result = await updateUser(user.id, updateData)

      console.log("🐛 [DEBUG] Update result:", result)

      if (result.success && result.profile) {
        console.log("🐛 [DEBUG] Update successful, profile:", result.profile)
        setSuccess("User updated successfully!")
        setTimeout(() => {
          onSuccess(result.profile!)
        }, 1000)
      } else {
        console.error("🐛 [DEBUG] Update failed:", result.error)
        setError(result.error || "Failed to update user")
      }
    } catch (error) {
      console.error("🐛 [DEBUG] Exception during update:", error)
      setError(error instanceof Error ? error.message : "An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    console.log("🐛 [DEBUG] Location toggle:", { locationId, checked })

    setFormData((prev) => {
      const newLocationIds = checked
        ? [...prev.location_ids, locationId]
        : prev.location_ids.filter((id) => id !== locationId)

      // If removing current location, clear it
      let newCurrentLocationId = prev.current_location_id
      if (!checked && prev.current_location_id === locationId) {
        newCurrentLocationId = newLocationIds[0] || ""
      }

      const newFormData = {
        ...prev,
        location_ids: newLocationIds,
        current_location_id: newCurrentLocationId,
      }

      console.log("🐛 [DEBUG] Updated form data after location toggle:", newFormData)
      return newFormData
    })
  }

  const availableLocations = locations.filter((loc) => loc.is_active)
  const assignedLocations = availableLocations.filter((loc) => formData.location_ids.includes(loc.id))

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      <div className="space-y-6 p-1">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
            <User className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Edit User</h2>
            <p className="text-sm text-muted-foreground">Update user information and permissions</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowDebug(!showDebug)}
            className="ml-auto"
          >
            <Bug className="h-4 w-4 mr-2" />
            {showDebug ? "Hide" : "Show"} Debug
          </Button>
        </div>

        {/* Debug Information */}
        {showDebug && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-yellow-800">
                <Bug className="h-4 w-4" />
                Debug Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <Label className="font-semibold text-yellow-800">Original User Data:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-x-auto">
                  {JSON.stringify(
                    {
                      id: user.id,
                      email: user.email,
                      first_name: user.first_name,
                      last_name: user.last_name,
                      role: user.role,
                      is_active: user.is_active,
                      view_all_locations: user.view_all_locations,
                      location_ids: user.location_ids,
                      current_location_id: user.current_location_id,
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>

              <div>
                <Label className="font-semibold text-yellow-800">Current Form Data:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-x-auto">
                  {JSON.stringify(formData, null, 2)}
                </pre>
              </div>

              <div>
                <Label className="font-semibold text-yellow-800">Available Locations:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-x-auto">
                  {JSON.stringify(
                    availableLocations.map((loc) => ({ id: loc.id, name: loc.name })),
                    null,
                    2,
                  )}
                </pre>
              </div>

              <div>
                <Label className="font-semibold text-yellow-800">Assigned Locations:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-x-auto">
                  {JSON.stringify(
                    assignedLocations.map((loc) => ({ id: loc.id, name: loc.name })),
                    null,
                    2,
                  )}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Alerts */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div>
                <strong>Error:</strong> {error}
              </div>
              <div className="mt-2 text-xs">
                <strong>User ID:</strong> {user.id}
              </div>
              <div className="text-xs">
                <strong>Check browser console for detailed logs</strong>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Basic Information
              </CardTitle>
              <CardDescription>Update the user's personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* User ID (for debugging) */}
              <div className="space-y-2">
                <Label htmlFor="user_id" className="text-xs text-muted-foreground">
                  User ID (Debug)
                </Label>
                <Input id="user_id" value={user.id} disabled className="bg-muted text-xs" />
              </div>

              {/* Email (read-only) */}
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email Address
                </Label>
                <Input id="email" value={user.email} disabled className="bg-muted" />
                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
              </div>

              {/* First Name */}
              <div className="space-y-2">
                <Label htmlFor="first_name">First Name</Label>
                <Input
                  id="first_name"
                  value={formData.first_name}
                  onChange={(e) => {
                    console.log("🐛 [DEBUG] First name changed:", e.target.value)
                    setFormData((prev) => ({ ...prev, first_name: e.target.value }))
                  }}
                  placeholder="Enter first name"
                />
              </div>

              {/* Last Name */}
              <div className="space-y-2">
                <Label htmlFor="last_name">Last Name</Label>
                <Input
                  id="last_name"
                  value={formData.last_name}
                  onChange={(e) => {
                    console.log("🐛 [DEBUG] Last name changed:", e.target.value)
                    setFormData((prev) => ({ ...prev, last_name: e.target.value }))
                  }}
                  placeholder="Enter last name"
                />
              </div>
            </CardContent>
          </Card>

          {/* Role & Permissions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Role & Permissions
              </CardTitle>
              <CardDescription>Set the user's role and access permissions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Role */}
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value: any) => {
                    console.log("🐛 [DEBUG] Role changed:", value)
                    setFormData((prev) => ({
                      ...prev,
                      role: value,
                      view_all_locations: value === "admin",
                    }))
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="office">Office Manager</SelectItem>
                    <SelectItem value="aesthetician">Aesthetician</SelectItem>
                    <SelectItem value="consultant">Consultant</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Active Status */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Active Status</Label>
                  <p className="text-sm text-muted-foreground">Enable or disable user access</p>
                </div>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => {
                    console.log("🐛 [DEBUG] Active status changed:", checked)
                    setFormData((prev) => ({ ...prev, is_active: checked }))
                  }}
                />
              </div>

              {/* View All Locations */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>View All Locations</Label>
                  <p className="text-sm text-muted-foreground">Allow access to all locations</p>
                </div>
                <Switch
                  checked={formData.view_all_locations}
                  onCheckedChange={(checked) => {
                    console.log("🐛 [DEBUG] View all locations changed:", checked)
                    setFormData((prev) => ({ ...prev, view_all_locations: checked }))
                  }}
                  disabled={formData.role === "admin"}
                />
              </div>

              {formData.role === "admin" && (
                <p className="text-xs text-muted-foreground">Admin users automatically have access to all locations</p>
              )}
            </CardContent>
          </Card>

          {/* Location Access */}
          {!formData.view_all_locations && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Location Access
                </CardTitle>
                <CardDescription>Select which locations this user can access</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingLocations ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="ml-2">Loading locations...</span>
                  </div>
                ) : availableLocations.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4">No locations available</p>
                ) : (
                  <>
                    {/* Location Selection */}
                    <div className="space-y-3">
                      <Label>Available Locations ({availableLocations.length})</Label>
                      <div className="max-h-32 overflow-y-auto border rounded-md p-3">
                        <div className="space-y-2">
                          {availableLocations.map((location) => (
                            <div key={location.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`location-${location.id}`}
                                checked={formData.location_ids.includes(location.id)}
                                onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                              />
                              <Label htmlFor={`location-${location.id}`} className="text-sm font-normal cursor-pointer">
                                {location.name}
                                <span className="text-xs text-muted-foreground ml-2">({location.id})</span>
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Current Location */}
                    {assignedLocations.length > 0 && (
                      <>
                        <Separator />
                        <div className="space-y-2">
                          <Label htmlFor="current_location">Current Location</Label>
                          <Select
                            value={formData.current_location_id}
                            onValueChange={(value) => {
                              console.log("🐛 [DEBUG] Current location changed:", value)
                              setFormData((prev) => ({ ...prev, current_location_id: value }))
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select current location" />
                            </SelectTrigger>
                            <SelectContent>
                              {assignedLocations.map((location) => (
                                <SelectItem key={location.id} value={location.id}>
                                  {location.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground">The location the user will see by default</p>
                        </div>
                      </>
                    )}

                    {/* Assigned Locations Summary */}
                    {assignedLocations.length > 0 && (
                      <div className="space-y-2">
                        <Label>Assigned Locations ({assignedLocations.length})</Label>
                        <div className="flex flex-wrap gap-2">
                          {assignedLocations.map((location) => (
                            <Badge key={location.id} variant="secondary">
                              {location.name}
                              <span className="ml-1 text-xs opacity-70">({location.id.slice(0, 8)}...)</span>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 sm:justify-end pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="w-full sm:w-auto bg-transparent">
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update User"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
