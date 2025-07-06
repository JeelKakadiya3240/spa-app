"use client"

import type React from "react"
import type { UpdateUserData } from "@/lib/user"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { UserCog, Loader2, CheckCircle, MapPin, RefreshCw, Bug } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { updateUser, type UserProfile, type UserRole } from "@/lib/user"

interface EditUserFormProps {
  user: UserProfile
  locations?: any[]
  onSuccess?: () => void
}

interface UserFormData {
  first_name: string
  last_name: string
  role: UserRole
  is_active: boolean
  location_ids: string[]
  current_location_id: string | null
  view_all_locations: boolean
}

export function EditUserForm({ user, locations = [], onSuccess }: EditUserFormProps) {
  const [formData, setFormData] = useState<UserFormData>({
    first_name: "",
    last_name: "",
    role: "consultant",
    is_active: true,
    location_ids: [],
    current_location_id: null,
    view_all_locations: false,
  })
  const [saving, setSaving] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [debugInfo, setDebugInfo] = useState<any>({})

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      console.log("🔍 Initializing form with user data:", user)

      // Handle different possible formats for location_ids
      let locationIds: string[] = []

      if (Array.isArray(user.location_ids)) {
        locationIds = user.location_ids
      } else if (typeof user.location_ids === "string") {
        // Handle case where location_ids might be a JSON string
        try {
          locationIds = JSON.parse(user.location_ids)
        } catch {
          locationIds = [user.location_ids] // Single location ID as string
        }
      } else if (user.current_location_id) {
        // Fallback: use current_location_id if location_ids is not available
        locationIds = [user.current_location_id]
      }

      console.log("📍 Processed location IDs:", locationIds)

      const newFormData = {
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        role: user.role || "consultant",
        is_active: user.is_active !== false,
        location_ids: locationIds,
        current_location_id: user.current_location_id || null,
        view_all_locations: user.view_all_locations || false,
      }

      console.log("📝 Setting form data:", newFormData)
      setFormData(newFormData)
      setHasChanges(false)

      // Set debug info
      setDebugInfo({
        originalUser: user,
        processedLocationIds: locationIds,
        initialFormData: newFormData,
        availableLocations: locations,
        timestamp: new Date().toISOString(),
      })
    }
  }, [user, locations])

  const updateFormData = (updates: Partial<UserFormData>) => {
    setFormData((prev) => {
      const newData = { ...prev, ...updates }
      console.log("📝 Form data updated:", newData)
      console.log("🔄 Updates applied:", updates)
      setHasChanges(true)

      // Update debug info
      setDebugInfo((prevDebug: any) => ({
        ...prevDebug,
        currentFormData: newData,
        lastUpdate: updates,
        lastUpdateTime: new Date().toISOString(),
        hasChanges: true,
      }))

      return newData
    })
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    console.log("🏢 Location toggle:", locationId, checked)
    console.log("🏢 Current location_ids before toggle:", formData.location_ids)

    if (checked) {
      const newLocationIds = [...formData.location_ids, locationId]
      console.log("🏢 Adding location, new array:", newLocationIds)
      updateFormData({
        location_ids: newLocationIds,
        current_location_id: formData.current_location_id || locationId,
      })
    } else {
      const newLocationIds = formData.location_ids.filter((id) => id !== locationId)
      console.log("🏢 Removing location, new array:", newLocationIds)
      updateFormData({
        location_ids: newLocationIds,
        current_location_id:
          formData.current_location_id === locationId ? newLocationIds[0] || null : formData.current_location_id,
      })
    }
  }

  const handleRoleChange = (newRole: UserRole) => {
    console.log("👤 Role changed:", newRole)
    const updates: Partial<UserFormData> = { role: newRole }

    // If changing to admin, enable view_all_locations
    if (newRole === "admin") {
      updates.view_all_locations = true
      updates.location_ids = [] // Clear specific location assignments for admin
    } else {
      updates.view_all_locations = false
    }

    updateFormData(updates)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    console.log("🚀 FORM SUBMISSION STARTED")
    console.log("📋 Current form data:", formData)
    console.log("👤 Original user data:", user)
    console.log("🏢 Available locations:", locations)

    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      console.log("❌ Validation failed: Missing required fields")
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    // Validate location assignments for non-admin users
    if (formData.role !== "admin" && !formData.view_all_locations && formData.location_ids.length === 0) {
      console.log("❌ Validation failed: No locations assigned for non-admin user")
      toast({
        title: "Validation Error",
        description: "Please assign at least one location to this user",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      console.log("💾 Starting user update process...")

      // Prepare the update data
      const updateData: UpdateUserData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        is_active: formData.is_active,
        current_location_id: formData.current_location_id,
        view_all_locations: formData.view_all_locations,
        location_ids: formData.location_ids,
      }

      console.log("🔄 Prepared update data:", updateData)
      console.log("🆔 User ID to update:", user.id)

      // Update debug info before API call
      setDebugInfo((prev: any) => ({
        ...prev,
        submissionData: updateData,
        submissionTime: new Date().toISOString(),
        submissionStatus: "in-progress",
      }))

      const result = await updateUser(user.id, updateData)

      console.log("📡 API Response:", result)

      // Update debug info with API response
      setDebugInfo((prev: any) => ({
        ...prev,
        apiResponse: result,
        submissionStatus: result.success ? "success" : "failed",
        responseTime: new Date().toISOString(),
      }))

      if (!result.success) {
        console.log("❌ Update failed:", result.error)
        throw new Error(result.error || "Failed to update user")
      }

      console.log("✅ User updated successfully:", result.profile)

      toast({
        title: "User Updated",
        description: `${formData.first_name} ${formData.last_name} has been updated successfully`,
      })

      setHasChanges(false)

      // Call onSuccess to trigger parent refresh
      console.log("🔄 Calling onSuccess callback")
      onSuccess?.()
    } catch (error) {
      console.error("❌ Error updating user:", error)

      // Update debug info with error
      setDebugInfo((prev: any) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Unknown error",
        errorTime: new Date().toISOString(),
        submissionStatus: "error",
      }))

      toast({
        title: "Error Updating User",
        description: error instanceof Error ? error.message : "Failed to update user",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
      console.log("🏁 Form submission completed")
    }
  }

  const getRoleDescription = (role: UserRole) => {
    switch (role) {
      case "admin":
        return "Full system access, can manage all locations and users"
      case "office":
        return "Office staff with administrative access to assigned locations"
      case "aesthetician":
        return "Treatment provider with access to client and appointment management"
      case "consultant":
        return "Sales consultant with client interaction and booking capabilities"
      default:
        return ""
    }
  }

  const getAssignedLocationNames = () => {
    if (formData.view_all_locations) {
      return "All Locations"
    }
    if (formData.location_ids.length === 0) {
      return "No locations assigned"
    }
    const assignedLocations = locations.filter((loc) => formData.location_ids.includes(loc.id)).map((loc) => loc.name)

    return assignedLocations.length > 0 ? assignedLocations.join(", ") : "No matching locations found"
  }

  return (
    <div className="h-full flex flex-col max-h-screen">
      {/* Fixed Header */}
      <div className="flex-shrink-0 p-4 sm:p-6 border-b bg-white">
        <div className="flex items-center gap-2">
          <UserCog className="h-5 w-5" />
          <h2 className="text-lg sm:text-xl font-semibold">Edit User</h2>
          {hasChanges && <RefreshCw className="h-4 w-4 text-orange-500" />}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Update the details for {user.first_name} {user.last_name}
          {hasChanges && <span className="text-orange-600 ml-2">• Unsaved changes</span>}
        </p>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4 sm:p-6 pb-24 sm:pb-6">
            <div className="space-y-4 sm:space-y-6">
              {/* Debug Information Card */}
              <Card className="border-red-200 bg-red-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base text-red-800 flex items-center gap-2">
                    <Bug className="h-4 w-4" />
                    Debug Information
                  </CardTitle>
                  <CardDescription className="text-sm text-red-700">Debugging location update issues</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-xs space-y-2 text-red-700 max-h-40 overflow-y-auto">
                    <div className="grid grid-cols-1 gap-2">
                      <div>
                        <strong>Original User Location IDs:</strong>{" "}
                        {JSON.stringify(debugInfo.originalUser?.location_ids)}
                      </div>
                      <div>
                        <strong>Processed Location IDs:</strong> {JSON.stringify(debugInfo.processedLocationIds)}
                      </div>
                      <div>
                        <strong>Current Form Location IDs:</strong> {JSON.stringify(formData.location_ids)}
                      </div>
                      <div>
                        <strong>Available Location IDs:</strong> {JSON.stringify(locations.map((l) => l.id))}
                      </div>
                      <div>
                        <strong>Has Changes:</strong> {hasChanges ? "Yes" : "No"}
                      </div>
                      <div>
                        <strong>Last Update:</strong> {JSON.stringify(debugInfo.lastUpdate)}
                      </div>
                      {debugInfo.submissionData && (
                        <div>
                          <strong>Last Submission Data:</strong> {JSON.stringify(debugInfo.submissionData)}
                        </div>
                      )}
                      {debugInfo.apiResponse && (
                        <div>
                          <strong>API Response:</strong> {JSON.stringify(debugInfo.apiResponse)}
                        </div>
                      )}
                      {debugInfo.error && (
                        <div className="text-red-900">
                          <strong>Error:</strong> {debugInfo.error}
                        </div>
                      )}
                      <div>
                        <strong>Submission Status:</strong> {debugInfo.submissionStatus || "Not submitted"}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">User Information</CardTitle>
                  <CardDescription className="text-sm">Update the basic details for this user</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="first_name">First Name *</Label>
                      <Input
                        id="first_name"
                        value={formData.first_name}
                        onChange={(e) => updateFormData({ first_name: e.target.value })}
                        placeholder="John"
                        required
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="last_name">Last Name *</Label>
                      <Input
                        id="last_name"
                        value={formData.last_name}
                        onChange={(e) => updateFormData({ last_name: e.target.value })}
                        placeholder="Doe"
                        required
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" value={user.email} disabled className="w-full bg-gray-50" />
                    <p className="text-xs text-muted-foreground">Email cannot be changed after account creation</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Role & Permissions</CardTitle>
                  <CardDescription className="text-sm">Update the user's role and access level</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="role">Role *</Label>
                    <Select value={formData.role} onValueChange={handleRoleChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">
                          <div className="flex flex-col items-start">
                            <span className="font-medium">Admin</span>
                            <span className="text-xs text-muted-foreground">Full system access</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="office">
                          <div className="flex flex-col items-start">
                            <span className="font-medium">Office Staff</span>
                            <span className="text-xs text-muted-foreground">Administrative access</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="aesthetician">
                          <div className="flex flex-col items-start">
                            <span className="font-medium">Aesthetician</span>
                            <span className="text-xs text-muted-foreground">Treatment provider</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="consultant">
                          <div className="flex flex-col items-start">
                            <span className="font-medium">Consultant</span>
                            <span className="text-xs text-muted-foreground">Sales and booking</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">{getRoleDescription(formData.role)}</p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) => updateFormData({ is_active: checked })}
                    />
                    <Label htmlFor="active" className="text-sm">
                      User is active
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground">Active users can log in and access the system</p>

                  {formData.role === "admin" && (
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="view_all_locations"
                        checked={formData.view_all_locations}
                        onCheckedChange={(checked) => updateFormData({ view_all_locations: checked })}
                      />
                      <Label htmlFor="view_all_locations" className="text-sm">
                        Access to all locations
                      </Label>
                    </div>
                  )}

                  {/* Current Location Access Summary */}
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-900">Current Location Access</span>
                    </div>
                    <p className="text-sm text-blue-700">{getAssignedLocationNames()}</p>
                    <p className="text-xs text-blue-600 mt-1">
                      {formData.location_ids.length} location{formData.location_ids.length !== 1 ? "s" : ""} assigned
                    </p>
                  </div>
                </CardContent>
              </Card>

              {formData.role !== "admin" && !formData.view_all_locations && locations.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg">Location Access</CardTitle>
                    <CardDescription className="text-sm">Select which locations this user can access</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {locations.map((location) => {
                        const isChecked = formData.location_ids.includes(location.id)
                        console.log(`🏢 Rendering location ${location.name} (${location.id}): checked=${isChecked}`)
                        return (
                          <div
                            key={location.id}
                            className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors ${
                              isChecked ? "bg-green-50 border-green-200" : "hover:bg-gray-50"
                            }`}
                          >
                            <Switch
                              id={`location-${location.id}`}
                              checked={isChecked}
                              onCheckedChange={(checked) => {
                                console.log(`🏢 Switch toggled for ${location.name}: ${checked}`)
                                handleLocationToggle(location.id, checked)
                              }}
                            />
                            <Label htmlFor={`location-${location.id}`} className="text-sm flex-1 cursor-pointer">
                              <div>
                                <div className="font-medium">{location.name}</div>
                                {location.address && (
                                  <div className="text-xs text-muted-foreground">{location.address}</div>
                                )}
                                <div className="text-xs text-gray-400 font-mono">ID: {location.id}</div>
                              </div>
                            </Label>
                            {isChecked && <CheckCircle className="h-4 w-4 text-green-600" />}
                          </div>
                        )
                      })}
                    </div>

                    {formData.location_ids.length === 0 && (
                      <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                        <p className="text-sm text-yellow-800">
                          ⚠️ This user needs at least one location assignment to access the system.
                        </p>
                      </div>
                    )}

                    {formData.location_ids.length > 1 && (
                      <div className="space-y-2">
                        <Label htmlFor="current_location">Default Location</Label>
                        <Select
                          value={formData.current_location_id || ""}
                          onValueChange={(value) => updateFormData({ current_location_id: value || null })}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select default location" />
                          </SelectTrigger>
                          <SelectContent>
                            {locations
                              .filter((loc) => formData.location_ids.includes(loc.id))
                              .map((location) => (
                                <SelectItem key={location.id} value={location.id}>
                                  {location.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          The location the user will see by default when they log in
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Account Information</CardTitle>
                  <CardDescription className="text-sm">Current account status and details</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">User ID</span>
                      <span className="text-sm font-mono">{user.id}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Created</span>
                      <span className="text-sm">{new Date(user.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Last Updated</span>
                      <span className="text-sm">{new Date(user.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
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
              type="button"
              variant="outline"
              onClick={() => onSuccess?.()}
              disabled={saving}
              className="w-full sm:w-auto order-2 sm:order-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={saving || !hasChanges}
              className="w-full sm:w-auto order-1 sm:order-2"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Update User
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
