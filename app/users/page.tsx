"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { toast } from "@/hooks/use-toast"
import { Users, Plus, Search, MapPin, Mail, Calendar, Edit, Trash2, UserCheck, UserX, Building2 } from "lucide-react"
import { CreateUserForm } from "@/components/create-user-form"
import { EditUserForm } from "@/components/edit-user-form"
import { UserActivityDialog } from "@/components/user-activity-dialog"
import { UserLocationStatsDialog } from "@/components/user-location-stats-dialog"
import { getAllUsers, deleteUser, type UserProfile } from "@/lib/user"
import { getLocations, type Location } from "@/lib/locations"

export default function UsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [locationFilter, setLocationFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showActivityDialog, setShowActivityDialog] = useState(false)
  const [showLocationStatsDialog, setShowLocationStatsDialog] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      console.log("🔄 UsersPage: Loading users and locations...")
      setLoading(true)

      const [usersResult, locationsResult] = await Promise.all([getAllUsers(), getLocations()])

      console.log("📊 UsersPage: Users result:", usersResult)
      console.log("📊 UsersPage: Locations result:", locationsResult)

      setUsers(usersResult)
      setLocations(locationsResult)
    } catch (error) {
      console.error("❌ UsersPage: Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load users and locations",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return

    try {
      console.log("🗑️ UsersPage: Deleting user:", userId)
      const result = await deleteUser(userId)

      if (result.success) {
        toast({
          title: "Success",
          description: "User deleted successfully",
        })
        loadData()
      } else {
        throw new Error(result.error || "Failed to delete user")
      }
    } catch (error) {
      console.error("❌ UsersPage: Error deleting user:", error)
      toast({
        title: "Error",
        description: "Failed to delete user",
        variant: "destructive",
      })
    }
  }

  const handleEditUser = (user: UserProfile) => {
    console.log("✏️ UsersPage: Editing user:", user)
    setSelectedUser(user)
    setShowEditDialog(true)
  }

  const handleViewActivity = (user: UserProfile) => {
    console.log("📊 UsersPage: Viewing activity for user:", user)
    setSelectedUser(user)
    setShowActivityDialog(true)
  }

  const handleViewLocationStats = (user: UserProfile) => {
    console.log("📍 UsersPage: Viewing location stats for user:", user)
    setSelectedUser(user)
    setShowLocationStatsDialog(true)
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.full_name?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesRole = roleFilter === "all" || user.role === roleFilter
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && user.is_active) ||
      (statusFilter === "inactive" && !user.is_active)

    const matchesLocation =
      locationFilter === "all" ||
      (user.location_ids && user.location_ids.includes(locationFilter)) ||
      user.current_location_id === locationFilter ||
      user.primary_location_id === locationFilter ||
      (user.view_all_locations && locationFilter !== "all")

    return matchesSearch && matchesRole && matchesStatus && matchesLocation
  })

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800"
      case "office":
        return "bg-blue-100 text-blue-800"
      case "aesthetician":
        return "bg-green-100 text-green-800"
      case "consultant":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getLocationNames = (user: UserProfile) => {
    if (user.view_all_locations) return "All Locations"

    const locationIds = user.location_ids || []
    if (locationIds.length === 0) {
      if (user.primary_location_id || user.current_location_id) {
        const locationId = user.primary_location_id || user.current_location_id
        const location = locations.find((loc) => loc.id === locationId)
        return location?.name || "Unknown location"
      }
      return "No locations"
    }

    const locationNames = locationIds.map((id) => locations.find((loc) => loc.id === id)?.name).filter(Boolean)

    return locationNames.length > 0 ? locationNames.join(", ") : "Unknown locations"
  }

  const getUserInitials = (user: UserProfile) => {
    const firstName = user.first_name || ""
    const lastName = user.last_name || ""
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
    }
    if (user.full_name) {
      const names = user.full_name.split(" ")
      return names.length > 1
        ? `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase()
        : names[0].charAt(0).toUpperCase()
    }
    return user.email.charAt(0).toUpperCase()
  }

  const getUserDisplayName = (user: UserProfile) => {
    if (user.full_name) return user.full_name
    if (user.first_name && user.last_name) return `${user.first_name} ${user.last_name}`
    if (user.first_name) return user.first_name
    return user.email.split("@")[0]
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading users...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600 mt-1">Manage users, roles, and location assignments</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
            </DialogHeader>
            <CreateUserForm
              locations={locations}
              onSuccess={() => {
                setShowCreateDialog(false)
                loadData()
              }}
              onCancel={() => setShowCreateDialog(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{users.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <UserCheck className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Users</p>
                <p className="text-2xl font-bold text-gray-900">{users.filter((u) => u.is_active).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <UserX className="h-8 w-8 text-red-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Inactive Users</p>
                <p className="text-2xl font-bold text-gray-900">{users.filter((u) => !u.is_active).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Building2 className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Locations</p>
                <p className="text-2xl font-bold text-gray-900">{locations.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search users by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="office">Office</SelectItem>
                <SelectItem value="aesthetician">Aesthetician</SelectItem>
                <SelectItem value="consultant">Consultant</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by location" />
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
        </CardContent>
      </Card>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUsers.map((user) => (
          <Card key={user.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <Avatar>
                    <AvatarFallback className="bg-blue-100 text-blue-600">{getUserInitials(user)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">{getUserDisplayName(user)}</CardTitle>
                    <CardDescription className="flex items-center">
                      <Mail className="h-3 w-3 mr-1" />
                      {user.email}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  <Badge className={getRoleBadgeColor(user.role)} variant="secondary">
                    {user.role}
                  </Badge>
                  <Badge
                    variant={user.is_active ? "default" : "secondary"}
                    className={user.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                  >
                    {user.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="h-3 w-3 mr-2" />
                  <span className="truncate">{getLocationNames(user)}</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="h-3 w-3 mr-2" />
                  <span>Joined {new Date(user.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="flex justify-between items-center mt-4 pt-4 border-t">
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm" onClick={() => handleEditUser(user)}>
                    <Edit className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleViewActivity(user)}>
                    <Users className="h-3 w-3 mr-1" />
                    Activity
                  </Button>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDeleteUser(user.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredUsers.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || roleFilter !== "all" || statusFilter !== "all" || locationFilter !== "all"
                ? "Try adjusting your filters to see more users."
                : "Get started by creating your first user."}
            </p>
            {!searchTerm && roleFilter === "all" && statusFilter === "all" && locationFilter === "all" && (
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First User
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit User Dialog */}
      {selectedUser && (
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
            </DialogHeader>
            <EditUserForm
              user={selectedUser}
              locations={locations}
              onSuccess={() => {
                setShowEditDialog(false)
                setSelectedUser(null)
                loadData()
              }}
              onCancel={() => {
                setShowEditDialog(false)
                setSelectedUser(null)
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* User Activity Dialog */}
      {selectedUser && (
        <UserActivityDialog user={selectedUser} open={showActivityDialog} onOpenChange={setShowActivityDialog} />
      )}

      {/* User Location Stats Dialog */}
      {selectedUser && (
        <UserLocationStatsDialog
          user={selectedUser}
          open={showLocationStatsDialog}
          onOpenChange={setShowLocationStatsDialog}
        />
      )}
    </div>
  )
}
