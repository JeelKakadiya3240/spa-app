"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { UserPlus, Loader2, CheckCircle, MapPin } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { createUser, type UserRole } from "@/lib/user"

interface CreateUserFormProps {
  locations?: any[]
  onSuccess?: () => void
}

interface UserFormData {
  email: string
  password: string
  first_name: string
  last_name: string
  role: UserRole
  location_ids: string[]
  current_location_id: string | null
}

export function CreateUserForm({ locations = [], onSuccess }: CreateUserFormProps) {
  const [formData, setFormData] = useState<UserFormData>({
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    role: "consultant",
    location_ids: [],
    current_location_id: null,
  })
  const [saving, setSaving] = useState(false)

  const updateFormData = (updates: Partial<UserFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }))
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    if (checked) {
      const newLocationIds = [...formData.location_ids, locationId]
      updateFormData({
        location_ids: newLocationIds,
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

  const handleRoleChange = (newRole: UserRole) => {
    const updates: Partial<UserFormData> = { role: newRole }

    // If changing to admin, clear location assignments
    if (newRole === "admin") {
      updates.location_ids = []
      updates.current_location_id = null
    }

    updateFormData(updates)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (
      !formData.email.trim() ||
      !formData.password.trim() ||
      !formData.first_name.trim() ||
      !formData.last_name.trim()
    ) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    if (formData.password.length < 6) {
      toast({
        title: "Validation Error",
        description: "Password must be at least 6 characters long",
        variant: "destructive",
      })
      return
    }

    // Validate location assignments for non-admin users
    if (formData.role !== "admin" && formData.location_ids.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please assign at least one location to this user",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      console.log("👤 Creating user with data:", formData)

      const result = await createUser(formData)

      if (!result.success) {
        throw new Error(result.error || "Failed to create user")
      }

      console.log("✅ User created successfully:", result.profile)

      toast({
        title: "User Created",
        description: `${formData.first_name} ${formData.last_name} has been created successfully`,
      })

      // Reset form
      setFormData({
        email: "",
        password: "",
        first_name: "",
        last_name: "",
        role: "consultant",
        location_ids: [],
        current_location_id: null,
      })

      // Call onSuccess to trigger parent refresh
      onSuccess?.()
    } catch (error) {
      console.error("❌ Error creating user:", error)
      toast({
        title: "Error Creating User",
        description: error instanceof Error ? error.message : "Failed to create user",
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

  const getAssignedLocationNames = () => {
    if (formData.role === "admin") {
      return "All Locations (Admin Access)"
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
          <UserPlus className="h-5 w-5" />
          <h2 className="text-lg sm:text-xl font-semibold">Create New User</h2>
        </div>
        <p className="text-sm text-muted-foreground mt-1">Add a new user to the system with appropriate permissions</p>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4 sm:p-6 pb-24 sm:pb-6">
            <div className="space-y-4 sm:space-y-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">User Information</CardTitle>
                  <CardDescription className="text-sm">Enter the basic details for the new user</CardDescription>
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
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateFormData({ email: e.target.value })}
                      placeholder="john.doe@example.com"
                      required
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">This will be used for login and notifications</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => updateFormData({ password: e.target.value })}
                      placeholder="Enter a secure password"
                      required
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">Must be at least 6 characters long</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Role & Permissions</CardTitle>
                  <CardDescription className="text-sm">Set the user's role and access level</CardDescription>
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

                  {/* Current Location Access Summary */}
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-900">Location Access</span>
                    </div>
                    <p className="text-sm text-blue-700">{getAssignedLocationNames()}</p>
                    <p className="text-xs text-blue-600 mt-1">
                      {formData.role === "admin"
                        ? "Admin users have access to all locations"
                        : `${formData.location_ids.length} location${formData.location_ids.length !== 1 ? "s" : ""} assigned`}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {formData.role !== "admin" && locations.length > 0 && (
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
                              onCheckedChange={(checked) => handleLocationToggle(location.id, checked)}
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
                  Creating...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Create User
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
