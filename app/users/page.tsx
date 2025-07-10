"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { DashboardLayout } from "@/components/dashboard-layout"
import CreateUserForm from "@/components/create-user-form"
import EditUserForm from "@/components/edit-user-form"
import UserSystemTester from "@/components/user-system-tester"
import { getCurrentUserWithProfile } from "@/lib/user"
import {
  Users,
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  MapPin,
  UserCheck,
  UserX,
  Filter,
  Download,
  Upload,
  Settings,
  AlertTriangle,
  Shield,
  Loader2,
  CheckCircle,
  AlertCircle,
  Calendar,
  Mail,
  Phone,
} from "lucide-react"
import { createClient } from "@/lib/supabase"

interface Location {
  id: string
  name: string
  city: string
  state: string
  is_active: boolean
}

interface User {
  id: string
  email: string
  first_name?: string
  last_name?: string
  full_name: string
  phone?: string
  role: string
  is_active: boolean
  view_all_locations?: boolean
  created_at: string
  updated_at: string
  deactivated_at?: string
  deactivated_by?: string
  user_location_assignments?: Array<{
    id: string
    location_id: string
    assigned_at: string
    assigned_until?: string
    is_active: boolean
    locations?: Location
  }>
}

const roleConfig = {
  admin: {
    label: "Administrator",
    icon: Shield,
    color: "bg-red-100 text-red-800",
    description: "Full system access",
  },
  office: {
    label: "Office Staff",
    icon: Users,
    color: "bg-blue-100 text-blue-800",
    description: "Administrative tasks",
  },
  aesthetician: {
    label: "Aesthetician",
    icon: UserCheck,
    color: "bg-green-100 text-green-800",
    description: "Treatment provider",
  },
  consultant: {
    label: "Consultant",
    icon: Users,
    color: "bg-purple-100 text-purple-800",
    description: "Sales & consultation",
  },
}

export default function UsersPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // Reactivation dialog state
  const [showReactivateDialog, setShowReactivateDialog] = useState(false)
  const [reactivatingUser, setReactivatingUser] = useState<User | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocationIds, setSelectedLocationIds] = useState<string[]>([])
  const [loadingLocations, setLoadingLocations] = useState(false)
  const [reactivating, setReactivating] = useState(false)

  useEffect(() => {
    async function checkAccess() {
      try {
        const result = await getCurrentUserWithProfile()
        if (result.success && result.profile) {
          setCurrentUser(result.profile)

          // Only admin users can access this page
          if (result.profile.role !== "admin") {
            setLoading(false)
            return
          }

          // If admin, fetch users
          await fetchUsers()
        } else {
          router.push("/login")
        }
      } catch (error) {
        console.error("Error checking access:", error)
        router.push("/login")
      } finally {
        setLoading(false)
      }
    }

    checkAccess()
  }, [router])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError("")

      // Get the current session for authorization
      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        setError("Authentication required")
        router.push("/login")
        return
      }

      const response = await fetch("/api/users", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP ${response.status}: ${errorText}`)
      }

      const data = await response.json()

      // Handle the response - it should be an array of users
      if (Array.isArray(data)) {
        setUsers(data)
        console.log("✅ Users loaded:", data.length)
      } else {
        console.error("❌ Unexpected data format:", data)
        throw new Error("Unexpected response format")
      }
    } catch (error) {
      console.error("❌ Error fetching users:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch users")
    } finally {
      setLoading(false)
    }
  }

  const fetchLocations = async () => {
    try {
      setLoadingLocations(true)
      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        setError("Authentication required")
        return
      }

      const response = await fetch("/api/locations", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setLocations(data.filter((loc: Location) => loc.is_active))
      } else {
        console.error("Failed to fetch locations")
        setError("Failed to load locations")
      }
    } catch (error) {
      console.error("Error fetching locations:", error)
      setError("Failed to load locations")
    } finally {
      setLoadingLocations(false)
    }
  }

  // Filter users based on search term, role, and status
  useEffect(() => {
    let filtered = users

    if (searchTerm) {
      filtered = filtered.filter(
        (user) =>
          user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.role.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (roleFilter !== "all") {
      filtered = filtered.filter((user) => user.role === roleFilter)
    }

    if (statusFilter !== "all") {
      if (statusFilter === "active") {
        filtered = filtered.filter((user) => user.is_active)
      } else if (statusFilter === "inactive") {
        filtered = filtered.filter((user) => !user.is_active)
      }
    }

    setFilteredUsers(filtered)
  }, [users, searchTerm, roleFilter, statusFilter])

  const handleCreateUser = (newUser: User) => {
    setUsers((prev) => [newUser, ...prev])
    setShowCreateDialog(false)
    setSuccess(`User ${newUser.full_name} created successfully`)
    setTimeout(() => setSuccess(""), 5000)
  }

  const handleUpdateUser = (updatedUser: User) => {
    setUsers((prev) => prev.map((user) => (user.id === updatedUser.id ? updatedUser : user)))
    setEditingUser(null)
    setSuccess(`User ${updatedUser.full_name} updated successfully`)
    setTimeout(() => setSuccess(""), 5000)
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to deactivate this user?")) return

    try {
      // Get the current session for authorization
      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        setError("Authentication required")
        return
      }

      const response = await fetch(`/api/users?id=${userId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (response.ok) {
        await fetchUsers() // Refresh the list
        setSuccess("User deactivated successfully")
        setTimeout(() => setSuccess(""), 5000)
      } else {
        const data = await response.json()
        setError(data.error || "Failed to deactivate user")
      }
    } catch (error) {
      console.error("Error deactivating user:", error)
      setError("Failed to deactivate user")
    }
  }

  const handleReactivateUser = async (user: User) => {
    // Only admin users can reactivate
    if (!currentUser || currentUser.role !== "admin") {
      setError("Admin access required")
      return
    }

    // For admin users, reactivate directly without location selection
    if (user.role === "admin") {
      if (!confirm("Are you sure you want to reactivate this admin user?")) return

      try {
        const supabase = createClient()
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError || !session?.access_token) {
          setError("Authentication required")
          return
        }

        const response = await fetch("/api/users/reactivate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ userId: user.id }),
        })

        if (response.ok) {
          await fetchUsers()
          setSuccess(`Admin user ${user.full_name} reactivated successfully`)
          setTimeout(() => setSuccess(""), 5000)
        } else {
          const data = await response.json()
          setError(data.error || "Failed to reactivate user")
        }
      } catch (error) {
        console.error("Error reactivating admin user:", error)
        setError("Failed to reactivate user")
      }
      return
    }

    // For non-admin users, show location selection dialog
    setReactivatingUser(user)
    setSelectedLocationIds([])
    setShowReactivateDialog(true)
    await fetchLocations()
  }

  const handleConfirmReactivation = async () => {
    if (!reactivatingUser) return

    // Validate location selection for non-admin users
    if (reactivatingUser.role !== "admin" && selectedLocationIds.length === 0) {
      setError("Please select at least one location for this user")
      return
    }

    try {
      setReactivating(true)
      setError("")

      const supabase = createClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError || !session?.access_token) {
        setError("Authentication required")
        return
      }

      const response = await fetch("/api/users/reactivate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId: reactivatingUser.id,
          locationIds: selectedLocationIds,
        }),
      })

      if (response.ok) {
        await fetchUsers()
        setSuccess(
          `User ${reactivatingUser.full_name} reactivated successfully with ${selectedLocationIds.length} location(s)`,
        )
        setTimeout(() => setSuccess(""), 5000)
        setShowReactivateDialog(false)
        setReactivatingUser(null)
        setSelectedLocationIds([])
      } else {
        const data = await response.json()
        setError(data.error || "Failed to reactivate user")
      }
    } catch (error) {
      console.error("Error reactivating user:", error)
      setError("Failed to reactivate user")
    } finally {
      setReactivating(false)
    }
  }

  const handleLocationChange = (locationId: string, checked: boolean) => {
    setSelectedLocationIds((prev) => (checked ? [...prev, locationId] : prev.filter((id) => id !== locationId)))
  }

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

  const getRoleConfig = (role: string) => {
    return (
      roleConfig[role as keyof typeof roleConfig] || {
        label: role.charAt(0).toUpperCase() + role.slice(1),
        icon: Users,
        color: "bg-gray-100 text-gray-800",
        description: "Unknown role",
      }
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const getUserLocationSummary = (user: User) => {
    if (user.view_all_locations || user.role === "admin") {
      return "All Locations"
    }

    const assignmentCount = user.user_location_assignments?.length || 0
    if (assignmentCount === 0) {
      return "No locations"
    }

    return `${assignmentCount} location${assignmentCount > 1 ? "s" : ""}`
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto" />
            <p className="mt-2 text-sm text-muted-foreground">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Show access denied for non-admin users
  if (!currentUser || currentUser.role !== "admin") {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
                <Shield className="h-6 w-6 text-red-600" />
              </div>
              <CardTitle className="text-xl font-semibold text-gray-900">Access Denied</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <div className="flex items-center justify-center gap-2 mb-4">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <p className="text-gray-600">Administrator access required</p>
              </div>
              <p className="text-sm text-gray-500 mb-4">
                You don't have permission to access user management. Only administrators can manage users.
              </p>
              <Button onClick={() => router.push("/dashboard")}>Return to Dashboard</Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  const UserRow = ({ user }: { user: User }) => {
    const roleInfo = getRoleConfig(user.role)
    const RoleIcon = roleInfo.icon

    return (
      <TableRow key={user.id} className={!user.is_active ? "opacity-60" : ""}>
        <TableCell>
          <input
            type="checkbox"
            checked={selectedUsers.includes(user.id)}
            onChange={() => handleSelectUser(user.id)}
            className="rounded border-gray-300"
          />
        </TableCell>
        <TableCell>
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              {user.is_active ? (
                <UserCheck className="h-5 w-5 text-green-500" />
              ) : (
                <UserX className="h-5 w-5 text-red-500" />
              )}
            </div>
            <div>
              <div className="font-medium">{user.full_name}</div>
              <div className="text-sm text-gray-500 flex items-center">
                <Mail className="h-3 w-3 mr-1" />
                {user.email}
              </div>
              {user.phone && (
                <div className="text-sm text-gray-500 flex items-center mt-1">
                  <Phone className="h-3 w-3 mr-1" />
                  {user.phone}
                </div>
              )}
            </div>
          </div>
        </TableCell>
        <TableCell>
          <div className="flex items-center space-x-2">
            <RoleIcon className="h-4 w-4" />
            <Badge className={roleInfo.color}>{roleInfo.label}</Badge>
          </div>
          <div className="text-xs text-gray-500 mt-1">{roleInfo.description}</div>
        </TableCell>
        <TableCell>
          <div className="flex flex-col space-y-1">
            <span className="text-sm font-medium">{getUserLocationSummary(user)}</span>
            {user.user_location_assignments && user.user_location_assignments.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {user.user_location_assignments.slice(0, 2).map((assignment) => (
                  <Badge key={assignment.id} variant="outline" className="text-xs">
                    <MapPin className="h-3 w-3 mr-1" />
                    {assignment.locations?.name || "Unknown"}
                  </Badge>
                ))}
                {user.user_location_assignments.length > 2 && (
                  <Badge variant="outline" className="text-xs">
                    +{user.user_location_assignments.length - 2} more
                  </Badge>
                )}
              </div>
            )}
          </div>
        </TableCell>
        <TableCell>
          <div className="text-sm text-gray-500 flex items-center">
            <Calendar className="h-3 w-3 mr-1" />
            {formatDate(user.created_at)}
          </div>
        </TableCell>
        <TableCell>
          <div className="flex flex-col space-y-1">
            <Badge variant={user.is_active ? "default" : "secondary"}>{user.is_active ? "Active" : "Inactive"}</Badge>
            {user.deactivated_at && (
              <span className="text-xs text-gray-500">Deactivated {formatDate(user.deactivated_at)}</span>
            )}
          </div>
        </TableCell>
        <TableCell>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setEditingUser(user)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit User
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleDeleteUser(user.id)}
                className="text-red-600"
                disabled={!user.is_active}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Deactivate User
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleReactivateUser(user)}
                className="text-green-600"
                disabled={user.is_active}
              >
                <UserCheck className="mr-2 h-4 w-4" />
                Reactivate User
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>
    )
  }

  // Calculate role statistics
  const roleStats = users.reduce(
    (acc, user) => {
      if (user.is_active) {
        acc[user.role] = (acc[user.role] || 0) + 1
      }
      return acc
    },
    {} as Record<string, number>,
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">User Management</h1>
            <p className="text-gray-600">Manage users, roles, and location assignments</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New User</DialogTitle>
              </DialogHeader>
              <CreateUserForm onSuccess={handleCreateUser} onCancel={() => setShowCreateDialog(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.length}</div>
              <p className="text-xs text-muted-foreground">
                {users.filter((u) => u.is_active).length} active, {users.filter((u) => !u.is_active).length} inactive
              </p>
            </CardContent>
          </Card>

          {Object.entries(roleConfig).map(([roleKey, config]) => {
            const count = roleStats[roleKey] || 0
            const Icon = config.icon
            return (
              <Card key={roleKey}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{config.label}s</CardTitle>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{count}</div>
                  <p className="text-xs text-muted-foreground">{config.description}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Filters and Search */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Filter className="h-5 w-5" />
              <span>Filters</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="search"
                    placeholder="Search by name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="role-filter">Role</Label>
                <select
                  id="role-filter"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="consultant">Consultant</option>
                  <option value="aesthetician">Aesthetician</option>
                  <option value="office">Office Staff</option>
                </select>
              </div>
              <div>
                <Label htmlFor="status-filter">Status</Label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("")
                    setRoleFilter("all")
                    setStatusFilter("all")
                  }}
                  className="w-full"
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>Users ({filteredUsers.length})</span>
              </CardTitle>
              <div className="flex items-center space-x-2">
                {selectedUsers.length > 0 && (
                  <Button variant="outline" size="sm">
                    <Settings className="h-4 w-4 mr-2" />
                    Bulk Actions ({selectedUsers.length})
                  </Button>
                )}
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
                <Button variant="outline" size="sm">
                  <Upload className="h-4 w-4 mr-2" />
                  Import
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span className="ml-2">Loading users...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchTerm ? "Try adjusting your search terms." : "Get started by creating a new user."}
                </p>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <input
                          type="checkbox"
                          checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                          onChange={handleSelectAll}
                          className="rounded border-gray-300"
                        />
                      </TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Locations</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[70px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <UserRow key={user.id} user={user} />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* System Tester */}
        <Card>
          <CardHeader>
            <CardTitle>System Tester</CardTitle>
          </CardHeader>
          <CardContent>
            <UserSystemTester />
          </CardContent>
        </Card>

        {/* Edit User Dialog */}
        {editingUser && (
          <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit User</DialogTitle>
                <DialogDescription>Update user information and permissions.</DialogDescription>
              </DialogHeader>
              <EditUserForm user={editingUser} onSuccess={handleUpdateUser} onCancel={() => setEditingUser(null)} />
            </DialogContent>
          </Dialog>
        )}

        {/* Reactivate User Dialog with Location Selection */}
        <Dialog open={showReactivateDialog} onOpenChange={setShowReactivateDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <UserCheck className="h-5 w-5 text-green-600" />
                <span>Reactivate User</span>
              </DialogTitle>
              <DialogDescription>
                {reactivatingUser && (
                  <>
                    Reactivating <strong>{reactivatingUser.full_name}</strong> ({reactivatingUser.email})
                    {reactivatingUser.role !== "admin" && (
                      <span className="block mt-2 text-sm">
                        Please select the locations this user should have access to.
                      </span>
                    )}
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {reactivatingUser?.role === "admin" ? (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Shield className="h-5 w-5 text-red-600" />
                    <div>
                      <h4 className="font-medium text-red-900">Administrator Access</h4>
                      <p className="text-sm text-red-700">
                        This user will be reactivated with full administrator privileges and access to all locations.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <Label>Location Assignments *</Label>
                  {loadingLocations ? (
                    <div className="flex items-center space-x-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm text-gray-600">Loading locations...</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto border rounded-md p-3">
                      {locations.length === 0 ? (
                        <p className="text-sm text-gray-500 col-span-full">No active locations available</p>
                      ) : (
                        locations.map((location) => (
                          <div key={location.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`location-${location.id}`}
                              checked={selectedLocationIds.includes(location.id)}
                              onCheckedChange={(checked) => handleLocationChange(location.id, checked as boolean)}
                              disabled={reactivating}
                            />
                            <Label htmlFor={`location-${location.id}`} className="text-sm font-normal cursor-pointer">
                              {location.name} ({location.city}, {location.state})
                            </Label>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  <p className="text-xs text-gray-500">
                    Select the locations this user should have access to after reactivation
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowReactivateDialog(false)
                    setReactivatingUser(null)
                    setSelectedLocationIds([])
                    setError("")
                  }}
                  disabled={reactivating}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmReactivation}
                  disabled={reactivating || (reactivatingUser?.role !== "admin" && selectedLocationIds.length === 0)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {reactivating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Reactivating...
                    </>
                  ) : (
                    <>
                      <UserCheck className="mr-2 h-4 w-4" />
                      Reactivate User
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
