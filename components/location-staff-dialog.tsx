"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Users, Plus, Minus, UserPlus, Phone, Calendar, AlertCircle } from "lucide-react"
import { createClient } from "@/lib/supabase"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  city: string
  state: string
  is_active: boolean
}

interface UserProfile {
  id: string
  email: string
  full_name: string
  role: string
  phone?: string
  is_active: boolean
  created_at: string
  assigned_at?: string
  assignment_is_active?: boolean
}

interface LocationStaffDialogProps {
  location: Location
  isOpen: boolean
  onClose: () => void
}

export function LocationStaffDialog({ location, isOpen, onClose }: LocationStaffDialogProps) {
  const [currentStaff, setCurrentStaff] = useState<UserProfile[]>([])
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("current")

  // New user form state
  const [newUserForm, setNewUserForm] = useState({
    email: "",
    full_name: "",
    role: "staff",
    phone: "",
  })

  useEffect(() => {
    if (isOpen) {
      loadStaffData()
    }
  }, [isOpen, location.id])

  const loadStaffData = async () => {
    setLoading(true)
    try {
      await Promise.all([loadCurrentStaff(), loadAvailableUsers()])
    } catch (error) {
      console.error("Error loading staff data:", error)
      toast.error("Failed to load staff data")
    } finally {
      setLoading(false)
    }
  }

  const loadCurrentStaff = async () => {
    try {
      const supabase = createClient()

      // Get user assignments for this location
      const { data: assignments, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select("user_id, assigned_at, is_active")
        .eq("location_id", location.id)

      if (assignmentsError) {
        throw assignmentsError
      }

      if (!assignments || assignments.length === 0) {
        setCurrentStaff([])
        return
      }

      // Get user profiles for assigned users
      const userIds = assignments.map((a) => a.user_id)
      const { data: profiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("id, email, full_name, role, phone, is_active, created_at")
        .in("id", userIds)

      if (profilesError) {
        throw profilesError
      }

      // Combine assignment and profile data
      const staff = assignments
        .map((assignment) => {
          const profile = profiles?.find((p) => p.id === assignment.user_id)
          return profile
            ? {
                ...profile,
                assigned_at: assignment.assigned_at,
                assignment_is_active: assignment.is_active,
              }
            : null
        })
        .filter(Boolean) as UserProfile[]

      setCurrentStaff(staff)
    } catch (error) {
      console.error("Error loading current staff:", error)
      throw error
    }
  }

  const loadAvailableUsers = async () => {
    try {
      const supabase = createClient()

      // Get all active user profiles
      const { data: allUsers, error: usersError } = await supabase
        .from("user_profiles")
        .select("id, email, full_name, role, phone, is_active, created_at")
        .eq("is_active", true)

      if (usersError) {
        throw usersError
      }

      // Get users already assigned to this location
      const { data: assignments, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select("user_id")
        .eq("location_id", location.id)
        .eq("is_active", true)

      if (assignmentsError) {
        throw assignmentsError
      }

      const assignedUserIds = assignments?.map((a) => a.user_id) || []
      const available = allUsers?.filter((user) => !assignedUserIds.includes(user.id)) || []

      setAvailableUsers(available)
    } catch (error) {
      console.error("Error loading available users:", error)
      throw error
    }
  }

  const handleAssignUser = async (userId: string) => {
    try {
      const supabase = createClient()

      // Check if there's already an assignment (active or inactive)
      const { data: existingAssignment, error: checkError } = await supabase
        .from("user_location_assignments")
        .select("id, is_active")
        .eq("user_id", userId)
        .eq("location_id", location.id)
        .maybeSingle()

      if (checkError) {
        throw checkError
      }

      if (existingAssignment) {
        if (existingAssignment.is_active) {
          toast.error("User is already assigned to this location")
          return
        } else {
          // Reactivate existing assignment
          const { error: updateError } = await supabase
            .from("user_location_assignments")
            .update({
              is_active: true,
              assigned_at: new Date().toISOString(),
            })
            .eq("id", existingAssignment.id)

          if (updateError) {
            throw updateError
          }
        }
      } else {
        // Create new assignment
        const { error: insertError } = await supabase.from("user_location_assignments").insert({
          user_id: userId,
          location_id: location.id,
          is_active: true,
          assigned_at: new Date().toISOString(),
        })

        if (insertError) {
          throw insertError
        }
      }

      toast.success("User assigned successfully")
      await loadStaffData()
    } catch (error) {
      console.error("Error assigning user:", error)
      toast.error("Failed to assign user")
    }
  }

  const handleRemoveUser = async (userId: string) => {
    try {
      const supabase = createClient()

      const { error } = await supabase
        .from("user_location_assignments")
        .update({ is_active: false })
        .eq("user_id", userId)
        .eq("location_id", location.id)

      if (error) {
        throw error
      }

      toast.success("User removed successfully")
      await loadStaffData()
    } catch (error) {
      console.error("Error removing user:", error)
      toast.error("Failed to remove user")
    }
  }

  const handleCreateUser = async () => {
    try {
      if (!newUserForm.email || !newUserForm.full_name) {
        toast.error("Email and full name are required")
        return
      }

      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...newUserForm,
          assign_to_location: location.id,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to create user")
      }

      toast.success("User created and assigned successfully")
      setNewUserForm({
        email: "",
        full_name: "",
        role: "staff",
        phone: "",
      })
      await loadStaffData()
    } catch (error) {
      console.error("Error creating user:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create user")
    }
  }

  const activeStaff = currentStaff.filter((s) => s.assignment_is_active)
  const inactiveStaff = currentStaff.filter((s) => !s.assignment_is_active)

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Staff Management - {location.name}
          </DialogTitle>
          <DialogDescription>
            Manage staff assignments for {location.city}, {location.state}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="current">Current Staff ({activeStaff.length})</TabsTrigger>
            <TabsTrigger value="available">Available Users ({availableUsers.length})</TabsTrigger>
            <TabsTrigger value="create">Create New User</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[500px] mt-4">
            <TabsContent value="current" className="mt-0">
              <div className="space-y-4">
                {/* Active Staff */}
                {activeStaff.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Active Staff ({activeStaff.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {activeStaff.map((staff) => (
                        <div key={staff.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{staff.full_name}</p>
                              <p className="text-sm text-muted-foreground">{staff.email}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="secondary">{staff.role}</Badge>
                                {staff.phone && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {staff.phone}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                Assigned {new Date(staff.assigned_at || staff.created_at).toLocaleDateString()}
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemoveUser(staff.id)}
                              disabled={loading}
                            >
                              <Minus className="h-4 w-4 mr-1" />
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Inactive Staff */}
                {inactiveStaff.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-muted-foreground" />
                        Previously Assigned ({inactiveStaff.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {inactiveStaff.map((staff) => (
                        <div
                          key={staff.id}
                          className="flex items-center justify-between p-3 border rounded-lg opacity-60"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                              <Users className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="font-medium">{staff.full_name}</p>
                              <p className="text-sm text-muted-foreground">{staff.email}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline">{staff.role}</Badge>
                                <Badge variant="secondary">Inactive</Badge>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAssignUser(staff.id)}
                            disabled={loading}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Reassign
                          </Button>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {currentStaff.length === 0 && (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Staff Assigned</h3>
                    <p className="text-muted-foreground mb-4">This location doesn't have any staff assigned yet.</p>
                    <Button onClick={() => setActiveTab("available")}>
                      <Plus className="mr-2 h-4 w-4" />
                      Assign Staff
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="available" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Available Users</CardTitle>
                  <CardDescription>Users who are not currently assigned to this location</CardDescription>
                </CardHeader>
                <CardContent>
                  {availableUsers.length === 0 ? (
                    <div className="text-center py-8">
                      <UserPlus className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Available Users</h3>
                      <p className="text-muted-foreground mb-4">
                        All active users are already assigned to this location.
                      </p>
                      <Button onClick={() => setActiveTab("create")}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create New User
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {availableUsers.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{user.full_name}</p>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="secondary">{user.role}</Badge>
                                {user.phone && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {user.phone}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAssignUser(user.id)}
                            disabled={loading}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Assign
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="create" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Create New User</CardTitle>
                  <CardDescription>Create a new user and automatically assign them to this location</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newUserForm.email}
                        onChange={(e) => setNewUserForm((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="user@example.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Full Name *</Label>
                      <Input
                        id="full_name"
                        value={newUserForm.full_name}
                        onChange={(e) => setNewUserForm((prev) => ({ ...prev, full_name: e.target.value }))}
                        placeholder="John Doe"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">Role</Label>
                      <Select
                        value={newUserForm.role}
                        onValueChange={(value) => setNewUserForm((prev) => ({ ...prev, role: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="staff">Staff</SelectItem>
                          <SelectItem value="aesthetician">Aesthetician</SelectItem>
                          <SelectItem value="manager">Manager</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={newUserForm.phone}
                        onChange={(e) => setNewUserForm((prev) => ({ ...prev, phone: e.target.value }))}
                        placeholder="(555) 123-4567"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() =>
                        setNewUserForm({
                          email: "",
                          full_name: "",
                          role: "staff",
                          phone: "",
                        })
                      }
                    >
                      Clear
                    </Button>
                    <Button onClick={handleCreateUser} disabled={loading}>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Create & Assign User
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
