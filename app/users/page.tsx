"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import {
  Users,
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Eye,
  Trash2,
  UserCheck,
  UserX,
  MapPin,
  Calendar,
  Loader2,
} from "lucide-react"
import { getUsersWithLocations, deleteUser, type UserWithLocations } from "@/lib/user"
import { CreateUserForm } from "@/components/create-user-form"
import { EditUserForm } from "@/components/edit-user-form"
import { UserSystemTester } from "@/components/user-system-tester"

export default function UsersPage() {
  const [users, setUsers] = useState<UserWithLocations[]>([])
  const [filteredUsers, setFilteredUsers] = useState<UserWithLocations[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [locationFilter, setLocationFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingUser, setEditingUser] = useState<UserWithLocations | null>(null)
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<UserWithLocations | null>(null)
  const [deactivatingUserId, setDeactivatingUserId] = useState<string | null>(null)

  // Stats
  const totalUsers = users.length
  const activeUsers = users.filter((user) => user.is_active).length
  const administrators = users.filter((user) => user.role === "admin").length
  const staffMembers = users.filter((user) => user.role !== "admin").length

  // Load users
  const loadUsers = async () => {
    console.log("🔄 [DEBUG] Loading users...")
    setLoading(true)
    try {
      const result = await getUsersWithLocations()
      console.log("📥 [DEBUG] Users loaded:", result)

      if (result.success && result.users) {
        setUsers(result.users)
        setFilteredUsers(result.users)
      } else {
        console.error("❌ [DEBUG] Failed to load users:", result.error)
        toast.error(result.error || "Failed to load users")
      }
    } catch (error) {
      console.error("❌ [DEBUG] Error loading users:", error)
      toast.error("Failed to load users")
    } finally {
      setLoading(false)
    }
  }

  // Filter users
  useEffect(() => {
    let filtered = users

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (user) =>
          user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Role filter
    if (roleFilter !== "all") {
      filtered = filtered.filter((user) => user.role === roleFilter)
    }

    // Status filter
    if (statusFilter !== "all") {
      if (statusFilter === "active") {
        filtered = filtered.filter((user) => user.is_active)
      } else if (statusFilter === "inactive") {
        filtered = filtered.filter((user) => !user.is_active)
      }
    }

    // Location filter
    if (locationFilter !== "all") {
      filtered = filtered.filter(
        (user) => user.view_all_locations || (user.location_ids && user.location_ids.includes(locationFilter)),
      )
    }

    setFilteredUsers(filtered)
  }, [users, searchTerm, roleFilter, locationFilter, statusFilter])

  // Load users on mount
  useEffect(() => {
    loadUsers()
  }, [])

  // Handle user deletion/deactivation
  const handleDeleteUser = async (user: UserWithLocations) => {
    if (!user.is_active) {
      toast.error("User is already inactive")
      return
    }

    console.log("🔄 [DEBUG] Starting user deactivation process...")
    setDeactivatingUserId(user.id)

    try {
      const result = await deleteUser(user.id)
      console.log("📡 [DEBUG] Delete user result:", result)

      if (result.success) {
        toast.success("User deactivated successfully")
        // Update the user in the local state
        setUsers((prevUsers) => prevUsers.map((u) => (u.id === user.id ? { ...u, is_active: false } : u)))
      } else {
        console.error("❌ [DEBUG] Delete user failed:", result.error)
        toast.error(result.error || "Failed to deactivate user")
      }
    } catch (error) {
      console.error("❌ [DEBUG] Delete user error:", error)
      toast.error("Failed to deactivate user")
    } finally {
      setDeactivatingUserId(null)
      setDeleteConfirmUser(null)
    }
  }

  // Handle bulk actions
  const handleBulkAction = async (action: string) => {
    if (selectedUsers.length === 0) {
      toast.error("No users selected")
      return
    }

    if (action === "deactivate") {
      // Deactivate selected users
      for (const userId of selectedUsers) {
        const user = users.find((u) => u.id === userId)
        if (user && user.is_active) {
          await handleDeleteUser(user)
        }
      }
      setSelectedUsers([])
    }
  }

  // Get unique locations for filter
  const uniqueLocations = Array.from(new Set(users.flatMap((user) => user.location_ids || [])))

  // Get role display name
  const getRoleDisplayName = (role: string) => {
    const roleMap = {
      admin: "Administrator",
      office: "Office Staff",
      aesthetician: "Aesthetician",
      consultant: "Consultant",
    }
    return roleMap[role as keyof typeof roleMap] || role
  }

  // Get user display name
  const getUserDisplayName = (user: UserWithLocations) => {
    if (!user.is_active) {
      return `Former Staff (${user.full_name || user.email.split("@")[0]})`
    }
    return user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email.split("@")[0]
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Users className="h-8 w-8" />
            Users
          </h1>
          <p className="text-muted-foreground">Manage user accounts and permissions across all locations</p>
        </div>
        <Button onClick={() => setShowCreateForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="users" className="space-y-4">
        <TabsList>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="system-tester" className="flex items-center gap-2">
            <UserCheck className="h-4 w-4" />
            System Tester
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalUsers}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeUsers}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Administrators</CardTitle>
                <UserX className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{administrators}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Staff Members</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{staffMembers}</div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Search Users</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name or email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="admin">Administrator</SelectItem>
                      <SelectItem value="office">Office Staff</SelectItem>
                      <SelectItem value="aesthetician">Aesthetician</SelectItem>
                      <SelectItem value="consultant">Consultant</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={locationFilter} onValueChange={setLocationFilter}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Locations</SelectItem>
                      {uniqueLocations.map((locationId) => (
                        <SelectItem key={locationId} value={locationId}>
                          Location {locationId.slice(0, 8)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Users Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Users ({filteredUsers.length})
                </CardTitle>
                <CardDescription>Manage user accounts, roles, and location assignments</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedUsers(filteredUsers.map((user) => user.id))
                    } else {
                      setSelectedUsers([])
                    }
                  }}
                />
                <span className="text-sm text-muted-foreground">Select All</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Locations</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedUsers.includes(user.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedUsers([...selectedUsers, user.id])
                              } else {
                                setSelectedUsers(selectedUsers.filter((id) => id !== user.id))
                              }
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium">
                                {getUserDisplayName(user).charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium">{getUserDisplayName(user)}</div>
                              <div className="text-sm text-muted-foreground">{user.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                            {getRoleDisplayName(user.role)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={user.is_active ? "default" : "destructive"}
                            className={
                              user.is_active
                                ? "bg-green-100 text-green-800 hover:bg-green-200"
                                : "bg-red-100 text-red-800 hover:bg-red-200"
                            }
                          >
                            {user.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {user.view_all_locations ? (
                              <Badge variant="outline" className="text-xs">
                                All Locations
                              </Badge>
                            ) : (
                              <span>{user.location_ids?.length || 0} locations</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {new Date(user.created_at).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0" disabled={deactivatingUserId === user.id}>
                                {deactivatingUserId === user.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <MoreHorizontal className="h-4 w-4" />
                                )}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  setEditingUser(user)
                                }}
                                disabled={deactivatingUserId === user.id}
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit User
                              </DropdownMenuItem>
                              <DropdownMenuItem disabled>
                                <Eye className="mr-2 h-4 w-4" />
                                View Activity
                              </DropdownMenuItem>
                              {user.is_active && (
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    setDeleteConfirmUser(user)
                                  }}
                                  className="text-destructive"
                                  disabled={deactivatingUserId === user.id}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Deactivate User
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {filteredUsers.length === 0 && (
                <div className="text-center py-8">
                  <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-2 text-sm font-semibold">No users found</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Try adjusting your search or filter criteria.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bulk Actions */}
          {selectedUsers.length > 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {selectedUsers.length} user{selectedUsers.length !== 1 ? "s" : ""} selected
                  </span>
                  <div className="flex gap-2">
                    <Button variant="destructive" size="sm" onClick={() => handleBulkAction("deactivate")}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Deactivate Selected
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="system-tester">
          <UserSystemTester />
        </TabsContent>
      </Tabs>

      {/* Create User Dialog */}
      {showCreateForm && (
        <CreateUserForm
          open={showCreateForm}
          onOpenChange={setShowCreateForm}
          onSuccess={() => {
            setShowCreateForm(false)
            loadUsers()
          }}
        />
      )}

      {/* Edit User Dialog */}
      {editingUser && (
        <EditUserForm
          user={editingUser}
          open={!!editingUser}
          onOpenChange={(open) => !open && setEditingUser(null)}
          onSuccess={() => {
            setEditingUser(null)
            loadUsers()
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmUser} onOpenChange={() => setDeleteConfirmUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate User Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate{" "}
              <strong>{deleteConfirmUser?.full_name || deleteConfirmUser?.email}</strong>? This will:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Prevent them from logging in</li>
                <li>End all their location assignments</li>
                <li>Preserve their data for historical records</li>
              </ul>
              This action can be reversed by editing the user later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirmUser && handleDeleteUser(deleteConfirmUser)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Deactivate User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
