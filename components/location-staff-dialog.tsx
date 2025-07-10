"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/lib/supabase"
import { toast } from "sonner"
import {
  Search,
  UserPlus,
  UserMinus,
  Shield,
  Users,
  Stethoscope,
  MessageSquare,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react"

interface Location {
  id: string
  name: string
  city: string
  state: string
}

interface User {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
  created_at: string
}

interface StaffMember extends User {
  assigned_at: string
  is_assignment_active: boolean
}

interface LocationStaffDialogProps {
  location: Location
  onClose: () => void
}

const roleConfig = {
  admin: {
    label: "Administrator",
    icon: Shield,
    color: "text-red-600",
    bgColor: "bg-red-50",
  },
  office: {
    label: "Office Staff",
    icon: Users,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  aesthetician: {
    label: "Aesthetician",
    icon: Stethoscope,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  consultant: {
    label: "Consultant",
    icon: MessageSquare,
    color: "text-purple-600",
    bgColor: "bg-purple-50",
  },
}

export function LocationStaffDialog({ location, onClose }: LocationStaffDialogProps) {
  const [currentStaff, setCurrentStaff] = useState<StaffMember[]>([])
  const [availableUsers, setAvailableUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("current")

  // New user creation state
  const [newUserEmail, setNewUserEmail] = useState("")
  const [newUserFullName, setNewUserFullName] = useState("")
  const [newUserRole, setNewUserRole] = useState("")
  const [newUserPassword, setNewUserPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [creatingUser, setCreatingUser] = useState(false)

  useEffect(() => {
    loadStaffData()
  }, [location.id])

  const loadStaffData = async () => {
    try {
      setLoading(true)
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

      // First get the assignments
      const { data: assignments, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select("user_id, assigned_at, is_active")
        .eq("location_id", location.id)
        .eq("is_active", true)

      if (assignmentsError) throw assignmentsError

      if (!assignments || assignments.length === 0) {
        setCurrentStaff([])
        return
      }

      // Then get the user profiles separately
      const userIds = assignments.map((a) => a.user_id)
      const { data: profiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("id, email, full_name, role, is_active, created_at")
        .in("id", userIds)
        .eq("is_active", true)

      if (profilesError) throw profilesError

      // Combine the data
      const staff = assignments
        .map((assignment) => {
          const profile = profiles?.find((p) => p.id === assignment.user_id)
          if (!profile) return null

          return {
            ...profile,
            assigned_at: assignment.assigned_at,
            is_assignment_active: assignment.is_active,
          }
        })
        .filter(Boolean) as StaffMember[]

      setCurrentStaff(staff)
    } catch (error) {
      console.error("Error loading current staff:", error)
      throw error
    }
  }

  const loadAvailableUsers = async () => {
    try {
      const supabase = createClient()

      // Get all active users
      const { data: allUsers, error: usersError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("is_active", true)
        .order("full_name")

      if (usersError) throw usersError

      // Get users already assigned to this location
      const { data: assignedUsers, error: assignedError } = await supabase
        .from("user_location_assignments")
        .select("user_id")
        .eq("location_id", location.id)
        .eq("is_active", true)

      if (assignedError) throw assignedError

      const assignedUserIds = new Set((assignedUsers || []).map((a: any) => a.user_id))

      // Filter out already assigned users
      const available = (allUsers || []).filter((user) => !assignedUserIds.has(user.id))

      setAvailableUsers(available)
    } catch (error) {
      console.error("Error loading available users:", error)
      throw error
    }
  }

  const assignUserToLocation = async (userId: string) => {
    try {
      const supabase = createClient()
      const { error } = await supabase.from("user_location_assignments").insert({
        user_id: userId,
        location_id: location.id,
        is_active: true,
        assigned_at: new Date().toISOString(),
      })

      if (error) throw error

      toast.success("User assigned to location successfully")
      await loadStaffData()
    } catch (error) {
      console.error("Error assigning user:", error)
      toast.error("Failed to assign user to location")
    }
  }

  const removeUserFromLocation = async (userId: string) => {
    if (!confirm("Are you sure you want to remove this user from the location?")) {
      return
    }

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from("user_location_assignments")
        .update({
          is_active: false,
          assigned_until: new Date().toISOString(),
        })
        .eq("user_id", userId)
        .eq("location_id", location.id)

      if (error) throw error

      toast.success("User removed from location successfully")
      await loadStaffData()
    } catch (error) {
      console.error("Error removing user:", error)
      toast.error("Failed to remove user from location")
    }
  }

  const createNewUser = async () => {
    if (!newUserEmail || !newUserFullName || !newUserRole || !newUserPassword) {
      toast.error("Please fill in all required fields")
      return
    }

    try {
      setCreatingUser(true)

      // Use the API route to create the user
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: newUserEmail,
          full_name: newUserFullName,
          first_name: newUserFullName.split(" ")[0] || "",
          last_name: newUserFullName.split(" ").slice(1).join(" ") || "",
          role: newUserRole,
          password: newUserPassword,
          is_active: true,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create user")
      }

      // Assign to location
      const supabase = createClient()
      const { error: assignmentError } = await supabase.from("user_location_assignments").insert({
        user_id: data.user.id,
        location_id: location.id,
        is_active: true,
        assigned_at: new Date().toISOString(),
      })

      if (assignmentError) throw assignmentError

      toast.success("User created and assigned to location successfully")

      // Reset form
      setNewUserEmail("")
      setNewUserFullName("")
      setNewUserRole("")
      setNewUserPassword("")
      setShowPassword(false)

      // Reload data
      await loadStaffData()
      setActiveTab("current")
    } catch (error) {
      console.error("Error creating user:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create user")
    } finally {
      setCreatingUser(false)
    }
  }

  const getRoleConfig = (role: string) => {
    return roleConfig[role as keyof typeof roleConfig] || roleConfig.office
  }

  const getUserInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const filteredAvailableUsers = availableUsers.filter(
    (user) =>
      user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.role.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const filteredCurrentStaff = currentStaff.filter(
    (staff) =>
      staff.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.role.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-10 w-full" />
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-3 p-3 border rounded-lg">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Staff Management</h3>
          <p className="text-sm text-muted-foreground">
            {location.name} • {location.city}, {location.state}
          </p>
        </div>
        <Badge variant="outline">{currentStaff.length} staff members</Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="current">Current Staff ({currentStaff.length})</TabsTrigger>
          <TabsTrigger value="available">Available Users ({availableUsers.length})</TabsTrigger>
          <TabsTrigger value="create">Create New User</TabsTrigger>
        </TabsList>

        <TabsContent value="current" className="space-y-4">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search current staff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <ScrollArea className="h-[400px]">
            <div className="space-y-2">
              {filteredCurrentStaff.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-8">
                    <Users className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">
                      {searchTerm ? "No staff members match your search." : "No staff assigned to this location."}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                filteredCurrentStaff.map((staff) => {
                  const config = getRoleConfig(staff.role)
                  const RoleIcon = config.icon

                  return (
                    <div key={staff.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                      <Avatar>
                        <AvatarFallback className="text-sm">{getUserInitials(staff.full_name)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{staff.full_name}</span>
                          <Badge variant="outline" className={`${config.color}`}>
                            <RoleIcon className="mr-1 h-3 w-3" />
                            {config.label}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">{staff.email}</div>
                        <div className="text-xs text-muted-foreground">
                          Assigned {new Date(staff.assigned_at).toLocaleDateString()}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeUserFromLocation(staff.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <UserMinus className="mr-1 h-3 w-3" />
                        Remove
                      </Button>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="available" className="space-y-4">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search available users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <ScrollArea className="h-[400px]">
            <div className="space-y-2">
              {filteredAvailableUsers.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-8">
                    <Users className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">
                      {searchTerm ? "No available users match your search." : "No users available for assignment."}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                filteredAvailableUsers.map((user) => {
                  const config = getRoleConfig(user.role)
                  const RoleIcon = config.icon

                  return (
                    <div key={user.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                      <Avatar>
                        <AvatarFallback className="text-sm">{getUserInitials(user.full_name)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{user.full_name}</span>
                          <Badge variant="outline" className={`${config.color}`}>
                            <RoleIcon className="mr-1 h-3 w-3" />
                            {config.label}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">{user.email}</div>
                        <div className="text-xs text-muted-foreground">
                          Created {new Date(user.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => assignUserToLocation(user.id)}>
                        <UserPlus className="mr-1 h-3 w-3" />
                        Assign
                      </Button>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="create" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Create New User</CardTitle>
              <CardDescription>Create a new user and automatically assign them to this location.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="user@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    value={newUserFullName}
                    onChange={(e) => setNewUserFullName(e.target.value)}
                    placeholder="John Doe"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="role">Role *</Label>
                  <Select value={newUserRole} onValueChange={setNewUserRole}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="office">Office Staff</SelectItem>
                      <SelectItem value="aesthetician">Aesthetician</SelectItem>
                      <SelectItem value="consultant">Consultant</SelectItem>
                      <SelectItem value="admin">Administrator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="Enter password"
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
                </div>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  The new user will be automatically assigned to <strong>{location.name}</strong> and will receive login
                  credentials via email.
                </AlertDescription>
              </Alert>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setActiveTab("current")}>
                  Cancel
                </Button>
                <Button onClick={createNewUser} disabled={creatingUser}>
                  {creatingUser ? (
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
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}
