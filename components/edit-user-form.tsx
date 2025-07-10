"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Loader2, AlertCircle, Shield, Users, Stethoscope, MessageSquare, Calendar } from "lucide-react"
import { createClient } from "@/lib/supabase"

interface Location {
  id: string
  name: string
  city: string
  state: string
  is_active: boolean
}

interface User {
  id: string
  email: string
  first_name?: string
  last_name?: string
  full_name: string
  phone?: string
  role: string
  is_active: boolean
  view_all_locations?: boolean
  created_at: string
  updated_at: string
  deactivated_at?: string
  user_location_assignments?: Array<{
    id: string
    location_id: string
    assigned_at: string
    assigned_until?: string
    is_active: boolean
    locations?: Location
  }>
}

interface EditUserFormProps {
  user: User
  onSuccess: (user: User) => void
  onCancel: () => void
}

const roleConfig = {
  admin: {
    label: "Administrator",
    description: "Full system access, can manage all locations and users",
    icon: Shield,
    color: "text-red-600",
    bgColor: "bg-red-50",
    borderColor: "border-red-200",
  },
  office: {
    label: "Office Staff",
    description: "Administrative tasks, scheduling, and client management",
    icon: Users,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
  },
  aesthetician: {
    label: "Aesthetician",
    description: "Treatment providers, can view and manage treatments",
    icon: Stethoscope,
    color: "text-green-600",
    bgColor: "bg-green-50",
    borderColor: "border-green-200",
  },
  consultant: {
    label: "Consultant",
    description: "Sales and consultation, client interaction focused",
    icon: MessageSquare,
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    borderColor: "border-purple-200",
  },
}

function EditUserForm({ user, onSuccess, onCancel }: EditUserFormProps) {
  const [formData, setFormData] = useState({
    id: user.id,
    email: user.email,
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    phone: user.phone || "",
    role: user.role,
    location_ids: user.user_location_assignments?.map((assignment) => assignment.location_id) || [],
    view_all_locations: user.view_all_locations || false,
  })
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingLocations, setLoadingLocations] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    fetchLocations()
  }, [])

  // Auto-set view_all_locations for admin role
  useEffect(() => {
    if (formData.role === "admin") {
      setFormData((prev) => ({ ...prev, view_all_locations: true, location_ids: [] }))
    }
  }, [formData.role])

  const fetchLocations = async () => {
    try {
      setLoadingLocations(true)

      // Get auth headers
      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        console.error("No valid session found:", sessionError)
        setError("Authentication required")
        return
      }

      const response = await fetch("/api/locations", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setLocations(data.filter((loc: Location) => loc.is_active))
      } else {
        console.error("Failed to fetch locations:", response.status)
        setError("Failed to load locations")
      }
    } catch (error) {
      console.error("Error fetching locations:", error)
      setError("Failed to load locations")
    } finally {
      setLoadingLocations(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      // Validate required fields
      if (!formData.email || !formData.first_name || !formData.last_name || !formData.role) {
        throw new Error("Please fill in all required fields")
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.email)) {
        throw new Error("Please enter a valid email address")
      }

      // Validate location assignments for non-admin users
      if (formData.role !== "admin" && !formData.view_all_locations && formData.location_ids.length === 0) {
        throw new Error("Please assign at least one location for non-admin users")
      }

      console.log("📤 Updating user:", formData)

      // Get auth headers
      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        throw new Error("Authentication required. Please log in again.")
      }

      const response = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        console.log("✅ User updated successfully:", data)
        onSuccess(data)
      } else {
        console.error("❌ Error updating user:", data.error)
        setError(data.error || "Failed to update user")
      }
    } catch (error) {
      console.error("❌ Error updating user:", error)
      setError(error instanceof Error ? error.message : "An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const handleLocationChange = (locationId: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      location_ids: checked ? [...prev.location_ids, locationId] : prev.location_ids.filter((id) => id !== locationId),
    }))
  }

  const selectedRoleConfig = formData.role ? roleConfig[formData.role as keyof typeof roleConfig] : null

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Edit User</span>
          <div className="flex items-center space-x-2">
            <Badge variant={user.is_active ? "default" : "secondary"}>{user.is_active ? "Active" : "Inactive"}</Badge>
            {user.deactivated_at && (
              <Badge variant="outline" className="text-xs">
                Deactivated {formatDate(user.deactivated_at)}
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* User Info */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">Created: {formatDate(user.created_at)}</span>
            </div>
            {user.updated_at !== user.created_at && (
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">Last Updated: {formatDate(user.updated_at)}</span>
              </div>
            )}
          </div>

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="first_name">First Name *</Label>
                <Input
                  id="first_name"
                  type="text"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  placeholder="John"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="last_name">Last Name *</Label>
                <Input
                  id="last_name"
                  type="text"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  placeholder="Doe"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john.doe@example.com"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="(555) 123-4567"
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Role Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Role & Permissions</h3>
            <div className="space-y-3">
              <Label>Role *</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(roleConfig).map(([roleKey, config]) => {
                  const Icon = config.icon
                  const isSelected = formData.role === roleKey
                  return (
                    <div
                      key={roleKey}
                      className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all ${
                        isSelected ? `${config.borderColor} ${config.bgColor}` : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => setFormData({ ...formData, role: roleKey })}
                    >
                      <div className="flex items-start space-x-3">
                        <Icon className={`h-5 w-5 mt-0.5 ${isSelected ? config.color : "text-gray-400"}`} />
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h4 className={`font-medium ${isSelected ? config.color : "text-gray-900"}`}>
                              {config.label}
                            </h4>
                            {isSelected && (
                              <div className={`w-2 h-2 rounded-full ${config.color.replace("text-", "bg-")}`} />
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{config.description}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Admin Global Access */}
            {formData.role === "admin" && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Shield className="h-5 w-5 text-red-600" />
                  <div>
                    <h4 className="font-medium text-red-900">Administrator Access</h4>
                    <p className="text-sm text-red-700">
                      Administrators have access to all locations and system functions by default.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* View All Locations Toggle for non-admin */}
            {formData.role && formData.role !== "admin" && (
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-0.5">
                  <Label htmlFor="view_all_locations" className="text-base font-medium">
                    Global Location Access
                  </Label>
                  <p className="text-sm text-gray-600">Allow this user to access all locations</p>
                </div>
                <Switch
                  id="view_all_locations"
                  checked={formData.view_all_locations}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      view_all_locations: checked,
                      location_ids: checked ? [] : formData.location_ids,
                    })
                  }
                  disabled={loading}
                />
              </div>
            )}
          </div>

          {/* Current Location Assignments Display */}
          {user.user_location_assignments && user.user_location_assignments.length > 0 && (
            <div className="space-y-3">
              <Label>Current Location Assignments</Label>
              <div className="flex flex-wrap gap-2">
                {user.user_location_assignments.map((assignment) => (
                  <Badge key={assignment.id} variant="outline" className="text-xs">
                    {assignment.locations?.name || "Unknown Location"}
                    <span className="ml-1 text-gray-500">
                      (since {new Date(assignment.assigned_at).toLocaleDateString()})
                    </span>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Location Assignments */}
          {formData.role && formData.role !== "admin" && !formData.view_all_locations && (
            <div className="space-y-3">
              <Label>Location Assignments *</Label>
              {loadingLocations ? (
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-gray-600">Loading locations...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto border rounded-md p-3">
                  {locations.length === 0 ? (
                    <p className="text-sm text-gray-500 col-span-full">No active locations available</p>
                  ) : (
                    locations.map((location) => (
                      <div key={location.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`location-${location.id}`}
                          checked={formData.location_ids.includes(location.id)}
                          onCheckedChange={(checked) => handleLocationChange(location.id, checked as boolean)}
                          disabled={loading}
                        />
                        <Label htmlFor={`location-${location.id}`} className="text-sm font-normal cursor-pointer">
                          {location.name} ({location.city}, {location.state})
                        </Label>
                      </div>
                    ))
                  )}
                </div>
              )}
              <p className="text-xs text-gray-500">Select the locations this user should have access to</p>
            </div>
          )}

          {/* Role Summary */}
          {selectedRoleConfig && (
            <div className={`p-4 rounded-lg border ${selectedRoleConfig.borderColor} ${selectedRoleConfig.bgColor}`}>
              <div className="flex items-center space-x-2">
                <selectedRoleConfig.icon className={`h-5 w-5 ${selectedRoleConfig.color}`} />
                <h4 className={`font-medium ${selectedRoleConfig.color}`}>Updating {selectedRoleConfig.label}</h4>
              </div>
              <p className={`text-sm mt-1 ${selectedRoleConfig.color.replace("600", "700")}`}>
                {selectedRoleConfig.description}
              </p>
              {formData.role === "admin" && (
                <p className="text-sm mt-2 text-red-700">• Full system access to all locations</p>
              )}
              {formData.role !== "admin" && formData.view_all_locations && (
                <p className="text-sm mt-2 text-blue-700">• Global access to all locations</p>
              )}
              {formData.role !== "admin" && !formData.view_all_locations && formData.location_ids.length > 0 && (
                <p className="text-sm mt-2 text-green-700">
                  • Access to {formData.location_ids.length} selected location(s)
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                loading ||
                !formData.email ||
                !formData.first_name ||
                !formData.last_name ||
                !formData.role ||
                (formData.role !== "admin" && !formData.view_all_locations && formData.location_ids.length === 0)
              }
            >
              {loading ? (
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
      </CardContent>
    </Card>
  )
}

// Export both default and named export to fix the import issue
export default EditUserForm
export { EditUserForm }
