"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { createClient } from "@/lib/supabase"
import { toast } from "sonner"
import { Save, AlertCircle } from "lucide-react"

interface User {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
  view_all_locations?: boolean
}

interface EditUserFormProps {
  user: User
  onSuccess: () => void
  onCancel: () => void
}

export function EditUserForm({ user, onSuccess, onCancel }: EditUserFormProps) {
  const [formData, setFormData] = useState({
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    isActive: user.is_active,
    viewAllLocations: user.view_all_locations || false,
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.email) {
      newErrors.email = "Email is required"
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address"
    }

    if (!formData.fullName) {
      newErrors.fullName = "Full name is required"
    }

    if (!formData.role) {
      newErrors.role = "Role is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    try {
      setLoading(true)
      const supabase = createClient()

      // Update user profile
      const { error: profileError } = await supabase
        .from("user_profiles")
        .update({
          email: formData.email,
          full_name: formData.fullName,
          role: formData.role,
          is_active: formData.isActive,
          view_all_locations: formData.viewAllLocations,
        })
        .eq("id", user.id)

      if (profileError) throw profileError

      // Update auth user email if changed
      if (formData.email !== user.email) {
        const { error: authError } = await supabase.auth.admin.updateUserById(user.id, {
          email: formData.email,
        })

        if (authError) {
          console.error("Error updating auth email:", authError)
          // Don't throw here, profile was updated successfully
        }
      }

      toast.success("User updated successfully")
      onSuccess()
    } catch (error) {
      console.error("Error updating user:", error)
      toast.error("Failed to update user")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            placeholder="user@example.com"
            className={errors.email ? "border-destructive" : ""}
          />
          {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="fullName">Full Name *</Label>
          <Input
            id="fullName"
            value={formData.fullName}
            onChange={(e) => handleInputChange("fullName", e.target.value)}
            placeholder="John Doe"
            className={errors.fullName ? "border-destructive" : ""}
          />
          {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">Role *</Label>
        <Select value={formData.role} onValueChange={(value) => handleInputChange("role", value)}>
          <SelectTrigger className={errors.role ? "border-destructive" : ""}>
            <SelectValue placeholder="Select role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="office">Office Staff</SelectItem>
            <SelectItem value="aesthetician">Aesthetician</SelectItem>
            <SelectItem value="consultant">Consultant</SelectItem>
            <SelectItem value="admin">Administrator</SelectItem>
          </SelectContent>
        </Select>
        {errors.role && <p className="text-sm text-destructive">{errors.role}</p>}
      </div>

      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="isActive"
            checked={formData.isActive}
            onCheckedChange={(checked) => handleInputChange("isActive", checked as boolean)}
          />
          <Label htmlFor="isActive" className="text-sm">
            User is active
          </Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="viewAllLocations"
            checked={formData.viewAllLocations}
            onCheckedChange={(checked) => handleInputChange("viewAllLocations", checked as boolean)}
          />
          <Label htmlFor="viewAllLocations" className="text-sm">
            Allow access to all locations
          </Label>
        </div>
      </div>

      {!formData.isActive && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Deactivating this user will prevent them from logging in and accessing the system.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

// Also export as named export for compatibility

// Default export
export default EditUserForm
