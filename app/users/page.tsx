"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Users,
  Shield,
  MapPin,
  Eye,
  EyeOff,
  AlertTriangle,
  RefreshCw,
  UserCheck,
  UserX,
} from "lucide-react"
import { EditUserForm } from "@/components/edit-user-form"
import { CreateUserForm } from "@/components/create-user-form"
import type { Location } from "@/lib/locations"

interface User {
  id: string
  email: string
  full_name: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  location_ids: string[]
  view_all_locations: boolean
  created_at: string
  updated_at: string
  deactivated_at?: string
  user_location_assignments?: Array<{
    id: string
    location_id: string
    assigned_at: string
    assigned_until?: string
    is_active: boolean
    locations: {
      id: string
      name: string
      slug: string
      city: string
      state: string
      is_active: boolean
    }
  }>
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showEditForm, setShowEditForm] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      console.log("🔄 [USERS] Loading users and locations...")

      // Load users
      const usersResponse = await fetch("/api/users")
      const usersData = await usersResponse.json()

      if (!usersResponse.ok) {
        throw new Error(usersData.error || "Failed to load users")
      }

      // Handle different response formats
      let usersArray: User[] = []
      if (Array.isArray(usersData)) {
        usersArray = usersData
      } else if (usersData && Array.isArray(usersData.users)) {
        usersArray = usersData.users
      } else if (usersData && typeof usersData === "object") {
        // If it's a single user object, wrap it in an array
        usersArray = [usersData]
      }

      console.log("✅ [USERS] Users loaded:", usersArray.length)
      setUsers(usersArray)

      // Load locations
      const locationsResponse = await fetch("/api/locations")
      const locationsData = await locationsResponse.json()

      if (locationsResponse.ok) {
        const locationsArray = Array.isArray(locationsData) ? locationsData : locationsData.locations || []
        console.log("✅ [USERS] Locations loaded:", locationsArray.length)
        setLocations(locationsArray)
      } else {
        console.warn("⚠️ [USERS] Failed to load locations:", locationsData.error)
        setLocations([])
      }
    } catch (err) {
      console.error("❌ [USERS] Error loading data:", err)
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleEditUser = (user: User) => {
    console.log("✏️ [USERS] Editing user:", user.email)
    setSelectedUser(user)
    setShowEditForm(true)
  }

  const handleDeleteUser = async (user: User) => {
    if (!confirm(`Are you sure you want to deactivate ${user.full_name || user.email}?`)) {
      return
    }

    try {
      console.log("🗑️ [USERS] Deactivating user:", user.email)

      const response = await fetch(`/api/users?id=${user.id}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to deactivate user")
      }

      console.log("✅ [USERS] User deactivated successfully")
      toast.success("User deactivated successfully")
      await loadData() // Reload the data
    } catch (err) {
      console.error("❌ [USERS] Error deactivating user:", err)
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      toast.error(errorMessage)
    }
  }

  const handleUserUpdated = async (updatedUser: User) => {
    console.log("🔄 [USERS] User updated:", updatedUser.email)

    // Reload data from server to get the latest user information with location assignments
    await loadData()

    setSelectedUser(null)
    setShowEditForm(false)
    toast.success("User updated successfully")
  }

  const handleUserCreated = (newUser: User) => {
    console.log("➕ [USERS] User created:", newUser.email)
    setUsers((prev) => [newUser, ...prev])
    setShowCreateForm(false)
    toast.success("User created successfully")
  }

  const filteredUsers = users.filter((user) => {
    const searchLower = searchTerm.toLowerCase()
    return (
      user.email.toLowerCase().includes(searchLower) ||
      user.full_name.toLowerCase().includes(searchLower) ||
      user.role.toLowerCase().includes(searchLower)
    )
  })

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "default"
      case "office":
        return "secondary"
      case "aesthetician":
        return "outline"
      case "consultant":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getLocationNames = (user: User): string => {
    if (user.view_all_locations || user.role === "admin") {
      return "All Locations"
    }

    if (!user.user_location_assignments || user.user_location_assignments.length === 0) {
      return "No locations assigned"
    }

    const activeAssignments = user.user_location_assignments.filter((assignment) => assignment.is_active)
    if (activeAssignments.length === 0) {
      return "No active locations"
    }

    if (activeAssignments.length === 1) {
      return `${activeAssignments[0].locations.name} (${activeAssignments[0].locations.city})`
    }

    return `${activeAssignments.length} locations`
  }

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-32" />
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-8 w-8" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">User Management</h1>
              <p className="text-muted-foreground">Manage user accounts and permissions</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={loadData} disabled={loading}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {/* Search and Stats */}
        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search users by name, email, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <UserCheck className="h-4 w-4" />
              <span>{users.filter((u) => u.is_active).length} Active</span>
            </div>
            <div className="flex items-center gap-1">
              <UserX className="h-4 w-4" />
              <span>{users.filter((u) => !u.is_active).length} Inactive</span>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>Users ({filteredUsers.length})</CardTitle>
            <CardDescription>All user accounts in the system</CardDescription>
          </CardHeader>
          <CardContent>
            {filteredUsers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No users found</h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm ? "No users match your search criteria." : "Get started by creating your first user."}
                </p>
                {!searchTerm && (
                  <Button onClick={() => setShowCreateForm(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First User
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Locations</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{user.full_name || "No name"}</div>
                            <div className="text-sm text-muted-foreground">{user.email}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getRoleBadgeVariant(user.role)} className="capitalize">
                            <Shield className="h-3 w-3 mr-1" />
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.is_active ? "default" : "destructive"}>
                            {user.is_active ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
                            {user.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            <span className="truncate max-w-48" title={getLocationNames(user)}>
                              {getLocationNames(user)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-muted-foreground">
                            {new Date(user.created_at).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEditUser(user)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            {user.is_active && (
                              <Button variant="ghost" size="sm" onClick={() => handleDeleteUser(user)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit User Form */}
      {selectedUser && (
        <EditUserForm
          user={selectedUser}
          locations={locations}
          open={showEditForm}
          onOpenChange={setShowEditForm}
          onSuccess={handleUserUpdated}
          onCancel={() => {
            setSelectedUser(null)
            setShowEditForm(false)
          }}
        />
      )}

      {/* Create User Form */}
      <CreateUserForm
        locations={locations}
        open={showCreateForm}
        onOpenChange={setShowCreateForm}
        onSuccess={handleUserCreated}
        onCancel={() => setShowCreateForm(false)}
      />
    </div>
  )
}
