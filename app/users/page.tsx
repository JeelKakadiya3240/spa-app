"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { DashboardLayout } from "@/components/dashboard-layout"
import { CreateUserForm } from "@/components/create-user-form"
import { EditUserForm } from "@/components/edit-user-form"
import { UserSystemTester } from "@/components/user-system-tester"
import { getAllUsers, deleteUser, type UserWithLocations as User } from "@/lib/user"
import { getAllLocations, type Location } from "@/lib/locations"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  MapPin,
  Calendar,
  CheckSquare,
  Square,
  Loader2,
  TestTube,
  Users,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [locationFilter, setLocationFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState("users")
  const [deactivatingUserId, setDeactivatingUserId] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)

        // Load locations first
        const locationsResult = await getAllLocations()
        if (locationsResult.success && locationsResult.locations) {
          setLocations(locationsResult.locations)
        } else {
          console.error("Failed to load locations:", locationsResult.error)
          toast.error("Failed to load locations")
        }

        // Then load users
        const usersResult = await getAllUsers()
        if (usersResult.success && usersResult.users) {
          setUsers(usersResult.users)
        } else {
          console.error("Failed to load users:", usersResult.error)
          toast.error("Failed to load users")
        }
      } catch (error) {
        console.error("Error loading data:", error)
        toast.error("An error occurred while loading data")
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const handleSelectUser = (userId: string) => {
    setSelectedUsers((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]))
  }

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([])
    } else {
      setSelectedUsers(filteredUsers.map((user) => user.id))
    }
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.last_name?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesRole = roleFilter === "all" || user.role === roleFilter

    const matchesLocation =
      locationFilter === "all" || user.location_ids?.includes(locationFilter) || user.view_all_locations

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && user.is_active) ||
      (statusFilter === "inactive" && !user.is_active)

    return matchesSearch && matchesRole && matchesLocation && matchesStatus
  })

  const getRoleColor = (role?: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
      case "office":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
      case "aesthetician":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "consultant":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
    }
  }

  const getRoleDisplayName = (role?: string) => {
    switch (role) {
      case "admin":
        return "Administrator"
      case "office":
        return "Office Staff"
      case "aesthetician":
        return "Aesthetician"
      case "consultant":
        return "Consultant"
      default:
        return role || "User"
    }
  }

  const handleCreateUser = () => {
    setCreateDialogOpen(true)
  }

  const handleCreateSuccess = async () => {
    setCreateDialogOpen(false)
    toast.success("User created successfully")

    // Reload users using the correct function
    try {
      const result = await getAllUsers()
      if (result.success && result.users) {
        setUsers(result.users)
      } else {
        console.error("Failed to reload users:", result.error)
        toast.error("Failed to reload users")
      }
    } catch (error) {
      console.error("Error reloading users:", error)
      toast.error("Error reloading users")
    }
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setEditDialogOpen(true)
  }

  const handleEditSuccess = async (updatedUser: User) => {
    setEditDialogOpen(false)
    setEditingUser(null)
    toast.success("User updated successfully")

    // Update the user in the local state
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)))
  }

  const handleDeleteUser = async (user: User) => {
    console.log("🗑️ [DEBUG] handleDeleteUser called with user:", {
      id: user.id,
      email: user.email,
      is_active: user.is_active,
    })

    // Prevent multiple simultaneous deactivations
    if (deactivatingUserId) {
      console.log("🚫 [DEBUG] Already deactivating a user, please wait")
      toast.error("Please wait, already processing a deactivation")
      return
    }

    // Don't deactivate already inactive users
    if (!user.is_active) {
      console.log("🚫 [DEBUG] User is already inactive")
      toast.error("User is already deactivated")
      return
    }

    // Use window.confirm for better browser compatibility
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${user.full_name || user.email}?\n\nThis will:\n• Disable their login access\n• End their location assignments\n• Preserve their data for historical purposes\n\nThis action can be reversed by reactivating the user.`,
    )

    if (!confirmed) {
      console.log("🚫 [DEBUG] User cancelled deactivation")
      return
    }

    try {
      console.log("🔄 [DEBUG] Starting user deactivation process...")
      setDeactivatingUserId(user.id)

      const result = await deleteUser(user.id)
      console.log("📡 [DEBUG] Delete user result:", result)

      if (result.success) {
        console.log("✅ [DEBUG] User deactivated successfully")
        toast.success(`${user.full_name || user.email} has been deactivated`)

        // Update the user in local state to show as inactive
        setUsers((prev) =>
          prev.map((u) =>
            u.id === user.id
              ? {
                  ...u,
                  is_active: false,
                  deactivated_at: new Date().toISOString(),
                }
              : u,
          ),
        )
      } else {
        console.error("❌ [DEBUG] Delete user failed:", result.error)
        toast.error("Failed to deactivate user: " + (result.error || "Unknown error"))
      }
    } catch (error) {
      console.error("❌ [DEBUG] Unexpected error in handleDeleteUser:", error)
      toast.error("An unexpected error occurred while deactivating the user")
    } finally {
      setDeactivatingUserId(null)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span>Loading users...</span>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Users className="h-8 w-8" />
              Users
            </h1>
            <p className="text-muted-foreground">Manage user accounts and permissions across all locations</p>
          </div>
          <div className="flex items-center gap-2">
            {selectedUsers.length > 0 && (
              <Button variant="outline" onClick={() => console.log("Bulk Actions")}>
                Bulk Actions ({selectedUsers.length})
              </Button>
            )}
            <Button onClick={handleCreateUser}>
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="tester" className="flex items-center gap-2">
              <TestTube className="h-4 w-4" />
              System Tester
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{users.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{users.filter((u) => u.is_active).length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Administrators</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{users.filter((u) => u.role === "admin").length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Staff Members</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{users.filter((u) => u.role !== "admin").length}</div>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <Label htmlFor="search">Search Users</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="search"
                        placeholder="Search by name or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div>
                      <Label htmlFor="role-filter">Role</Label>
                      <Select value={roleFilter} onValueChange={setRoleFilter}>
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Roles</SelectItem>
                          <SelectItem value="admin">Administrator</SelectItem>
                          <SelectItem value="office">Office Staff</SelectItem>
                          <SelectItem value="aesthetician">Aesthetician</SelectItem>
                          <SelectItem value="consultant">Consultant</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="location-filter">Location</Label>
                      <Select value={locationFilter} onValueChange={setLocationFilter}>
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Locations</SelectItem>
                          {locations.map((location) => (
                            <SelectItem key={location.id} value={location.id}>
                              {location.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="status-filter">Status</Label>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Users Table */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Users ({filteredUsers.length})
                    </CardTitle>
                    <CardDescription>Manage user accounts, roles, and location assignments</CardDescription>
                  </div>
                  {filteredUsers.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAll}
                        className="flex items-center gap-2 bg-transparent"
                      >
                        {selectedUsers.length === filteredUsers.length ? (
                          <CheckSquare className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                        Select All
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredUsers.map((user) => (
                    <div
                      key={user.id}
                      className={`flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors ${
                        selectedUsers.includes(user.id) ? "bg-muted border-primary" : ""
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <Checkbox
                          checked={selectedUsers.includes(user.id)}
                          onCheckedChange={() => handleSelectUser(user.id)}
                        />

                        <Avatar className="h-10 w-10">
                          <AvatarImage src="/placeholder-user.jpg" />
                          <AvatarFallback className="bg-primary/10">
                            {user.full_name
                              ?.split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase() || user.email.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">
                              {user.full_name ||
                                `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
                                user.email.split("@")[0]}
                            </h3>
                            <Badge className={getRoleColor(user.role)}>{getRoleDisplayName(user.role)}</Badge>
                            {user.is_active ? (
                              <Badge
                                variant="default"
                                className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                              >
                                Active
                              </Badge>
                            ) : (
                              <Badge
                                variant="destructive"
                                className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                              >
                                Inactive
                              </Badge>
                            )}
                            {user.view_all_locations && <Badge variant="outline">All Locations</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            <span>
                              {user.view_all_locations
                                ? `All locations (${locations.length})`
                                : `${user.location_ids?.length || 0} locations`}
                            </span>
                            <Calendar className="h-3 w-3 ml-2" />
                            <span>Joined {new Date(user.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" disabled={deactivatingUserId === user.id}>
                              {deactivatingUserId === user.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <MoreHorizontal className="h-4 w-4" />
                              )}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleEditUser(user)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit User
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" />
                              View Activity
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={(e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                handleDeleteUser(user)
                              }}
                              disabled={!user.is_active || deactivatingUserId !== null}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              {user.is_active ? "Deactivate User" : "User Deactivated"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}

                  {filteredUsers.length === 0 && (
                    <div className="text-center py-8">
                      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2">No users found</h3>
                      <p className="text-muted-foreground mb-4">
                        {searchTerm || roleFilter !== "all" || locationFilter !== "all" || statusFilter !== "all"
                          ? "Try adjusting your filters to see more results."
                          : "Get started by creating your first user account."}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tester" className="space-y-6">
            <UserSystemTester locations={locations} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <CreateUserForm
            locations={locations}
            onSuccess={handleCreateSuccess}
            onCancel={() => setCreateDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {editingUser && (
            <EditUserForm
              user={editingUser}
              locations={locations}
              onSuccess={handleEditSuccess}
              onCancel={() => {
                setEditDialogOpen(false)
                setEditingUser(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}
