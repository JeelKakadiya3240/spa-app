"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, User, Mail, Lock, MapPin, Shield, AlertCircle, CheckCircle2 } from "lucide-react"
import { createUser, type CreateUserData, type UserProfile } from "@/lib/user"
import type { Location } from "@/lib/locations"

interface CreateUserFormProps {
  locations: Location[]
  onSuccess: (user: UserProfile) => void
  onCancel: () => void
}

export function CreateUserForm({ locations, onSuccess, onCancel }: CreateUserFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    role: "consultant" as const,
    location_ids: [] as string[],
    current_location_id: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      console.log("🔄 Submitting user creation:", formData)

      // Validation
      if (!formData.email || !formData.password || !formData.first_name || !formData.last_name) {
        throw new Error("Please fill in all required fields")
      }

      if (formData.role !== "admin" && formData.location_ids.length === 0) {
        throw new Error("Please assign at least one location to this user")
      }

      const userData: CreateUserData = {
        email: formData.email.trim(),
        password: formData.password,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        role: formData.role,
        location_ids: formData.location_ids,
        current_location_id: formData.current_location_id || null,
      }

      const result = await createUser(userData)

      if (result.success && result.profile) {
        setSuccess("User created successfully!")
        setTimeout(() => {
          onSuccess(result.profile!)
        }, 1000)
      } else {
        setError(result.error || "Failed to create user")
      }
    } catch (error) {
      console.error("Error creating user:", error)
      setError(error instanceof Error ? error.message : "An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    setFormData((prev) => {
      const newLocationIds = checked
        ? [...prev.location_ids, locationId]
        : prev.location_ids.filter((id) => id !== locationId)

      // If removing current location, clear it
      let newCurrentLocationId = prev.current_location_id
      if (!checked && prev.current_location_id === locationId) {
        newCurrentLocationId = newLocationIds[0] || ""
      }

      return {
        ...prev,
        location_ids: newLocationIds,
        current_location_id: newCurrentLocationId,
      }
    })
  }

  const handleRoleChange = (role: string) => {
    setFormData((prev) => ({
      ...prev,
      role: role as any,
      location_ids: role === "admin" ? [] : prev.location_ids,
      current_location_id: role === "admin" ? "" : prev.current_location_id,
    }))
  }

  const availableLocations = locations.filter((loc) => loc.is_active)
  const assignedLocations = availableLocations.filter((loc) => formData.location_ids.includes(loc.id))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
          <User className="h-5 w-5 text-green-600" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Create New User</h2>
          <p className="text-sm text-muted-foreground">Add a new user to the system</p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Scrollable Content Area */}
        <div className="pb-32 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Basic Information
              </CardTitle>
              <CardDescription>Enter the user's personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email Address *
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="user@example.com"
                  required
                />
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password" className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Password *
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Enter password"
                  required
                />
              </div>

              {/* First Name */}
              <div className="space-y-2">
                <Label htmlFor="first_name">First Name *</Label>
                <Input
                  id="first_name"
                  value={formData.first_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                  placeholder="Enter first name"
                  required
                />
              </div>

              {/* Last Name */}
              <div className="space-y-2">
                <Label htmlFor="last_name">Last Name *</Label>
                <Input
                  id="last_name"
                  value={formData.last_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                  placeholder="Enter last name"
                  required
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
                <Label htmlFor="role">Role *</Label>
                <Select value={formData.role} onValueChange={handleRoleChange}>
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
                <p className="text-xs text-muted-foreground">
                  {formData.role === "admin" && "Admin users have access to all locations and system settings"}
                  {formData.role === "office" && "Office managers have administrative access to assigned locations"}
                  {formData.role === "aesthetician" && "Aestheticians can manage treatments and client appointments"}
                  {formData.role === "consultant" && "Consultants can interact with clients and book appointments"}
                </p>
              </div>

              {formData.role === "admin" && (
                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription>Admin users automatically have access to all locations.</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Location Access */}
          {formData.role !== "admin" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Location Access
                </CardTitle>
                <CardDescription>Select which locations this user can access</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {availableLocations.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4">No locations available</p>
                ) : (
                  <>
                    {/* Location Selection */}
                    <div className="space-y-3">
                      <Label>Available Locations *</Label>
                      <ScrollArea className="h-32 border rounded-md p-3">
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
                              </Label>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>

                    {/* Current Location */}
                    {assignedLocations.length > 0 && (
                      <>
                        <Separator />
                        <div className="space-y-2">
                          <Label htmlFor="current_location">Default Location</Label>
                          <Select
                            value={formData.current_location_id}
                            onValueChange={(value) => setFormData((prev) => ({ ...prev, current_location_id: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select default location" />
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
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {formData.location_ids.length === 0 && (
                      <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>Please assign at least one location to this user.</AlertDescription>
                      </Alert>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sticky Footer with Action Buttons */}
        <div className="sticky bottom-0 left-0 right-0 z-10 bg-background border-t p-4 flex flex-col sm:flex-row gap-3 sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel} className="w-full sm:w-auto bg-transparent">
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create User"
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
