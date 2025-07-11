"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import {
  Users,
  UserPlus,
  UserMinus,
  Search,
  Mail,
  Phone,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
} from "lucide-react"
import { createClient } from "@/lib/supabase"
import { User } from "lucide-react" // Import User component

interface UserProfile {
  id: string
  email: string
  full_name?: string
  phone?: string
  role: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface LocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by: string
  is_active: boolean
  user_profiles: UserProfile
}

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  is_active: boolean
}

interface LocationStaffDialogProps {
  location: Location
  isOpen: boolean
  onClose: () => void
}

export function LocationStaffDialog({ location, isOpen, onClose }: LocationStaffDialogProps) {
  const [currentStaff, setCurrentStaff] = useState<LocationAssignment[]>([])
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("current")

  // New user form state
  const [newUserForm, setNewUserForm] = useState({
    email: "",
    full_name: "",
    phone: "",
    role: "aesthetician",
    password: "",
  })
  const [creatingUser, setCreatingUser] = useState(false)

  useEffect(() => {
    if (isOpen) {
      loadStaffData()
    }
  }, [isOpen, location.id])

  const loadStaffData = async () => {
    setLoading(true)
    setError(null)

    try {
      await Promise.all([loadCurrentStaff(), loadAvailableUsers()])
    } catch (err) {
      console.error("Error loading staff data:", err)
      setError("Failed to load staff data")
    } finally {
      setLoading(false)
    }
  }

  const loadCurrentStaff = async () => {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("user_location_assignments")
      .select(`
        *,
        user_profiles (
          id,
          email,
          full_name,
          phone,
          role,
          is_active,
          created_at,
          updated_at
        )
      `)
      .eq("location_id", location.id)
      .eq("is_active", true)
      .order("assigned_at", { ascending: false })

    if (error) {
      console.error("Error loading current staff:", error)
      throw error
    }

    setCurrentStaff(data || [])
  }

  const loadAvailableUsers = async () => {
    const supabase = createClient()

    // Get all active users who are not assigned to this location
    const { data: allUsers, error: usersError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("is_active", true)
      .in("role", ["admin", "manager", "aesthetician", "receptionist"])
      .order("full_name")

    if (usersError) {
      console.error("Error loading users:", usersError)
      throw usersError
    }

    // Get current assignments for this location
    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("user_id")
      .eq("location_id", location.id)
      .eq("is_active", true)

    if (assignmentsError) {
      console.error("Error loading assignments:", assignmentsError)
      throw assignmentsError
    }

    const assignedUserIds = new Set(assignments?.map((a) => a.user_id) || [])
    const available = allUsers?.filter((user) => !assignedUserIds.has(user.id)) || []

    setAvailableUsers(available)
  }

  const assignUserToLocation = async (userId: string) => {
    const supabase = createClient()

    try {
      // Check if assignment already exists
      const { data: existing } = await supabase
        .from("user_location_assignments")
        .select("id")
        .eq("user_id", userId)
        .eq("location_id", location.id)
        .maybeSingle()

      if (existing) {
        toast.error("User is already assigned to this location")
        return
      }

      const { error } = await supabase.from("user_location_assignments").insert([
        {
          user_id: userId,
          location_id: location.id,
          assigned_at: new Date().toISOString(),
          assigned_by: "current_user", // TODO: Get actual current user
          is_active: true,
        },
      ])

      if (error) {
        console.error("Error assigning user:", error)
        toast.error("Failed to assign user to location")
        return
      }

      toast.success("User assigned successfully")
      await loadStaffData()
    } catch (err) {
      console.error("Error in assignUserToLocation:", err)
      toast.error("Failed to assign user")
    }
  }

  const removeUserFromLocation = async (assignmentId: string) => {
    const supabase = createClient()

    try {
      const { error } = await supabase
        .from("user_location_assignments")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", assignmentId)

      if (error) {
        console.error("Error removing user:", error)
        toast.error("Failed to remove user from location")
        return
      }

      toast.success("User removed successfully")
      await loadStaffData()
    } catch (err) {
      console.error("Error in removeUserFromLocation:", err)
      toast.error("Failed to remove user")
    }
  }

  const createNewUser = async () => {
    if (!newUserForm.email || !newUserForm.full_name || !newUserForm.role) {
      toast.error("Please fill in all required fields")
      return
    }

    setCreatingUser(true)
    const supabase = createClient()

    try {
      // Create user profile
      const { data: newUser, error: userError } = await supabase
        .from("user_profiles")
        .insert([
          {
            email: newUserForm.email,
            full_name: newUserForm.full_name,
            phone: newUserForm.phone,
            role: newUserForm.role,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ])
        .select()
        .single()

      if (userError) {
        console.error("Error creating user:", userError)
        toast.error("Failed to create user")
        return
      }

      // Assign to location
      await assignUserToLocation(newUser.id)

      // Reset form
      setNewUserForm({
        email: "",
        full_name: "",
        phone: "",
        role: "aesthetician",
        password: "",
      })

      toast.success("User created and assigned successfully")
      setActiveTab("current")
    } catch (err) {
      console.error("Error creating user:", err)
      toast.error("Failed to create user")
    } finally {
      setCreatingUser(false)
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "default"
      case "manager":
        return "secondary"
      case "aesthetician":
        return "outline"
      case "receptionist":
        return "outline"
      default:
        return "outline"
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Staff Management - {location.name}
          </DialogTitle>
          <DialogDescription>Manage staff assignments for this location</DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="current">Current Staff ({currentStaff.length})</TabsTrigger>
            <TabsTrigger value="available">Available Users ({availableUsers.length})</TabsTrigger>
            <TabsTrigger value="create">Create New User</TabsTrigger>
          </TabsList>

          <TabsContent value="current" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Current Staff Members</h3>
              <Button variant="outline" onClick={loadStaffData} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-32"></div>
                          <div className="h-3 bg-gray-200 rounded w-48"></div>
                        </div>
                        <div className="h-8 bg-gray-200 rounded w-20"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : currentStaff.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Staff Assigned</h3>
                  <p className="text-muted-foreground mb-4">
                    This location doesn't have any staff members assigned yet.
                  </p>
                  <Button onClick={() => setActiveTab("available")}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Assign Staff
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {currentStaff.map((assignment) => (
                  <Card key={assignment.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                            <User className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">
                                {assignment.user_profiles.full_name || assignment.user_profiles.email}
                              </h4>
                              <Badge variant={getRoleBadgeVariant(assignment.user_profiles.role)}>
                                {assignment.user_profiles.role}
                              </Badge>
                              {assignment.user_profiles.is_active ? (
                                <Badge variant="outline" className="text-green-600">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Active
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-red-600">
                                  <XCircle className="h-3 w-3 mr-1" />
                                  Inactive
                                </Badge>
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground space-y-1">
                              <div className="flex items-center gap-2">
                                <Mail className="h-3 w-3" />
                                <span>{assignment.user_profiles.email}</span>
                              </div>
                              {assignment.user_profiles.phone && (
                                <div className="flex items-center gap-2">
                                  <Phone className="h-3 w-3" />
                                  <span>{assignment.user_profiles.phone}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2">
                                <Calendar className="h-3 w-3" />
                                <span>Assigned: {formatDate(assignment.assigned_at)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeUserFromLocation(assignment.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <UserMinus className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="available" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Available Users</h3>
              <Button variant="outline" onClick={loadStaffData} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-32"></div>
                          <div className="h-3 bg-gray-200 rounded w-48"></div>
                        </div>
                        <div className="h-8 bg-gray-200 rounded w-20"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : availableUsers.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Available Users</h3>
                  <p className="text-muted-foreground mb-4">
                    All active users are already assigned to this location, or no users exist.
                  </p>
                  <Button onClick={() => setActiveTab("create")}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Create New User
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {availableUsers.map((user) => (
                  <Card key={user.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                            <User className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{user.full_name || user.email}</h4>
                              <Badge variant={getRoleBadgeVariant(user.role)}>{user.role}</Badge>
                            </div>
                            <div className="text-sm text-muted-foreground space-y-1">
                              <div className="flex items-center gap-2">
                                <Mail className="h-3 w-3" />
                                <span>{user.email}</span>
                              </div>
                              {user.phone && (
                                <div className="flex items-center gap-2">
                                  <Phone className="h-3 w-3" />
                                  <span>{user.phone}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2">
                                <Calendar className="h-3 w-3" />
                                <span>Created: {formatDate(user.created_at)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => assignUserToLocation(user.id)}>
                          <UserPlus className="h-4 w-4 mr-2" />
                          Assign
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="create" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Create New User</CardTitle>
                <CardDescription>Create a new user and automatically assign them to this location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={newUserForm.email}
                      onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                      placeholder="user@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name *</Label>
                    <Input
                      id="full_name"
                      value={newUserForm.full_name}
                      onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })}
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={newUserForm.phone}
                      onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role *</Label>
                    <Select
                      value={newUserForm.role}
                      onValueChange={(value) => setNewUserForm({ ...newUserForm, role: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aesthetician">Aesthetician</SelectItem>
                        <SelectItem value="receptionist">Receptionist</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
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
                        phone: "",
                        role: "aesthetician",
                        password: "",
                      })
                    }
                  >
                    Reset
                  </Button>
                  <Button
                    onClick={createNewUser}
                    disabled={creatingUser || !newUserForm.email || !newUserForm.full_name}
                  >
                    {creatingUser ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Create & Assign
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
