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
import { Eye, EyeOff, AlertCircle, UserPlus } from "lucide-react"

interface CreateUserFormProps {
  onSuccess: () => void
  onCancel: () => void
  preselectedLocationId?: string
}

export function CreateUserForm({ onSuccess, onCancel, preselectedLocationId }: CreateUserFormProps) {
  const [formData, setFormData] = useState({
    email: "",
    fullName: "",
    role: "",
    password: "",
    viewAllLocations: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    // Validate email
    const emailValue = typeof formData.email === "string" ? formData.email.trim() : ""
    if (!emailValue) {
      newErrors.email = "Email is required"
    } else {
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(emailValue)) {
        newErrors.email = "Please enter a valid email address"
      }
    }

    // Validate full name
    const fullNameValue = typeof formData.fullName === "string" ? formData.fullName.trim() : ""
    if (!fullNameValue) {
      newErrors.fullName = "Full name is required"
    }

    // Validate role
    if (!formData.role) {
      newErrors.role = "Role is required"
    }

    // Validate password
    const passwordValue = typeof formData.password === "string" ? formData.password : ""
    if (!passwordValue) {
      newErrors.password = "Password is required"
    } else if (passwordValue.length < 6) {
      newErrors.password = "Password must be at least 6 characters"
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

      // Safely extract and validate form data
      const emailValue = typeof formData.email === "string" ? formData.email.trim() : ""
      const fullNameValue = typeof formData.fullName === "string" ? formData.fullName.trim() : ""
      const passwordValue = typeof formData.password === "string" ? formData.password : ""

      if (!emailValue || !fullNameValue || !passwordValue) {
        throw new Error("All required fields must be filled")
      }

      const normalizedEmail = emailValue.toLowerCase()

      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: normalizedEmail,
        password: passwordValue,
        email_confirm: true,
      })

      if (authError) throw authError

      if (!authData.user) {
        throw new Error("Failed to create user")
      }

      // Create user profile
      const { error: profileError } = await supabase.from("user_profiles").insert({
        id: authData.user.id,
        email: normalizedEmail,
        full_name: fullNameValue,
        role: formData.role,
        is_active: true,
        view_all_locations: formData.viewAllLocations,
      })

      if (profileError) throw profileError

      // If preselected location, assign user to it
      if (preselectedLocationId) {
        const { error: assignmentError } = await supabase.from("user_location_assignments").insert({
          user_id: authData.user.id,
          location_id: preselectedLocationId,
          is_active: true,
        })

        if (assignmentError) {
          console.error("Error assigning user to location:", assignmentError)
          // Don't throw here, user was created successfully
        }
      }

      toast.success("User created successfully")
      onSuccess()
    } catch (error) {
      console.error("Error creating user:", error)
      toast.error("Failed to create user")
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

      <div className="grid grid-cols-2 gap-4">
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

        <div className="space-y-2">
          <Label htmlFor="password">Password *</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) => handleInputChange("password", e.target.value)}
              placeholder="Enter password"
              className={errors.password ? "border-destructive" : ""}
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
          {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
        </div>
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

      {preselectedLocationId && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>This user will be automatically assigned to the selected location.</AlertDescription>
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
  )
}

// Also export as named export for compatibility

// Default export
export default CreateUserForm
