"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2, AlertTriangle, MapPin, Shield, Eye, EyeOff, User, Mail } from "lucide-react"
import type { Location } from "@/lib/locations"

interface EditUserFormProps {
  user: any
  locations: Location[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (user: any) => void
  onCancel: () => void
}

export function EditUserForm({ user, locations, open, onOpenChange, onSuccess, onCancel }: EditUserFormProps) {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    role: "office",
    view_all_locations: false,
    is_active: true,
    location_ids: [] as string[],
    current_location_id: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      console.log("🔄 [FORM] Initializing edit form with user:", user.email)
      console.log("📍 [FORM] User location data:", {
        location_ids: user.location_ids,
        view_all_locations: user.view_all_locations,
        assignments: user.user_location_assignments,
      })

      setFormData({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        role: user.role || "office",
        view_all_locations: user.view_all_locations || false,
        is_active: user.is_active !== undefined ? user.is_active : true,
        location_ids: user.location_ids || [],
        current_location_id: user.current_location_id || "",
      })
      setError(null)
    }
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      console.log("🔄 [FORM] Submitting user update:", {
        id: user.id,
        ...formData,
      })

      const response = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: user.id,
          ...formData,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update user")
      }

      console.log("✅ [FORM] User updated successfully:", data)
      toast.success("User updated successfully")

      // Call onSuccess with the updated user data
      if (data.user) {
        onSuccess(data.user)
      } else {
        // Fallback: create updated user object
        const updatedUser = {
          ...user,
          ...formData,
          full_name: `${formData.first_name} ${formData.last_name}`.trim(),
          updated_at: new Date().toISOString(),
        }
        onSuccess(updatedUser)
      }

      onOpenChange(false)
    } catch (err) {
      console.error("❌ [FORM] Error updating user:", err)
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      location_ids: checked ? [...prev.location_ids, locationId] : prev.location_ids.filter((id) => id !== locationId),
    }))
  }

  const getLocationName = (locationId: string): string => {
    const location = locations.find((loc) => loc.id === locationId)
    return location ? `${location.name} (${location.city}, ${location.state})` : "Unknown Location"
  }

  const handleRoleChange = (newRole: string) => {
    console.log("🔄 [FORM] Role changing to:", newRole)
    setFormData((prev) => ({
      ...prev,
      role: newRole,
      // If changing to admin, automatically grant all location access
      view_all_locations: newRole === "admin" ? true : prev.view_all_locations,
      // Clear specific location assignments if granting all access
      location_ids: newRole === "admin" ? [] : prev.location_ids,
    }))
  }

  const handleViewAllLocationsChange = (checked: boolean) => {
    console.log("🔄 [FORM] View all locations changing to:", checked)
    setFormData((prev) => ({
      ...prev,
      view_all_locations: checked,
      // Clear specific location assignments if granting all access
      location_ids: checked ? [] : prev.location_ids,
      current_location_id: checked ? "" : prev.current_location_id,
    }))
  }

  const isAdmin = formData.role === "admin"
  const hasAllLocationAccess = isAdmin || formData.view_all_locations

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold">Edit User</div>
              <div className="text-sm text-muted-foreground font-normal">Editing: {user?.full_name || user?.email}</div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Basic Information
              </CardTitle>
              <CardDescription>Update the user's personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                    placeholder="Enter first name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                    placeholder="Enter last name"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" value={user?.email || ""} disabled className="bg-muted text-muted-foreground" />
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
                {isAdmin && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Administrators automatically have access to all locations
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_active: !!checked }))}
                />
                <Label htmlFor="is_active" className="flex items-center gap-2">
                  {formData.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  Active User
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
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="view_all_locations"
                  checked={formData.view_all_locations}
                  onCheckedChange={handleViewAllLocationsChange}
                  disabled={isAdmin}
                />
                <Label htmlFor="view_all_locations" className="flex items-center gap-2">
                  Access to All Locations
                  {isAdmin && (
                    <Badge variant="secondary" className="text-xs">
                      Required for Admin
                    </Badge>
                  )}
                </Label>
              </div>

              {hasAllLocationAccess ? (
                <Alert className="border-green-200 bg-green-50">
                  <Shield className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    <div className="font-medium mb-1">All Locations Access</div>
                    <p className="text-sm">This user has access to all current and future locations.</p>
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium mb-3 block">Assigned Locations</Label>
                    <p className="text-xs text-muted-foreground mb-3">Select which locations this user can access</p>
                    {locations.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No locations available</p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-3">
                        {locations.map((location) => (
                          <div key={location.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`location-${location.id}`}
                              checked={formData.location_ids.includes(location.id)}
                              onCheckedChange={(checked) => handleLocationToggle(location.id, !!checked)}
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
                    )}
                  </div>

                  {formData.location_ids.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium mb-2 block">
                        Selected Locations ({formData.location_ids.length})
                      </Label>
                      <div className="flex flex-wrap gap-2">
                        {formData.location_ids.map((locationId) => (
                          <Badge key={locationId} variant="secondary">
                            {getLocationName(locationId)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Debug Information */}
          <Card className="border-dashed border-gray-300">
            <CardHeader>
              <CardTitle className="text-sm text-gray-500">Debug Information</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-gray-500 space-y-1">
              <div>User ID: {user?.id}</div>
              <div>Current Role: {formData.role}</div>
              <div>View All Locations: {formData.view_all_locations ? "Yes" : "No"}</div>
              <div>Selected Locations: {formData.location_ids.length}</div>
              <div>Is Active: {formData.is_active ? "Yes" : "No"}</div>
            </CardContent>
          </Card>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Update User
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
