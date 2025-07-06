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
import { UserCog, Loader2, CheckCircle, MapPin, RefreshCw, AlertTriangle, Bug } from "lucide-react"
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
  const [debugMode, setDebugMode] = useState(false)

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      console.log("🔍 [DEBUG] Initializing form with user data:", user)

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
      } else if (user.current_location_id && !user.view_all_locations) {
        // Fallback: use current_location_id if location_ids is not available
        locationIds = [user.current_location_id]
      }

      console.log("📍 [DEBUG] Processed location IDs:", locationIds)

      const newFormData = {
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        role: user.role || "consultant",
        is_active: user.is_active !== false,
        location_ids: locationIds,
        current_location_id: user.current_location_id || null,
        view_all_locations: user.view_all_locations || false,
      }

      console.log("📝 [DEBUG] Setting form data:", newFormData)
      setFormData(newFormData)
      setHasChanges(false)
    }
  }, [user, locations])

  const updateFormData = (updates: Partial<UserFormData>) => {
    setFormData((prev) => {
      const newData = { ...prev, ...updates }
      console.log("📝 [DEBUG] Form data updated:", newData)
      console.log("🔄 [DEBUG] Updates applied:", updates)
      setHasChanges(true)
      return newData
    })
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    console.log("🏢 [DEBUG] Location toggle:", locationId, checked)
    console.log("🏢 [DEBUG] Current location_ids before toggle:", formData.location_ids)

    if (checked) {
      const newLocationIds = [...formData.location_ids, locationId]
      console.log("🏢 [DEBUG] Adding location, new array:", newLocationIds)
      updateFormData({
        location_ids: newLocationIds,
        current_location_id: formData.current_location_id || locationId,
      })
    } else {
      const newLocationIds = formData.location_ids.filter((id) => id !== locationId)
      console.log("🏢 [DEBUG] Removing location, new array:", newLocationIds)
      updateFormData({
        location_ids: newLocationIds,
        current_location_id:
          formData.current_location_id === locationId ? newLocationIds[0] || null : formData.current_location_id,
      })
    }
  }

  const handleRoleChange = (newRole: UserRole) => {
    console.log("👤 [DEBUG] Role changed:", newRole)
    const updates: Partial<UserFormData> = { role: newRole }

    // If changing to admin, enable view_all_locations and clear specific assignments
    if (newRole === "admin") {
      updates.view_all_locations = true
      updates.location_ids = [] // Clear specific location assignments for admin
      updates.current_location_id = null // Clear current location for admin
    } else {
      // For non-admin roles, default view_all_locations to false unless it's office role
      if (newRole !== "office") {
        updates.view_all_locations = false
      }
    }

    updateFormData(updates)
  }

  const handleViewAllLocationsChange = (checked: boolean) => {
    const updates: Partial<UserFormData> = { view_all_locations: checked }

    if (checked) {
      // If enabling all locations access, clear specific assignments
      updates.location_ids = []
      updates.current_location_id = null
    }

    updateFormData(updates)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    console.log("🚀 [DEBUG] FORM SUBMISSION STARTED")
    console.log("📋 [DEBUG] Current form data:", JSON.stringify(formData, null, 2))
    console.log("👤 [DEBUG] Original user data:", JSON.stringify(user, null, 2))
    console.log("🏢 [DEBUG] Available locations:", JSON.stringify(locations, null, 2))
    console.log("🔄 [DEBUG] Has changes:", hasChanges)

    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      console.log("❌ [DEBUG] Validation failed: Missing required fields")
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    // Validate location assignments for users without view_all_locations
    if (!formData.view_all_locations && formData.location_ids.length === 0) {
      console.log("❌ [DEBUG] Validation failed: No locations assigned for user without all-location access")
      toast({
        title: "Validation Error",
        description: "Please assign at least one location to this user or enable 'Access to all locations'",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      console.log("💾 [DEBUG] Starting user update process...")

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

      console.log("🔄 [DEBUG] Prepared update data:", JSON.stringify(updateData, null, 2))
      console.log("🆔 [DEBUG] User ID to update:", user.id)

      // Log the exact function call
      console.log("📞 [DEBUG] Calling updateUser function with:", {
        userId: user.id,
        updateData: updateData,
      })

      const result = await updateUser(user.id, updateData)

      console.log("📡 [DEBUG] API Response received:", JSON.stringify(result, null, 2))
      console.log("📡 [DEBUG] API Response type:", typeof result)
      console.log("📡 [DEBUG] API Response success:", result?.success)
      console.log("📡 [DEBUG] API Response error:", result?.error)
      console.log("📡 [DEBUG] API Response profile:", result?.profile)

      if (!result || !result.success) {
        console.log("❌ [DEBUG] Update failed - result:", result)
        console.log("❌ [DEBUG] Update failed - error:", result?.error)
        throw new Error(result?.error || "Failed to update user - no response")
      }

      console.log("✅ [DEBUG] User updated successfully:", result.profile)

      toast({
        title: "User Updated",
        description: `${formData.first_name} ${formData.last_name} has been updated successfully`,
      })

      setHasChanges(false)

      // Call onSuccess to trigger parent refresh
      console.log("🔄 [DEBUG] Calling onSuccess callback")
      if (onSuccess) {
        console.log("🔄 [DEBUG] onSuccess callback exists, calling it")
        onSuccess()
      } else {
        console.log("⚠️ [DEBUG] onSuccess callback is undefined")
      }
    } catch (error) {
      console.error("❌ [DEBUG] Error updating user:", error)
      console.error("❌ [DEBUG] Error stack:", error instanceof Error ? error.stack : "No stack trace")
      console.error("❌ [DEBUG] Error message:", error instanceof Error ? error.message : "Unknown error")

      toast({
        title: "Error Updating User",
        description: error instanceof Error ? error.message : "Failed to update user",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
      console.log("🏁 [DEBUG] Form submission completed")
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

  // Check if current user setup needs attention
  const needsAttention = () => {
    if (formData.role === "admin" && !formData.view_all_locations) {
      return "Admin users should have access to all locations"
    }
    if (!formData.view_all_locations && formData.location_ids.length === 0) {
      return "User needs at least one location assignment or all-location access"
    }
    return null
  }

  const attentionMessage = needsAttention()

  return (
    <div className="h-full flex flex-col max-h-screen">
      {/* Fixed Header */}
      <div className="flex-shrink-0 p-4 sm:p-6 border-b bg-white">
        <div className="flex items-center gap-2">
          <UserCog className="h-5 w-5" />
          <h2 className="text-lg sm:text-xl font-semibold">Edit User</h2>
          {hasChanges && <RefreshCw className="h-4 w-4 text-orange-500" />}
          {attentionMessage && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
          <Button variant="ghost" size="sm" onClick={() => setDebugMode(!debugMode)} className="ml-auto">
            <Bug className="h-4 w-4" />
            Debug
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Update the details for {user.first_name} {user.last_name}
          {hasChanges && <span className="text-orange-600 ml-2">• Unsaved changes</span>}
        </p>
        {attentionMessage && (
          <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-800 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              {attentionMessage}
            </p>
          </div>
        )}

        {/* Debug Panel */}
        {debugMode && (
          <div className="mt-4 p-3 bg-gray-50 border rounded-md">
            <h3 className="text-sm font-semibold mb-2">Debug Information</h3>
            <div className="space-y-2 text-xs">
              <div>
                <strong>User ID:</strong> {user.id}
              </div>
              <div>
                <strong>Has Changes:</strong> {hasChanges ? "Yes" : "No"}
              </div>
              <div>
                <strong>Form Data:</strong>
                <pre className="mt-1 p-2 bg-white border rounded text-xs overflow-auto max-h-32">
                  {JSON.stringify(formData, null, 2)}
                </pre>
              </div>
              <div>
                <strong>Original User:</strong>
                <pre className="mt-1 p-2 bg-white border rounded text-xs overflow-auto max-h-32">
                  {JSON.stringify(user, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4 sm:p-6 pb-24 sm:pb-6">
            <div className="space-y-4 sm:space-y-6">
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
                        onChange={(e) => {
                          console.log("📝 [DEBUG] First name changed:", e.target.value)
                          updateFormData({ first_name: e.target.value })
                        }}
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
                        onChange={(e) => {
                          console.log("📝 [DEBUG] Last name changed:", e.target.value)
                          updateFormData({ last_name: e.target.value })
                        }}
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
                      onCheckedChange={(checked) => {
                        console.log("🔄 [DEBUG] Active status changed:", checked)
                        updateFormData({ is_active: checked })
                      }}
                    />
                    <Label htmlFor="active" className="text-sm">
                      User is active
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground">Active users can log in and access the system</p>

                  {(formData.role === "admin" || formData.role === "office") && (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="view_all_locations"
                          checked={formData.view_all_locations}
                          onCheckedChange={handleViewAllLocationsChange}
                        />
                        <Label htmlFor="view_all_locations" className="text-sm">
                          Access to all locations
                        </Label>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formData.role === "admin"
                          ? "Admin users typically have access to all locations"
                          : "Office staff can have access to all locations or specific ones"}
                      </p>
                    </div>
                  )}

                  {/* Current Location Access Summary */}
                  <div
                    className={`p-3 rounded-lg border ${
                      attentionMessage ? "bg-yellow-50 border-yellow-200" : "bg-blue-50 border-blue-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className={`h-4 w-4 ${attentionMessage ? "text-yellow-600" : "text-blue-600"}`} />
                      <span className={`text-sm font-medium ${attentionMessage ? "text-yellow-900" : "text-blue-900"}`}>
                        Current Location Access
                      </span>
                    </div>
                    <p className={`text-sm ${attentionMessage ? "text-yellow-700" : "text-blue-700"}`}>
                      {getAssignedLocationNames()}
                    </p>
                    <p className={`text-xs mt-1 ${attentionMessage ? "text-yellow-600" : "text-blue-600"}`}>
                      {formData.view_all_locations
                        ? "Full access to all locations"
                        : `${formData.location_ids.length} location${formData.location_ids.length !== 1 ? "s" : ""} assigned`}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {!formData.view_all_locations && locations.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg">Location Access</CardTitle>
                    <CardDescription className="text-sm">Select which locations this user can access</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {locations.map((location) => {
                        const isChecked = formData.location_ids.includes(location.id)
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
                                handleLocationToggle(location.id, checked)
                              }}
                            />
                            <Label htmlFor={`location-${location.id}`} className="text-sm flex-1 cursor-pointer">
                              <div>
                                <div className="font-medium">{location.name}</div>
                                {location.address && (
                                  <div className="text-xs text-muted-foreground">{location.address}</div>
                                )}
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
                          ⚠️ This user needs at least one location assignment or 'Access to all locations' enabled.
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
