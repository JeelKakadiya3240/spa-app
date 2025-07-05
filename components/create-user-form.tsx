"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { MapPin } from "lucide-react"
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
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="firstName">First Name</Label>
          <Input
            id="firstName"
            value={formData.firstName}
            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            required
            disabled={isLoading}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Last Name</Label>
          <Input
            id="lastName"
            value={formData.lastName}
            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            required
            disabled={isLoading}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          required
          disabled={isLoading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          required
          disabled={isLoading}
          minLength={6}
          placeholder="Minimum 6 characters"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Select
          value={formData.role}
          onValueChange={(value: UserRole) => setFormData({ ...formData, role: value, locationIds: [] })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="office">Office Manager</SelectItem>
            <SelectItem value="aesthetician">Aesthetician</SelectItem>
            <SelectItem value="consultant">Consultant</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {showLocationSelection && (
        <div className="space-y-3">
          <Label>Location Assignments</Label>
          <div className="text-sm text-gray-600 mb-2">Select the locations this user will have access to:</div>
          {locations.length === 0 ? (
            <div className="text-sm text-gray-500 p-3 border rounded-md">
              No locations available. Create locations first.
            </div>
          ) : (
            <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-3">
              {locations
                .filter((loc) => loc.is_active)
                .map((location) => (
                  <div key={location.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`location-${location.id}`}
                      checked={formData.locationIds.includes(location.id)}
                      onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                    />
                    <label
                      htmlFor={`location-${location.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center space-x-2 cursor-pointer"
                    >
                      <MapPin className="h-3 w-3" />
                      <span>{location.name}</span>
                      {location.city && <span className="text-gray-500">• {location.city}</span>}
                    </label>
                  </div>
                ))}
            </div>
          )}
          {formData.locationIds.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {formData.locationIds.map((locationId) => {
                const location = locations.find((l) => l.id === locationId)
                return location ? (
                  <Badge key={locationId} variant="secondary" className="text-xs">
                    {location.name}
                  </Badge>
                ) : null
              })}
            </div>
          )}
        </div>
      )}

      {formData.role === "admin" || formData.role === "office" ? (
        <div className="p-3 bg-blue-50 rounded-md">
          <div className="flex items-center space-x-2 text-blue-700">
            <MapPin className="h-4 w-4" />
            <span className="text-sm font-medium">All Locations Access</span>
          </div>
          <p className="text-xs text-blue-600 mt-1">
            Admin and Office users automatically have access to all locations.
          </p>
        </div>
      ) : null}

      {message && (
        <Alert variant={message.type === "error" ? "destructive" : "default"}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" className="w-full" disabled={isLoading || !formData.role}>
        {isLoading ? "Creating..." : "Create User"}
      </Button>
    </form>
  )
}
