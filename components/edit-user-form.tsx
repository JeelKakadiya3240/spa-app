"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { UserCog, Loader2, CheckCircle } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { updateUser, type UserProfile } from "@/lib/user"

interface EditUserFormProps {
  user: UserProfile
  onUserUpdated?: () => void
  onCancel?: () => void
}

interface UserFormData {
  email: string
  full_name: string
  role: "admin" | "staff" | "user"
  is_active: boolean
}

export function EditUserForm({ user, onUserUpdated, onCancel }: EditUserFormProps) {
  const [formData, setFormData] = useState<UserFormData>({
    email: "",
    full_name: "",
    role: "staff",
    is_active: true,
  })
  const [saving, setSaving] = useState(false)

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        email: user.email,
        full_name: user.full_name,
        role: user.role as "admin" | "staff" | "user",
        is_active: user.is_active,
      })
    }
  }, [user])

  const updateFormData = (updates: Partial<UserFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.email.trim() || !formData.full_name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid email address",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      console.log("👤 Updating user:", formData)

      await updateUser(user.id, formData)

      toast({
        title: "User Updated",
        description: `${formData.full_name} has been updated successfully`,
      })

      onUserUpdated?.()
    } catch (error) {
      console.error("❌ Error updating user:", error)
      toast({
        title: "Error Updating User",
        description: error instanceof Error ? error.message : "Failed to update user",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-shrink-0 p-6 border-b">
        <div className="flex items-center gap-2">
          <UserCog className="h-5 w-5" />
          <h2 className="text-xl font-semibold">Edit User</h2>
        </div>
        <p className="text-sm text-muted-foreground mt-1">Update the details for {user.full_name}</p>
      </div>

      <ScrollArea className="flex-1">
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>User Information</CardTitle>
                <CardDescription>Update the basic details for this user</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => updateFormData({ full_name: e.target.value })}
                    placeholder="John Doe"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateFormData({ email: e.target.value })}
                    placeholder="john@example.com"
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Role & Permissions</CardTitle>
                <CardDescription>Update the user's role and access level</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value: "admin" | "staff" | "user") => updateFormData({ role: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin - Full system access</SelectItem>
                      <SelectItem value="staff">Staff - Location-specific access</SelectItem>
                      <SelectItem value="user">User - Limited access</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => updateFormData({ is_active: checked })}
                  />
                  <Label htmlFor="active">User is active</Label>
                </div>
                <p className="text-sm text-muted-foreground">Active users can log in and access the system</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>Current account status and details</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">User ID</span>
                    <span className="text-sm font-mono">{user.id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Created</span>
                    <span className="text-sm">{new Date(user.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Last Updated</span>
                    <span className="text-sm">{new Date(user.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      </ScrollArea>

      <Separator />
      <div className="flex-shrink-0 p-6">
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Update User
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
