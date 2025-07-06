"use client"

import type React from "react"
import type { CreateUserData } from "@/lib/user"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { UserPlus, Eye, EyeOff, RefreshCw } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { createUser, type UserRole } from "@/lib/user"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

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
  const [creating, setCreating] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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

  const generatePassword = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*"
    let password = ""
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    updateFormData({ password })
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
      setCreating(true)

      const userData: CreateUserData = {
        email: formData.email,
        password: formData.password,
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        location_ids: formData.location_ids,
        current_location_id: formData.current_location_id,
      }

      const result = await createUser(userData)

      if (!result.success) {
        throw new Error(result.error || "Failed to create user")
      }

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

      onSuccess?.()
    } catch (error) {
      console.error("Error creating user:", error)
      toast({
        title: "Error Creating User",
        description: error instanceof Error ? error.message : "Failed to create user",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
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
        <p className="text-sm text-muted-foreground mt-1">
          Add a new user to the system with appropriate access levels
        </p>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4 sm:p-6 pb-24 sm:pb-6">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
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
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={formData.password}
                          onChange={(e) => updateFormData({ password: e.target.value })}
                          placeholder="Enter password"
                          required
                          className="w-full pr-10"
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
                      <Button type="button" variant="outline" onClick={generatePassword}>
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Minimum 6 characters. Click refresh to generate a secure password.
                    </p>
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
                    <Label htmlFor="role">User Role *</Label>
                    <Select value={formData.role} onValueChange={handleRoleChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrator</SelectItem>
                        <SelectItem value="office">Office Staff</SelectItem>
                        <SelectItem value="aesthetician">Aesthetician</SelectItem>
                        <SelectItem value="consultant">Consultant</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">{getRoleDescription(formData.role)}</p>
                  </div>

                  {formData.role !== "admin" && (
                    <div className="space-y-3">
                      <Label>Location Access *</Label>
                      <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-3">
                        {locations.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No locations available</p>
                        ) : (
                          locations.map((location) => (
                            <div key={location.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`location-${location.id}`}
                                checked={formData.location_ids.includes(location.id)}
                                onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                              />
                              <Label htmlFor={`location-${location.id}`} className="text-sm font-normal">
                                {location.name}
                              </Label>
                            </div>
                          ))
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">Select the locations this user can access</p>
                    </div>
                  )}

                  <div className="p-3 bg-muted rounded-md">
                    <p className="text-sm font-medium">Access Summary:</p>
                    <p className="text-sm text-muted-foreground">{getAssignedLocationNames()}</p>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="submit" disabled={creating} className="min-w-[120px]">
                  {creating ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Create User
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
