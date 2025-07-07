"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { createUser, type CreateUserData, type UserProfile } from "@/lib/user"
import type { Location } from "@/lib/locations"
import { User, MapPin, Shield, AlertCircle, Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"

interface CreateUserFormProps {
  locations: Location[]
  onSuccess: (user: UserProfile) => void
  onCancel: () => void
}

export function CreateUserForm({ locations, onSuccess, onCancel }: CreateUserFormProps) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    role: "office" as const,
    location_ids: [] as string[],
    current_location_id: "",
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showDebug, setShowDebug] = useState(false)

  const assignedLocations = locations.filter((loc) => formData.location_ids.includes(loc.id))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    console.log("🚀 [DEBUG] Create user form submission started")
    console.log("📝 [DEBUG] Form data being submitted:", JSON.stringify(formData, null, 2))

    try {
      // Validate required fields
      if (!formData.email || !formData.password || !formData.first_name || !formData.last_name) {
        throw new Error("Please fill in all required fields")
      }

      if (formData.role !== "admin" && formData.location_ids.length === 0) {
        throw new Error("Please select at least one location for non-admin users")
      }

      const userData: CreateUserData = {
        email: formData.email,
        password: formData.password,
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        location_ids: formData.location_ids,
        current_location_id: formData.current_location_id || null,
      }

      console.log("📤 [DEBUG] Create user payload:", JSON.stringify(userData, null, 2))

      const result = await createUser(userData)

      console.log("📡 [DEBUG] Create user result:", result)

      if (result.success && result.profile) {
        console.log("✅ [DEBUG] User created successfully")
        toast.success("User created successfully")
        onSuccess(result.profile)
      } else {
        console.error("❌ [DEBUG] Create user failed:", result.error)
        setError(result.error || "Failed to create user")
        toast.error(result.error || "Failed to create user")
      }
    } catch (err) {
      console.error("❌ [DEBUG] Form submission error:", err)
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    console.log("🔄 [DEBUG] Location toggle:", { locationId, checked })

    setFormData((prev) => {
      const newLocationIds = checked
        ? [...prev.location_ids, locationId]
        : prev.location_ids.filter((id) => id !== locationId)

      console.log("📍 [DEBUG] Updated location_ids:", newLocationIds)

      return {
        ...prev,
        location_ids: newLocationIds,
      }
    })
  }

  const handleFieldChange = (field: string, value: any) => {
    console.log("🔄 [DEBUG] Field change:", { field, value })
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const isAdmin = formData.role === "admin"

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      <div className="space-y-6 p-4">
        {/* Debug Information */}
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Create New User</h2>
          <Button type="button" variant="outline" size="sm" onClick={() => setShowDebug(!showDebug)}>
            {showDebug ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
            {showDebug ? "Hide Debug" : "Show Debug"}
          </Button>
        </div>

        <p className="text-muted-foreground">
          Add a new user to the system with appropriate permissions and location access.
        </p>

        {showDebug && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader>
              <CardTitle className="text-yellow-800 flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Debug Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-h-64 overflow-y-auto">
              <div>
                <Label className="text-sm font-medium text-yellow-800">Current Form Data:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                  {JSON.stringify(formData, null, 2)}
                </pre>
              </div>

              <div>
                <Label className="text-sm font-medium text-yellow-800">Available Locations:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                  {JSON.stringify(locations, null, 2)}
                </pre>
              </div>

              <div>
                <Label className="text-sm font-medium text-yellow-800">Selected Locations:</Label>
                <pre className="mt-1 p-2 bg-white rounded border text-xs overflow-auto max-h-32">
                  {JSON.stringify(assignedLocations, null, 2)}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Error:</strong> {error}
              <br />
              <em>Check browser console for detailed logs</em>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Basic Information
              </CardTitle>
              <CardDescription>Enter the user's personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  placeholder="user@example.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleFieldChange("password", e.target.value)}
                  placeholder="Enter a secure password"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => handleFieldChange("first_name", e.target.value)}
                    placeholder="Enter first name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name *</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => handleFieldChange("last_name", e.target.value)}
                    placeholder="Enter last name"
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Role & Permissions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Role & Permissions
              </CardTitle>
              <CardDescription>Set the user's role and access permissions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select value={formData.role} onValueChange={(value) => handleFieldChange("role", value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="office">Office</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Location Access */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Location Access
              </CardTitle>
              <CardDescription>Select the locations this user can access</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {locations.map((loc) => (
                  <div key={loc.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={loc.id}
                      checked={formData.location_ids.includes(loc.id)}
                      onCheckedChange={(checked) => handleLocationToggle(loc.id, checked)}
                    />
                    <Label htmlFor={loc.id}>{loc.name}</Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create User"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
