"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  MapPin,
  User,
  Mail,
  Shield,
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  Calendar,
  ToggleLeft,
  ToggleRight,
  UserCheck,
} from "lucide-react"
import { updateUserProfile } from "@/lib/admin"
import type { UserRole } from "@/lib/user"

interface ExtendedUserProfile {
  id: string
  email: string
  role: UserRole
  first_name: string
  last_name: string
  created_at: string
  updated_at: string
  isActive: boolean
  lastSignIn: string | null
  emailConfirmed: boolean
  assignedLocations: any[]
  locationCount: number
  hasAllLocationAccess: boolean
}

interface EditUserFormProps {
  user: ExtendedUserProfile
  locations: any[]
  onSuccess: () => void
}

export function EditUserForm({ user, locations, onSuccess }: EditUserFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error" | "warning"; text: string } | null>(null)
  const [formData, setFormData] = useState({
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    role: user.role,
    isActive: user.isActive,
    locationIds: user.hasAllLocationAccess ? [] : user.assignedLocations.map((loc) => loc.id),
  })

  const [originalRole] = useState(user.role)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  // Track changes to show warnings
  useEffect(() => {
    const hasChanges =
      formData.email !== user.email ||
      formData.firstName !== user.first_name ||
      formData.lastName !== user.last_name ||
      formData.role !== user.role ||
      formData.isActive !== user.isActive ||
      JSON.stringify(formData.locationIds.sort()) !==
        JSON.stringify((user.hasAllLocationAccess ? [] : user.assignedLocations.map((loc) => loc.id)).sort())

    setHasUnsavedChanges(hasChanges)
  }, [formData, user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage(null)

    try {
      const result = await updateUserProfile({
        id: user.id,
        email: formData.email !== user.email ? formData.email : undefined,
        firstName: formData.firstName !== user.first_name ? formData.firstName : undefined,
        lastName: formData.lastName !== user.last_name ? formData.lastName : undefined,
        role: formData.role !== user.role ? formData.role : undefined,
        isActive: formData.isActive !== user.isActive ? formData.isActive : undefined,
        locationIds: formData.locationIds,
      })

      if (result.error) {
        setMessage({ type: "error", text: result.error })
        return
      }

      setMessage({ type: "success", text: "User updated successfully!" })
      setTimeout(() => {
        onSuccess()
      }, 1500)
    } catch (error) {
      setMessage({ type: "error", text: "An unexpected error occurred" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    if (checked) {
      setFormData({ ...formData, locationIds: [...formData.locationIds, locationId] })
    } else {
      setFormData({ ...formData, locationIds: formData.locationIds.filter((id) => id !== locationId) })
    }
  }

  const handleRoleChange = (newRole: UserRole) => {
    setFormData({
      ...formData,
      role: newRole,
      // Clear location assignments when changing to admin/office
      locationIds: newRole === "admin" || newRole === "office" ? [] : formData.locationIds,
    })
  }

  const showLocationSelection = formData.role === "aesthetician" || formData.role === "consultant"
  const roleChanged = formData.role !== originalRole
  const isBecomingAdmin = roleChanged && (formData.role === "admin" || formData.role === "office")
  const isBecomingStaff =
    roleChanged &&
    (formData.role === "aesthetician" || formData.role === "consultant") &&
    (originalRole === "admin" || originalRole === "office")

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 p-4 overflow-y-auto">
        <div className="w-full max-w-2xl mx-auto">
          <Card className="border-0 shadow-lg bg-white">
            <CardHeader className="space-y-1 pb-6 px-4 sm:px-6">
              <CardTitle className="text-xl font-semibold flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-blue-600" />
                Edit User Profile
              </CardTitle>
              <p className="text-sm text-muted-foreground">Update user information and permissions</p>
            </CardHeader>

            <CardContent className="px-4 sm:px-6 pb-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Status Toggle */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {formData.isActive ? (
                        <ToggleRight className="h-4 w-4 text-green-600" />
                      ) : (
                        <ToggleLeft className="h-4 w-4 text-gray-400" />
                      )}
                      <Label htmlFor="isActive" className="text-sm font-medium">
                        Account Status
                      </Label>
                    </div>
                    <p className="text-xs text-gray-600">
                      {formData.isActive
                        ? "User account is active and can access the system"
                        : "User account is disabled"}
                    </p>
                  </div>
                  <Switch
                    id="isActive"
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                    disabled={isLoading}
                  />
                </div>

                <Separator />

                {/* Personal Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-3">
                    <User className="h-4 w-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-900">Personal Information</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-sm font-medium">
                        First Name *
                      </Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        required
                        disabled={isLoading}
                        className="h-12 text-base"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-sm font-medium">
                        Last Name *
                      </Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        required
                        disabled={isLoading}
                        className="h-12 text-base"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium">
                      Email Address *
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                        disabled={isLoading}
                        className="pl-10 h-12 text-base"
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Role Selection */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Shield className="h-4 w-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-900">Role & Permissions</h3>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-sm font-medium">
                      User Role
                    </Label>
                    <Select value={formData.role} onValueChange={handleRoleChange}>
                      <SelectTrigger className="h-12 text-base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4" />
                            <span>Admin</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="office">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4" />
                            <span>Office Manager</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="aesthetician">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span>Aesthetician</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="consultant">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span>Consultant</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Role Change Warnings */}
                {isBecomingAdmin && (
                  <Alert className="border-blue-200 bg-blue-50">
                    <CheckCircle className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                      <strong>Role Change:</strong> Changing to {formData.role} will grant access to all locations and
                      remove specific location assignments.
                    </AlertDescription>
                  </Alert>
                )}

                {isBecomingStaff && (
                  <Alert className="border-orange-200 bg-orange-50">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-orange-800">
                      <strong>Role Change:</strong> Changing to {formData.role} will remove all-location access. Please
                      assign specific locations below.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Location Selection for Staff */}
                {showLocationSelection && (
                  <>
                    <Separator />
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 mb-3">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <h3 className="text-sm font-medium text-gray-900">Location Assignments</h3>
                      </div>

                      <div className="space-y-3">
                        <p className="text-sm text-gray-600">Select the locations this user will have access to:</p>

                        {locations.length === 0 ? (
                          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-yellow-600" />
                              <span className="text-sm font-medium text-yellow-800">No Locations Available</span>
                            </div>
                            <p className="text-sm text-yellow-700 mt-1">
                              Create locations first before assigning users.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3 max-h-48 overflow-y-auto border rounded-lg p-3">
                            {locations
                              .filter((loc) => loc.is_active)
                              .map((location) => (
                                <div
                                  key={location.id}
                                  className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded"
                                >
                                  <Checkbox
                                    id={`location-${location.id}`}
                                    checked={formData.locationIds.includes(location.id)}
                                    onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                                  />
                                  <label
                                    htmlFor={`location-${location.id}`}
                                    className="flex-1 text-sm font-medium leading-none cursor-pointer flex items-center gap-2"
                                  >
                                    <MapPin className="h-3 w-3 text-gray-400" />
                                    <span>{location.name}</span>
                                    {location.city && <span className="text-gray-500">• {location.city}</span>}
                                  </label>
                                </div>
                              ))}
                          </div>
                        )}

                        {formData.locationIds.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {formData.locationIds.map((locationId) => {
                              const location = locations.find((l) => l.id === locationId)
                              return location ? (
                                <Badge key={locationId} variant="secondary" className="text-xs">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  {location.name}
                                </Badge>
                              ) : null
                            })}
                          </div>
                        )}

                        {isBecomingStaff && formData.locationIds.length === 0 && (
                          <Alert className="border-red-200 bg-red-50">
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                            <AlertDescription className="text-red-800">
                              <strong>Warning:</strong> This user will have no location access. Please select at least
                              one location.
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* All Locations Access Info */}
                {(formData.role === "admin" || formData.role === "office") && (
                  <>
                    <Separator />
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center gap-2 text-blue-700 mb-2">
                        <MapPin className="h-4 w-4" />
                        <span className="text-sm font-medium">All Locations Access</span>
                      </div>
                      <p className="text-xs text-blue-600">
                        Admin and Office users automatically have access to all locations in the system.
                      </p>
                    </div>
                  </>
                )}

                <Separator />

                {/* User Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-900">Account Information</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">Created</span>
                      </div>
                      <p className="text-sm text-blue-700 mt-1">{new Date(user.created_at).toLocaleDateString()}</p>
                    </div>

                    <div className="p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium text-green-900">Email Status</span>
                      </div>
                      <p className="text-sm text-green-700 mt-1">{user.emailConfirmed ? "Verified" : "Pending"}</p>
                    </div>
                  </div>

                  {user.lastSignIn && (
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="h-4 w-4 text-gray-600" />
                        <span className="text-sm font-medium text-gray-900">Last Sign In</span>
                      </div>
                      <p className="text-sm text-gray-700">
                        {new Date(user.lastSignIn).toLocaleDateString()} at{" "}
                        {new Date(user.lastSignIn).toLocaleTimeString()}
                      </p>
                    </div>
                  )}

                  <div className="p-3 bg-purple-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-4 w-4 text-purple-600" />
                      <span className="text-sm font-medium text-purple-900">Current Access</span>
                    </div>
                    <p className="text-sm text-purple-700">
                      {user.hasAllLocationAccess
                        ? "All Locations"
                        : `${user.assignedLocations.length} specific location(s)`}
                    </p>
                  </div>
                </div>

                {/* Messages */}
                {message && (
                  <Alert
                    variant={
                      message.type === "error" ? "destructive" : message.type === "warning" ? "default" : "default"
                    }
                    className={
                      message.type === "success"
                        ? "border-green-200 bg-green-50"
                        : message.type === "warning"
                          ? "border-orange-200 bg-orange-50"
                          : ""
                    }
                  >
                    {message.type === "success" && <CheckCircle className="h-4 w-4 text-green-600" />}
                    {message.type === "warning" && <AlertTriangle className="h-4 w-4 text-orange-600" />}
                    {message.type === "error" && <AlertTriangle className="h-4 w-4" />}
                    <AlertDescription
                      className={
                        message.type === "success"
                          ? "text-green-800"
                          : message.type === "warning"
                            ? "text-orange-800"
                            : ""
                      }
                    >
                      {message.text}
                    </AlertDescription>
                  </Alert>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Fixed Bottom Submit Button */}
      <div className="flex-shrink-0 bg-white border-t p-4 safe-area-pb">
        <div className="w-full max-w-2xl mx-auto">
          <Button
            onClick={handleSubmit}
            className="w-full h-12 text-base font-medium"
            disabled={isLoading || !hasUnsavedChanges}
          >
            {isLoading ? (
              <>
                <Clock className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : hasUnsavedChanges ? (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Update User
              </>
            ) : (
              "No Changes"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
