"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Plus, X, Loader2, RefreshCw, Search, MapPin, UserCheck, UserX, Building2 } from "lucide-react"
import {
  getAllUsersWithAssignments,
  assignUserToLocation,
  removeUserFromLocation,
  type Location,
  type UserWithAssignments,
} from "@/lib/locations"

interface ExtendedLocation extends Location {
  staff_count: number
}

interface ComprehensiveStaffDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentLocation?: ExtendedLocation
  onUpdate: () => void
}

export function ComprehensiveStaffDialog({
  open,
  onOpenChange,
  currentLocation,
  onUpdate,
}: ComprehensiveStaffDialogProps) {
  const [users, setUsers] = useState<UserWithAssignments[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [filteredUsers, setFilteredUsers] = useState<UserWithAssignments[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [locationFilter, setLocationFilter] = useState<string>("all")
  const [selectedUserId, setSelectedUserId] = useState("")
  const [selectedLocationId, setSelectedLocationId] = useState("")
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null)
  const [activeTab, setActiveTab] = useState("overview")

  useEffect(() => {
    if (open) {
      loadData()
      if (currentLocation) {
        setSelectedLocationId(currentLocation.id)
      }
    } else {
      // Reset state when dialog closes
      setUsers([])
      setLocations([])
      setFilteredUsers([])
      setSearchTerm("")
      setRoleFilter("all")
      setStatusFilter("all")
      setLocationFilter("all")
      setSelectedUserId("")
      setSelectedLocationId("")
      setMessage(null)
      setActiveTab("overview")
    }
  }, [open])

  useEffect(() => {
    filterUsers()
  }, [users, searchTerm, roleFilter, statusFilter, locationFilter])

  const loadData = async () => {
    setInitialLoading(true)
    setMessage(null)

    try {
      console.log("Loading comprehensive staff data...")
      const result = await getAllUsersWithAssignments()

      if (result.error) {
        console.error("Load data error:", result.error)
        setMessage({ type: "error", text: `Failed to load data: ${result.error}` })
        setUsers([])
        setLocations([])
      } else {
        console.log("Data loaded successfully:", result)
        setUsers(result.users || [])
        setLocations(result.locations || [])
        setMessage({
          type: "info",
          text: `Loaded ${result.users?.length || 0} users across ${result.locations?.length || 0} locations`,
        })
      }
    } catch (error) {
      console.error("Load data exception:", error)
      setMessage({ type: "error", text: "Failed to load data" })
      setUsers([])
      setLocations([])
    } finally {
      setInitialLoading(false)
    }
  }

  const filterUsers = () => {
    let filtered = [...users]

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (user) =>
          user.first_name.toLowerCase().includes(term) ||
          user.last_name.toLowerCase().includes(term) ||
          user.email.toLowerCase().includes(term) ||
          user.role.toLowerCase().includes(term),
      )
    }

    // Role filter
    if (roleFilter !== "all") {
      filtered = filtered.filter((user) => user.role === roleFilter)
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((user) => user.assignment_status === statusFilter)
    }

    // Location filter
    if (locationFilter !== "all") {
      if (locationFilter === "unassigned") {
        filtered = filtered.filter((user) => user.assignment_status === "unassigned")
      } else {
        filtered = filtered.filter((user) =>
          user.assignments.some((assignment) => assignment.location_id === locationFilter),
        )
      }
    }

    setFilteredUsers(filtered)
  }

  const handleAssignUser = async () => {
    if (!selectedUserId || !selectedLocationId) return

    setLoading(true)
    setMessage(null)

    try {
      console.log("Assigning user:", selectedUserId, "to location:", selectedLocationId)
      const result = await assignUserToLocation(selectedUserId, selectedLocationId)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        setMessage({ type: "success", text: "User assigned successfully" })
        setSelectedUserId("")
        await loadData()
        onUpdate()
      }
    } catch (error) {
      console.error("Assign user exception:", error)
      setMessage({ type: "error", text: "Failed to assign user" })
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveUser = async (userId: string, locationId: string, userName: string, locationName: string) => {
    if (!confirm(`Are you sure you want to remove ${userName} from ${locationName}?`)) {
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      console.log("Removing user:", userId, "from location:", locationId)
      const result = await removeUserFromLocation(userId, locationId)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        setMessage({ type: "success", text: "User removed successfully" })
        await loadData()
        onUpdate()
      }
    } catch (error) {
      console.error("Remove user exception:", error)
      setMessage({ type: "error", text: "Failed to remove user" })
    } finally {
      setLoading(false)
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role?.toLowerCase()) {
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

  const formatRoleName = (role: string) => {
    return role?.charAt(0).toUpperCase() + role?.slice(1).toLowerCase() || "Unknown"
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase()
  }

  const getStatusBadge = (user: UserWithAssignments) => {
    if (user.assignment_status === "assigned") {
      return (
        <Badge variant="default" className="bg-green-100 text-green-800">
          <UserCheck className="h-3 w-3 mr-1" />
          Assigned
        </Badge>
      )
    } else {
      return (
        <Badge variant="secondary" className="bg-gray-100 text-gray-800">
          <UserX className="h-3 w-3 mr-1" />
          Unassigned
        </Badge>
      )
    }
  }

  const getLocationBadges = (assignments: UserWithAssignments["assignments"]) => {
    return assignments.map((assignment, index) => (
      <Badge key={index} variant="outline" className="text-xs">
        <MapPin className="h-3 w-3 mr-1" />
        {assignment.location_name}
      </Badge>
    ))
  }

  const getStats = () => {
    const totalUsers = users.length
    const assignedUsers = users.filter((u) => u.assignment_status === "assigned").length
    const unassignedUsers = users.filter((u) => u.assignment_status === "unassigned").length
    const aestheticians = users.filter((u) => u.role === "aesthetician").length
    const consultants = users.filter((u) => u.role === "consultant").length
    const admins = users.filter((u) => u.role === "admin").length
    const office = users.filter((u) => u.role === "office").length

    return {
      totalUsers,
      assignedUsers,
      unassignedUsers,
      aestheticians,
      consultants,
      admins,
      office,
    }
  }

  if (initialLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Comprehensive Staff Management
            </DialogTitle>
            <DialogDescription>Loading staff information across all locations...</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  const stats = getStats()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Comprehensive Staff Management
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => loadData()} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </DialogTitle>
          <DialogDescription>Manage all users across all locations in your organization</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {message && (
            <Alert
              variant={message.type === "error" ? "destructive" : message.type === "success" ? "default" : "default"}
            >
              <AlertDescription>{message.text}</AlertDescription>
            </Alert>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="assignments">Manage Assignments</TabsTrigger>
              <TabsTrigger value="users">All Users</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Statistics Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalUsers}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Assigned</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">{stats.assignedUsers}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Unassigned</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-orange-600">{stats.unassignedUsers}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Locations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{locations.length}</div>
                  </CardContent>
                </Card>
              </div>

              {/* Role Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Role Distribution</CardTitle>
                  <CardDescription>Breakdown of users by role</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-lg font-semibold">{stats.aestheticians}</div>
                      <div className="text-sm text-gray-600">Aestheticians</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold">{stats.consultants}</div>
                      <div className="text-sm text-gray-600">Consultants</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold">{stats.admins}</div>
                      <div className="text-sm text-gray-600">Admins</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold">{stats.office}</div>
                      <div className="text-sm text-gray-600">Office</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Location Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Location Summary</CardTitle>
                  <CardDescription>Staff count by location</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {locations.map((location) => {
                      const locationStaff = users.filter((user) =>
                        user.assignments.some((assignment) => assignment.location_id === location.id),
                      ).length

                      return (
                        <div key={location.id} className="flex justify-between items-center p-2 border rounded">
                          <span className="font-medium">{location.name}</span>
                          <Badge variant="outline">{locationStaff} staff</Badge>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="assignments" className="space-y-6">
              {/* Assignment Controls */}
              <Card>
                <CardHeader>
                  <CardTitle>Assign User to Location</CardTitle>
                  <CardDescription>Create new staff assignments</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select a user" />
                      </SelectTrigger>
                      <SelectContent>
                        {users
                          .filter((user) => user.role === "aesthetician" || user.role === "consultant")
                          .map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.first_name} {user.last_name} ({formatRoleName(user.role)})
                              {user.assignment_status === "assigned" && " - Currently Assigned"}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select a location" />
                      </SelectTrigger>
                      <SelectContent>
                        {locations.map((location) => (
                          <SelectItem key={location.id} value={location.id}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={handleAssignUser} disabled={!selectedUserId || !selectedLocationId || loading}>
                      {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
                      Assign
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Current Assignments */}
              <Card>
                <CardHeader>
                  <CardTitle>Current Assignments</CardTitle>
                  <CardDescription>All active user-location assignments</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {users
                      .filter((user) => user.assignment_status === "assigned")
                      .map((user) => (
                        <div key={user.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                <span className="text-gray-600 font-medium text-sm">
                                  {getInitials(user.first_name, user.last_name)}
                                </span>
                              </div>
                              <div>
                                <div className="flex items-center space-x-2">
                                  <p className="font-medium">
                                    {user.first_name} {user.last_name}
                                  </p>
                                  <Badge variant={getRoleBadgeVariant(user.role)}>{formatRoleName(user.role)}</Badge>
                                </div>
                                <p className="text-sm text-gray-600">{user.email}</p>
                                <div className="flex gap-1 mt-1">{getLocationBadges(user.assignments)}</div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              {user.assignments.map((assignment, index) => (
                                <Button
                                  key={index}
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleRemoveUser(
                                      user.id,
                                      assignment.location_id,
                                      `${user.first_name} ${user.last_name}`,
                                      assignment.location_name,
                                    )
                                  }
                                  disabled={loading}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="users" className="space-y-6">
              {/* Filters */}
              <Card>
                <CardHeader>
                  <CardTitle>Filter Users</CardTitle>
                  <CardDescription>Search and filter users by various criteria</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                      <SelectTrigger>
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
                      <SelectTrigger>
                        <SelectValue placeholder="Filter by status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="assigned">Assigned</SelectItem>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={locationFilter} onValueChange={setLocationFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filter by location" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Locations</SelectItem>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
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

              {/* Users List */}
              <Card>
                <CardHeader>
                  <CardTitle>Users ({filteredUsers.length})</CardTitle>
                  <CardDescription>All users matching your filter criteria</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {filteredUsers.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            <span className="text-gray-600 font-medium text-sm">
                              {getInitials(user.first_name, user.last_name)}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <p className="font-medium">
                                {user.first_name} {user.last_name}
                              </p>
                              <Badge variant={getRoleBadgeVariant(user.role)}>{formatRoleName(user.role)}</Badge>
                              {getStatusBadge(user)}
                              {user.is_active === false && (
                                <Badge variant="secondary" className="text-xs">
                                  Inactive
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600">{user.email}</p>
                            {user.assignments.length > 0 && (
                              <div className="flex gap-1 mt-1">{getLocationBadges(user.assignments)}</div>
                            )}
                          </div>
                        </div>
                        <div className="text-xs text-gray-500">
                          Created: {new Date(user.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                    {filteredUsers.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                        <p className="font-medium">No users found</p>
                        <p className="text-sm">Try adjusting your filters</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Footer */}
          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-gray-600">
              <p>
                💡 <strong>Tip:</strong> Admin and Office users automatically have access to all locations
              </p>
            </div>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
