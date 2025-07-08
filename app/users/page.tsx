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
  getUsersWithLocations,
  getAllLocations,
  getUserDisplayName,
  type UserWithLocations,
  type Location,
} from "@/lib/user"
import { EditUserForm } from "@/components/edit-user-form"
import { CreateUserForm } from "@/components/create-user-form"
import { Users, Search, Plus, Edit, AlertTriangle, MapPin, Shield, UserCheck, UserX } from "lucide-react"

export default function UsersPage() {
  const [users, setUsers] = useState<UserWithLocations[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedUser, setSelectedUser] = useState<UserWithLocations | null>(null)
  const [showEditForm, setShowEditForm] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load users and locations
  const loadData = async () => {
    try {
      console.log("🔄 [DEBUG] Loading users and locations...")
      setLoading(true)
      setError(null)

      // Load both users and locations in parallel
      const [usersResult, locationsResult] = await Promise.all([getUsersWithLocations(), getAllLocations()])

      console.log("📥 [DEBUG] Users result:", usersResult)
      console.log("📥 [DEBUG] Locations result:", locationsResult)

      if (!usersResult.success) {
        throw new Error(usersResult.error || "Failed to load users")
      }

      if (!locationsResult.success) {
        throw new Error(locationsResult.error || "Failed to load locations")
      }

      setUsers(usersResult.users || [])
      setLocations(locationsResult.locations || [])

      console.log("✅ [DEBUG] Data loaded successfully")
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to load data"
      console.error("❌ [DEBUG] Failed to load data:", error)
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  // Filter users based on search term
  const filteredUsers = users.filter((user) => {
    const searchLower = searchTerm.toLowerCase()
    return (
      user.full_name?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower) ||
      user.role?.toLowerCase().includes(searchLower)
    )
  })

  // Handle edit user
  const handleEditUser = (user: UserWithLocations) => {
    console.log("🔍 [DEBUG] Edit user clicked:", user.email)
    setSelectedUser(user)
    setShowEditForm(true)
  }

  // Handle user update success
  const handleUserUpdateSuccess = (updatedUser: UserWithLocations) => {
    console.log("✅ [DEBUG] User update success:", updatedUser.email)

    // Update the user in the list
    setUsers((prevUsers) => prevUsers.map((user) => (user.id === updatedUser.id ? updatedUser : user)))

    // Close the edit form
    setShowEditForm(false)
    setSelectedUser(null)

    toast.success("User updated successfully")
  }

  // Handle user creation success
  const handleUserCreateSuccess = (newUser: UserWithLocations) => {
    console.log("✅ [DEBUG] User create success:", newUser.email)

    // Add the new user to the list
    setUsers((prevUsers) => [newUser, ...prevUsers])

    // Close the create form
    setShowCreateForm(false)

    toast.success("User created successfully")
  }

  // Handle form cancel
  const handleFormCancel = () => {
    setShowEditForm(false)
    setShowCreateForm(false)
    setSelectedUser(null)
  }

  // Get role badge variant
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

  // Get role display name
  const getRoleDisplayName = (role: string) => {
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
        return role
    }
  }

  // Get location names for a user
  const getUserLocationNames = (user: UserWithLocations) => {
    if (user.view_all_locations) {
      return "All Locations"
    }

    if (!user.location_ids || user.location_ids.length === 0) {
      return "No locations assigned"
    }

    const userLocations = locations.filter((loc) => user.location_ids?.includes(loc.id))
    return userLocations.map((loc) => loc.name).join(", ")
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-32 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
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
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <div className="font-medium mb-2">Failed to load users</div>
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={loadData} className="mt-3 bg-transparent">
              Try Again
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Users className="h-6 w-6 text-primary" />
            </div>
            Users
          </h1>
          <p className="text-muted-foreground mt-1">Manage user accounts and permissions</p>
        </div>
        <Button onClick={() => setShowCreateForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* Search and Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-2">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search users by name, email, or role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <UserCheck className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{users.filter((u) => u.is_active).length}</p>
                <p className="text-sm text-muted-foreground">Active Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <UserX className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-2xl font-bold">{users.filter((u) => !u.is_active).length}</p>
                <p className="text-sm text-muted-foreground">Inactive Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            All Users ({filteredUsers.length})
          </CardTitle>
          <CardDescription>Manage user accounts, roles, and location access</CardDescription>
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
                  Add User
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Locations</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium">{getUserDisplayName(user)}</div>
                          <div className="text-sm text-muted-foreground">{user.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getRoleBadgeVariant(user.role)} className="flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        {getRoleDisplayName(user.role)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.is_active ? (
                        <Badge variant="default" className="flex items-center gap-1">
                          <UserCheck className="h-3 w-3" />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="flex items-center gap-1">
                          <UserX className="h-3 w-3" />
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        <span className="text-muted-foreground">{getUserLocationNames(user)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditUser(user)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit User Form */}
      {showEditForm && selectedUser && (
        <EditUserForm
          user={selectedUser}
          locations={locations}
          open={showEditForm}
          onOpenChange={setShowEditForm}
          onSuccess={handleUserUpdateSuccess}
          onCancel={handleFormCancel}
        />
      )}

      {/* Create User Form */}
      {showCreateForm && (
        <CreateUserForm
          locations={locations}
          open={showCreateForm}
          onOpenChange={setShowCreateForm}
          onSuccess={handleUserCreateSuccess}
          onCancel={handleFormCancel}
        />
      )}
    </div>
  )
}
