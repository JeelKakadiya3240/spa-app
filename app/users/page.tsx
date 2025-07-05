"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import {
  Users,
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  UserX,
  UserCheck,
  Key,
  Calendar,
  MapPin,
  Activity,
  Download,
  Filter,
  BarChart3,
  ChevronDown,
  X,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { CreateUserForm } from "@/components/create-user-form"
import { EditUserForm } from "@/components/edit-user-form"
import { UserActivityDialog } from "@/components/user-activity-dialog"
import { BulkActionsDialog } from "@/components/bulk-actions-dialog"
import { UserLocationStatsDialog } from "@/components/user-location-stats-dialog"
import {
  getAllUsers,
  deleteUser,
  updateUserProfile,
  resetUserPassword,
  exportUserData,
  bulkAssignUsersToLocation,
} from "@/lib/admin"
import { getAllLocations } from "@/lib/locations"
import type { UserProfile } from "@/lib/user"

interface ExtendedUserProfile extends UserProfile {
  isActive: boolean
  lastSignIn: string | null
  emailConfirmed: boolean
  assignedLocations: any[]
  locationCount: number
  hasAllLocationAccess: boolean
}

export default function UsersPage() {
  const [users, setUsers] = useState<ExtendedUserProfile[]>([])
  const [filteredUsers, setFilteredUsers] = useState<ExtendedUserProfile[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedUser, setSelectedUser] = useState<ExtendedUserProfile | null>(null)
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showActivityDialog, setShowActivityDialog] = useState(false)
  const [showBulkDialog, setShowBulkDialog] = useState(false)
  const [showStatsDialog, setShowStatsDialog] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [filterLocation, setFilterLocation] = useState<string>("")
  const [filterRole, setFilterRole] = useState<string>("")
  const [filterStatus, setFilterStatus] = useState<string>("")
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    loadUsers()
    loadLocations()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [users, searchTerm, filterLocation, filterRole, filterStatus])

  const loadUsers = async () => {
    setLoading(true)
    try {
      console.log("Loading users...")
      const result = await getAllUsers()
      if (result.error) {
        console.error("Error loading users:", result.error)
        setMessage({ type: "error", text: result.error })
      } else {
        console.log("Users loaded successfully:", result.users?.length)
        setUsers(result.users || [])
      }
    } catch (error) {
      console.error("Unexpected error loading users:", error)
      setMessage({ type: "error", text: "Failed to load users" })
    } finally {
      setLoading(false)
    }
  }

  const loadLocations = async () => {
    try {
      const result = await getAllLocations()
      if (result.success) {
        setLocations(result.locations || [])
      }
    } catch (error) {
      console.error("Failed to load locations:", error)
    }
  }

  const applyFilters = () => {
    const filtered = users.filter((user) => {
      const matchesSearch =
        user.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.role.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesLocation = !filterLocation || user.assignedLocations.some((loc) => loc.id === filterLocation)

      const matchesRole = !filterRole || user.role === filterRole

      const matchesStatus =
        !filterStatus ||
        (filterStatus === "active" && user.isActive) ||
        (filterStatus === "inactive" && !user.isActive) ||
        (filterStatus === "unconfirmed" && !user.emailConfirmed)

      return matchesSearch && matchesLocation && matchesRole && matchesStatus
    })

    setFilteredUsers(filtered)
  }

  const handleUserCreated = () => {
    setShowCreateDialog(false)
    loadUsers()
    setMessage({ type: "success", text: "User created successfully" })
  }

  const handleUserUpdated = async () => {
    setShowEditDialog(false)
    setSelectedUser(null)
    setMessage({ type: "success", text: "User updated successfully" })

    // Add a small delay to ensure database changes are reflected
    setTimeout(() => {
      loadUsers()
    }, 500)
  }

  const handleToggleUserStatus = async (user: ExtendedUserProfile) => {
    setActionLoading(user.id)
    try {
      const result = await updateUserProfile({
        id: user.id,
        isActive: !user.isActive,
      })

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        loadUsers()
        setMessage({
          type: "success",
          text: `User ${user.isActive ? "deactivated" : "activated"} successfully`,
        })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to update user status" })
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeleteUser = async (user: ExtendedUserProfile) => {
    if (
      !confirm(`Are you sure you want to delete ${user.first_name} ${user.last_name}? This action cannot be undone.`)
    ) {
      return
    }

    setActionLoading(user.id)
    try {
      const result = await deleteUser(user.id)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        loadUsers()
        setMessage({ type: "success", text: "User deleted successfully" })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to delete user" })
    } finally {
      setActionLoading(null)
    }
  }

  const handleResetPassword = async (user: ExtendedUserProfile) => {
    const newPassword = prompt(`Enter new password for ${user.first_name} ${user.last_name}:`)
    if (!newPassword || newPassword.length < 6) {
      setMessage({ type: "error", text: "Password must be at least 6 characters long" })
      return
    }

    setActionLoading(user.id)
    try {
      const result = await resetUserPassword(user.id, newPassword)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        setMessage({ type: "success", text: "Password reset successfully" })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to reset password" })
    } finally {
      setActionLoading(null)
    }
  }

  const handleExportUsers = async () => {
    try {
      const result = await exportUserData(filterLocation || undefined)
      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        // Create and download CSV
        const csv = [
          ["ID", "Email", "First Name", "Last Name", "Role", "Locations", "Created At"].join(","),
          ...(result.data || []).map((user) =>
            [user.id, user.email, user.firstName, user.lastName, user.role, `"${user.locations}"`, user.createdAt].join(
              ",",
            ),
          ),
        ].join("\n")

        const blob = new Blob([csv], { type: "text/csv" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `users-export-${new Date().toISOString().split("T")[0]}.csv`
        a.click()
        URL.revokeObjectURL(url)

        setMessage({ type: "success", text: "Users exported successfully" })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to export users" })
    }
  }

  const handleBulkAction = async (action: string, data: any) => {
    try {
      if (action === "assign_location") {
        const result = await bulkAssignUsersToLocation(selectedUsers, data.locationId)
        if (result.error) {
          setMessage({ type: "error", text: result.error })
        } else {
          loadUsers()
          setSelectedUsers([])
          setMessage({ type: "success", text: `${selectedUsers.length} users assigned to location` })
        }
      }
    } catch (error) {
      setMessage({ type: "error", text: "Bulk action failed" })
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "destructive"
      case "office":
        return "default"
      case "aesthetician":
        return "secondary"
      case "consultant":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getStatusBadge = (user: ExtendedUserProfile) => {
    if (!user.isActive) {
      return <Badge variant="destructive">Inactive</Badge>
    }
    if (!user.emailConfirmed) {
      return <Badge variant="secondary">Pending</Badge>
    }
    return <Badge variant="default">Active</Badge>
  }

  const clearFilters = () => {
    setFilterLocation("")
    setFilterRole("")
    setFilterStatus("")
    setSearchTerm("")
  }

  const hasActiveFilters = filterLocation || filterRole || filterStatus || searchTerm

  return (
    <DashboardLayout currentPath="/users">
      <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">User Management</h1>
            <p className="text-sm sm:text-base text-gray-600">Manage system users, locations, and permissions</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button variant="outline" onClick={handleExportUsers} className="w-full sm:w-auto bg-transparent">
              <Download className="h-4 w-4 mr-2" />
              <span className="sm:inline">Export</span>
            </Button>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  <span className="sm:inline">Add User</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-md mx-auto">
                <DialogHeader>
                  <DialogTitle>Create New User</DialogTitle>
                  <DialogDescription>Add a new user to the JSO Spa system</DialogDescription>
                </DialogHeader>
                <CreateUserForm onSuccess={handleUserCreated} locations={locations} />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {message && (
          <Alert variant={message.type === "error" ? "destructive" : "default"} className="mx-1">
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="users" className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-2 h-auto">
            <TabsTrigger value="users" className="text-xs sm:text-sm py-2">
              All Users
            </TabsTrigger>
            <TabsTrigger value="analytics" className="text-xs sm:text-sm py-2">
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-4 sm:space-y-6">
            {/* Search and Filters */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Filter className="h-4 w-4 sm:h-5 sm:w-5" />
                    Search & Filters
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    className="sm:hidden w-full justify-between"
                  >
                    <span>Filters</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? "rotate-180" : ""}`} />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search users..."
                    className="pl-10 h-11"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {/* Filters */}
                <div
                  className={`grid gap-3 transition-all duration-200 ${showFilters || "hidden sm:grid"} sm:grid-cols-2 lg:grid-cols-4`}
                >
                  <select
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm h-11"
                    value={filterLocation}
                    onChange={(e) => setFilterLocation(e.target.value)}
                  >
                    <option value="">All Locations</option>
                    {locations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name}
                      </option>
                    ))}
                  </select>
                  <select
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm h-11"
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                  >
                    <option value="">All Roles</option>
                    <option value="admin">Admin</option>
                    <option value="office">Office</option>
                    <option value="aesthetician">Aesthetician</option>
                    <option value="consultant">Consultant</option>
                  </select>
                  <select
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm h-11"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="unconfirmed">Unconfirmed</option>
                  </select>
                  <Button
                    variant="outline"
                    onClick={clearFilters}
                    disabled={!hasActiveFilters}
                    className="h-11 bg-transparent"
                  >
                    {hasActiveFilters && <X className="h-4 w-4 mr-2" />}
                    Clear
                  </Button>
                </div>

                {/* Active Filters Display */}
                {hasActiveFilters && (
                  <div className="flex flex-wrap gap-2">
                    {searchTerm && (
                      <Badge variant="secondary" className="text-xs">
                        Search: {searchTerm}
                      </Badge>
                    )}
                    {filterLocation && (
                      <Badge variant="secondary" className="text-xs">
                        Location: {locations.find((l) => l.id === filterLocation)?.name}
                      </Badge>
                    )}
                    {filterRole && (
                      <Badge variant="secondary" className="text-xs">
                        Role: {filterRole}
                      </Badge>
                    )}
                    {filterStatus && (
                      <Badge variant="secondary" className="text-xs">
                        Status: {filterStatus}
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Card>
                <CardContent className="p-3 sm:p-4">
                  <div className="text-center">
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{users.length}</p>
                    <p className="text-xs sm:text-sm text-gray-600">Total Users</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 sm:p-4">
                  <div className="text-center">
                    <p className="text-xl sm:text-2xl font-bold text-green-600">
                      {users.filter((u) => u.isActive).length}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600">Active Users</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 sm:p-4">
                  <div className="text-center">
                    <p className="text-xl sm:text-2xl font-bold text-blue-600">
                      {users.filter((u) => u.assignedLocations.length > 0).length}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600">Assigned</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 sm:p-4">
                  <div className="text-center">
                    <p className="text-xl sm:text-2xl font-bold text-purple-600">
                      {users.filter((u) => u.assignedLocations.length > 1).length}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600">Multi-Location</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Bulk Actions */}
            {selectedUsers.length > 0 && (
              <Card>
                <CardContent className="p-3 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">{selectedUsers.length} selected</Badge>
                      <Button variant="outline" size="sm" onClick={() => setShowBulkDialog(true)}>
                        Bulk Actions
                      </Button>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedUsers([])}>
                      Clear Selection
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Users List */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                  Users ({filteredUsers.length})
                </CardTitle>
                <CardDescription className="text-sm">
                  Complete list of system users with location assignments
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 sm:p-6">
                {loading ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Loading users...</p>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No users found</p>
                    <p className="text-sm text-gray-400 mt-2">Try adjusting your search or filters</p>
                  </div>
                ) : (
                  <div className="space-y-0 sm:space-y-4">
                    {/* Desktop Table View */}
                    <div className="hidden lg:block">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="border-b">
                            <tr className="text-left">
                              <th className="pb-3 font-medium text-sm">
                                <input
                                  type="checkbox"
                                  checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedUsers(filteredUsers.map((u) => u.id))
                                    } else {
                                      setSelectedUsers([])
                                    }
                                  }}
                                  className="rounded"
                                />
                              </th>
                              <th className="pb-3 font-medium text-sm">User</th>
                              <th className="pb-3 font-medium text-sm">Role</th>
                              <th className="pb-3 font-medium text-sm">Status</th>
                              <th className="pb-3 font-medium text-sm">Locations</th>
                              <th className="pb-3 font-medium text-sm">Last Sign In</th>
                              <th className="pb-3 font-medium text-sm">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredUsers.map((user) => (
                              <tr key={user.id} className="border-b hover:bg-gray-50">
                                <td className="py-4">
                                  <input
                                    type="checkbox"
                                    checked={selectedUsers.includes(user.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedUsers([...selectedUsers, user.id])
                                      } else {
                                        setSelectedUsers(selectedUsers.filter((id) => id !== user.id))
                                      }
                                    }}
                                    className="rounded"
                                  />
                                </td>
                                <td className="py-4">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                      <span className="text-gray-600 font-medium text-sm">
                                        {user.first_name.charAt(0)}
                                        {user.last_name.charAt(0)}
                                      </span>
                                    </div>
                                    <div>
                                      <p className="font-medium">
                                        {user.first_name} {user.last_name}
                                      </p>
                                      <p className="text-sm text-gray-600">{user.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4">
                                  <Badge variant={getRoleBadgeVariant(user.role)}>
                                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                  </Badge>
                                </td>
                                <td className="py-4">
                                  <div className="flex flex-col gap-1">
                                    {getStatusBadge(user)}
                                    {user.hasAllLocationAccess && (
                                      <Badge variant="outline" className="text-blue-600 border-blue-600 text-xs">
                                        All Locations
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="py-4">
                                  <div className="text-sm">
                                    {user.hasAllLocationAccess ? (
                                      <span className="text-blue-600 font-medium">All Locations</span>
                                    ) : user.assignedLocations.length > 0 ? (
                                      <div className="space-y-1">
                                        {user.assignedLocations.slice(0, 2).map((loc) => (
                                          <div key={loc.id} className="text-xs">
                                            {loc.name}
                                          </div>
                                        ))}
                                        {user.assignedLocations.length > 2 && (
                                          <div className="text-xs text-gray-500">
                                            +{user.assignedLocations.length - 2} more
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-gray-500">None</span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-4">
                                  <div className="text-sm text-gray-600">
                                    {user.lastSignIn ? new Date(user.lastSignIn).toLocaleDateString() : "Never"}
                                  </div>
                                </td>
                                <td className="py-4">
                                  <div className="flex items-center space-x-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedUser(user)
                                        setShowActivityDialog(true)
                                      }}
                                    >
                                      <Activity className="h-4 w-4" />
                                    </Button>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          disabled={actionLoading === user.id}
                                          className="h-8 w-8 p-0"
                                        >
                                          <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                        <DropdownMenuItem
                                          onClick={() => {
                                            setSelectedUser(user)
                                            setShowEditDialog(true)
                                          }}
                                        >
                                          <Edit className="h-4 w-4 mr-2" />
                                          Edit User
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleResetPassword(user)}>
                                          <Key className="h-4 w-4 mr-2" />
                                          Reset Password
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => handleToggleUserStatus(user)}>
                                          {user.isActive ? (
                                            <>
                                              <UserX className="h-4 w-4 mr-2" />
                                              Deactivate
                                            </>
                                          ) : (
                                            <>
                                              <UserCheck className="h-4 w-4 mr-2" />
                                              Activate
                                            </>
                                          )}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                          onClick={() => handleDeleteUser(user)}
                                          className="text-red-600 focus:text-red-600"
                                        >
                                          <Trash2 className="h-4 w-4 mr-2" />
                                          Delete User
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Mobile Card View */}
                    <div className="lg:hidden space-y-3 p-3">
                      {filteredUsers.map((user) => (
                        <Card key={user.id} className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <input
                                type="checkbox"
                                checked={selectedUsers.includes(user.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedUsers([...selectedUsers, user.id])
                                  } else {
                                    setSelectedUsers(selectedUsers.filter((id) => id !== user.id))
                                  }
                                }}
                                className="rounded mt-1"
                              />
                              <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                <span className="text-gray-600 font-medium text-sm">
                                  {user.first_name.charAt(0)}
                                  {user.last_name.charAt(0)}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium text-sm">
                                  {user.first_name} {user.last_name}
                                </p>
                                <p className="text-xs text-gray-600">{user.email}</p>
                              </div>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={actionLoading === user.id}
                                  className="h-8 w-8 p-0"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedUser(user)
                                    setShowEditDialog(true)
                                  }}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit User
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleResetPassword(user)}>
                                  <Key className="h-4 w-4 mr-2" />
                                  Reset Password
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleToggleUserStatus(user)}>
                                  {user.isActive ? (
                                    <>
                                      <UserX className="h-4 w-4 mr-2" />
                                      Deactivate
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="h-4 w-4 mr-2" />
                                      Activate
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleDeleteUser(user)}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete User
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          <div className="space-y-2">
                            <div className="flex flex-wrap gap-2">
                              <Badge variant={getRoleBadgeVariant(user.role)} className="text-xs">
                                {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                              </Badge>
                              {getStatusBadge(user)}
                              {user.hasAllLocationAccess && (
                                <Badge variant="outline" className="text-blue-600 border-blue-600 text-xs">
                                  All Locations
                                </Badge>
                              )}
                              {!user.hasAllLocationAccess && user.locationCount > 1 && (
                                <Badge variant="outline" className="text-xs">
                                  {user.locationCount} locations
                                </Badge>
                              )}
                            </div>

                            <div className="text-xs text-gray-600 space-y-1">
                              <div className="flex items-center space-x-1">
                                <MapPin className="h-3 w-3" />
                                <span>
                                  {user.hasAllLocationAccess ? (
                                    <span className="text-blue-600 font-medium">All Locations Access</span>
                                  ) : user.assignedLocations.length > 0 ? (
                                    user.assignedLocations
                                      .slice(0, 2)
                                      .map((loc) => loc.name)
                                      .join(", ") +
                                    (user.assignedLocations.length > 2
                                      ? ` +${user.assignedLocations.length - 2} more`
                                      : "")
                                  ) : (
                                    <span className="text-gray-500">No locations assigned</span>
                                  )}
                                </span>
                              </div>
                              {user.lastSignIn && (
                                <div className="flex items-center space-x-1">
                                  <Calendar className="h-3 w-3" />
                                  <span>Last: {new Date(user.lastSignIn).toLocaleDateString()}</span>
                                </div>
                              )}
                            </div>

                            <div className="flex gap-2 pt-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(user)
                                  setShowActivityDialog(true)
                                }}
                                className="flex-1 text-xs"
                              >
                                <Activity className="h-3 w-3 mr-1" />
                                Activity
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(user)
                                  setShowStatsDialog(true)
                                }}
                                className="flex-1 text-xs"
                              >
                                <BarChart3 className="h-3 w-3 mr-1" />
                                Stats
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <Card>
              <CardHeader>
                <CardTitle>User Analytics</CardTitle>
                <CardDescription>Insights into user activity and location usage</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>Analytics dashboard coming soon</p>
                  <p className="text-sm">Track user activity, location usage, and performance metrics</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Dialogs */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="w-[95vw] max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>Update user information and permissions</DialogDescription>
            </DialogHeader>
            {selectedUser && <EditUserForm user={selectedUser} locations={locations} onSuccess={handleUserUpdated} />}
          </DialogContent>
        </Dialog>

        {selectedUser && (
          <>
            <UserActivityDialog open={showActivityDialog} onOpenChange={setShowActivityDialog} user={selectedUser} />
            <UserLocationStatsDialog open={showStatsDialog} onOpenChange={setShowStatsDialog} user={selectedUser} />
          </>
        )}

        <BulkActionsDialog
          open={showBulkDialog}
          onOpenChange={setShowBulkDialog}
          selectedUsers={selectedUsers}
          locations={locations}
          onAction={handleBulkAction}
        />
      </div>
    </DashboardLayout>
  )
}
