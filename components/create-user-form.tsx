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
import { ScrollArea } from "@/components/ui/scroll-area"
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
  const [formData, setFormData] = useState<CreateUserData>({
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    role: "office",
    location_ids: [],
    current_location_id: null,
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showDebug, setShowDebug] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    console.log("🚀 [DEBUG] Create user form submission started")
    console.log("📝 [DEBUG] Form data being submitted:", { ...formData, password: "[REDACTED]" })

    try {
      // Validate required fields
      if (!formData.email || !formData.password || !formData.first_name || !formData.last_name) {
        throw new Error("Please fill in all required fields")
      }

      if (formData.role !== "admin" && formData.location_ids.length === 0) {
        throw new Error("Please select at least one location for non-admin users")
      }

      const result = await createUser(formData)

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

    setFormData((prev) => ({
      ...prev,
      location_ids: checked ? [...prev.location_ids, locationId] : prev.location_ids.filter((id) => id !== locationId),
    }))
  }

  const handleFieldChange = (field: keyof CreateUserData, value: any) => {
    console.log("🔄 [DEBUG] Field change:", { field, value })
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const isAdmin = formData.role === "admin"
  const assignedLocations = locations.filter((loc) => formData.location_ids.includes(loc.id))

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
                  {JSON.stringify({ ...formData, password: "[REDACTED]" }, null, 2)}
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
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => handleFieldChange("password", e.target.value)}
                    placeholder="Enter a secure password"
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
                    <SelectItem value="admin">Administrator</SelectItem>
                    <SelectItem value="office">Office Staff</SelectItem>
                    <SelectItem value="aesthetician">Aesthetician</SelectItem>
                    <SelectItem value="consultant">Consultant</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {isAdmin && (
                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription>
                    Administrators have access to all locations and system settings automatically.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Location Access */}
          {!isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Location Access
                </CardTitle>
                <CardDescription>Select which locations this user can access</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-32 md:h-48">
                  <div className="space-y-3">
                    {locations.map((location) => (
                      <div key={location.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={location.id}
                          checked={formData.location_ids.includes(location.id)}
                          onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                        />
                        <Label htmlFor={location.id} className="flex-1">
                          <div>
                            <div className="font-medium">{location.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {location.address && `${location.address}, `}
                              {location.city}, {location.state}
                            </div>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {assignedLocations.length > 0 && (
                  <div className="mt-4">
                    <Label className="text-sm font-medium">Selected Locations:</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {assignedLocations.map((location) => (
                        <div
                          key={location.id}
                          className="bg-secondary text-secondary-foreground px-2 py-1 rounded text-sm"
                        >
                          {location.name}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Current Location */}
          <Card>
            <CardHeader>
              <CardTitle>Current Location</CardTitle>
              <CardDescription>Set the user's current working location</CardDescription>
            </CardHeader>
            <CardContent>
              <Select
                value={formData.current_location_id || "default"}
                onValueChange={(value) => handleFieldChange("current_location_id", value === "default" ? null : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select current location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">No specific location</SelectItem>
                  {(isAdmin ? locations : assignedLocations).map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name} - {location.city}, {location.state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Form Actions */}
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
