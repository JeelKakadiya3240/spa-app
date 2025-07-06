"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { UserCog, Loader2, CheckCircle } from "lucide-react"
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

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        is_active: user.is_active,
        location_ids: user.location_ids || [],
        current_location_id: user.current_location_id,
        view_all_locations: user.view_all_locations,
      })
    }
  }, [user])

  const updateFormData = (updates: Partial<UserFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }))
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    if (checked) {
      updateFormData({
        location_ids: [...formData.location_ids, locationId],
        current_location_id: formData.current_location_id || locationId,
      })
    } else {
      const newLocationIds = formData.location_ids.filter((id) => id !== locationId)
      updateFormData({
        location_ids: newLocationIds,
        current_location_id:
          formData.current_location_id === locationId ? newLocationIds[0] || null : formData.current_location_id,
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      console.log("👤 Updating user:", formData)

      const result = await updateUser(user.id, formData)

      if (!result.success) {
        throw new Error(result.error || "Failed to update user")
      }

      toast({
        title: "User Updated",
        description: `${formData.first_name} ${formData.last_name} has been updated successfully`,
      })

      onSuccess?.()
    } catch (error) {
      console.error("❌ Error updating user:", error)
      toast({
        title: "Error Updating User",
        description: error instanceof Error ? error.message : "Failed to update user",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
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

  return (
    <div className="h-full flex flex-col max-h-screen">
      {/* Fixed Header */}
      <div className="flex-shrink-0 p-4 sm:p-6 border-b bg-white">
        <div className="flex items-center gap-2">
          <UserCog className="h-5 w-5" />
          <h2 className="text-lg sm:text-xl font-semibold">Edit User</h2>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Update the details for {user.first_name} {user.last_name}
        </p>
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
                    <Select value={formData.role} onValueChange={(value: UserRole) => updateFormData({ role: value })}>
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
                      {locations.map((location) => (
                        <div key={location.id} className="flex items-center space-x-2">
                          <Switch
                            id={`location-${location.id}`}
                            checked={formData.location_ids.includes(location.id)}
                            onCheckedChange={(checked) => handleLocationToggle(location.id, checked)}
                          />
                          <Label htmlFor={`location-${location.id}`} className="text-sm flex-1">
                            {location.name}
                          </Label>
                        </div>
                      ))}
                    </div>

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
            <Button onClick={handleSubmit} disabled={saving} className="w-full sm:w-auto order-1 sm:order-2">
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
