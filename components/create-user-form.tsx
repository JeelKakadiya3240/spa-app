"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { MapPin, User, Mail, Lock, Shield, Users, AlertCircle, CheckCircle, Clock, UserPlus } from "lucide-react"
import { createUserWithProfile } from "@/lib/admin"
import type { UserRole } from "@/lib/user"

interface CreateUserFormProps {
  onSuccess: () => void
  locations: any[]
}

export function CreateUserForm({ onSuccess, locations }: CreateUserFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: "" as UserRole | "",
    locationIds: [] as string[],
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage(null)

    try {
      const result = await createUserWithProfile({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        role: formData.role as UserRole,
        locationIds: formData.locationIds,
      })

      if (result.error) {
        setMessage({ type: "error", text: result.error })
        return
      }

      setMessage({ type: "success", text: `User ${formData.email} created successfully!` })
      setTimeout(() => {
        onSuccess()
      }, 1000)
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

  const showLocationSelection = formData.role === "aesthetician" || formData.role === "consultant"

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 p-4 overflow-y-auto">
        <div className="w-full max-w-2xl mx-auto">
          <Card className="border-0 shadow-lg bg-white">
            <CardHeader className="space-y-1 pb-6 px-4 sm:px-6">
              <CardTitle className="text-xl font-semibold flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-600" />
                Create New User
              </CardTitle>
              <p className="text-sm text-muted-foreground">Add a new team member to your JSO Spa system</p>
            </CardHeader>

            <CardContent className="px-4 sm:px-6 pb-6">
              <form onSubmit={handleSubmit} className="space-y-6">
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
                        placeholder="John"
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
                        placeholder="Doe"
                        className="h-12 text-base"
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Account Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Mail className="h-4 w-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-900">Account Information</h3>
                  </div>

                  <div className="space-y-4">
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
                          placeholder="john.doe@jsospa.com"
                          className="pl-10 h-12 text-base"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-sm font-medium">
                        Password *
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="password"
                          type="password"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          required
                          disabled={isLoading}
                          minLength={6}
                          placeholder="Minimum 6 characters"
                          className="pl-10 h-12 text-base"
                        />
                      </div>
                      <p className="text-xs text-gray-500">Password must be at least 6 characters long</p>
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
                      User Role *
                    </Label>
                    <Select
                      value={formData.role}
                      onValueChange={(value: UserRole) => setFormData({ ...formData, role: value, locationIds: [] })}
                    >
                      <SelectTrigger className="h-12 text-base">
                        <SelectValue placeholder="Select a role" />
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

                {/* Location Assignment */}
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
                              <AlertCircle className="h-4 w-4 text-yellow-600" />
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

                {/* Message Display */}
                {message && (
                  <Alert variant={message.type === "error" ? "destructive" : "default"} className="mt-6">
                    {message.type === "success" ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    <AlertDescription>{message.text}</AlertDescription>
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
            disabled={isLoading || !formData.role}
          >
            {isLoading ? (
              <>
                <Clock className="mr-2 h-4 w-4 animate-spin" />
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
      </div>
    </div>
  )
}
