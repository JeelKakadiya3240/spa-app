"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { MapPin } from "lucide-react"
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
}

interface EditUserFormProps {
  user: ExtendedUserProfile
  locations: any[]
  onSuccess: () => void
}

export function EditUserForm({ user, locations, onSuccess }: EditUserFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [formData, setFormData] = useState({
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    role: user.role,
    isActive: user.isActive,
    locationIds: user.assignedLocations.map((loc) => loc.id),
  })

  const [hasRoleChanged, setHasRoleChanged] = useState(false)
  const [originalRole, setOriginalRole] = useState(user.role)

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
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="isActive">Account Status</Label>
          <p className="text-sm text-gray-600">Enable or disable user access</p>
        </div>
        <Switch
          id="isActive"
          checked={formData.isActive}
          onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
          disabled={isLoading}
        />
      </div>

      <Separator />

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
        <Label htmlFor="role">Role</Label>
        <Select
          value={formData.role}
          onValueChange={(value: UserRole) => {
            setHasRoleChanged(value !== originalRole)
            setFormData({
              ...formData,
              role: value,
              locationIds: value === "admin" || value === "office" ? [] : formData.locationIds,
            })
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="office">Office Manager</SelectItem>
            <SelectItem value="aesthetician">Aesthetician</SelectItem>
            <SelectItem value="consultant">Consultant</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {hasRoleChanged &&
        (formData.role === "admin" || formData.role === "office") &&
        (originalRole === "aesthetician" || originalRole === "consultant") && (
          <Alert>
            <AlertDescription>
              ⚠️ Changing role to {formData.role} will grant access to all locations and remove specific location
              assignments.
            </AlertDescription>
          </Alert>
        )}

      {hasRoleChanged &&
        (formData.role === "aesthetician" || formData.role === "consultant") &&
        (originalRole === "admin" || originalRole === "office") && (
          <Alert>
            <AlertDescription>
              ⚠️ Changing role to {formData.role} will remove all-location access. Please assign specific locations
              below.
            </AlertDescription>
          </Alert>
        )}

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

      <div className="text-sm text-gray-600 space-y-1 pt-2 border-t">
        <p>
          <strong>Created:</strong> {new Date(user.created_at).toLocaleDateString()}
        </p>
        {user.lastSignIn && (
          <p>
            <strong>Last Sign In:</strong> {new Date(user.lastSignIn).toLocaleDateString()}
          </p>
        )}
        <p>
          <strong>Email Confirmed:</strong> {user.emailConfirmed ? "Yes" : "No"}
        </p>
        <p>
          <strong>Current Locations:</strong> {user.assignedLocations.length}
        </p>
      </div>

      {message && (
        <Alert variant={message.type === "error" ? "destructive" : "default"}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? "Updating..." : "Update User"}
      </Button>
    </form>
  )
}
