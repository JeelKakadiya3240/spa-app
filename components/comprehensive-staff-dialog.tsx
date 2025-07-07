"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  Users,
  UserPlus,
  MapPin,
  Shield,
  Search,
  Edit,
  Trash2,
  Eye,
  UserCheck,
  UserX,
  Building,
  Activity,
} from "lucide-react"
import {
  getUsersWithLocations,
  getAllLocations,
  createUser,
  updateUser,
  deleteUser,
  assignUserToLocation,
  removeUserFromLocation,
  type UserProfile,
  type Location,
  type CreateUserData,
  type UpdateUserData,
} from "@/lib/user"
import { CreateUserForm } from "./create-user-form"
import { EditUserForm } from "./edit-user-form"
import { toast } from "sonner"

interface ComprehensiveStaffDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface StaffMember extends UserProfile {
  locations: Location[]
  location_ids: string[]
}

export function ComprehensiveStaffDialog({ open, onOpenChange }: ComprehensiveStaffDialogProps) {
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [locationFilter, setLocationFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showEditForm, setShowEditForm] = useState(false)
  const [showViewDetails, setShowViewDetails] = useState(false)

  // Load data
  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open])

  const loadData = async () => {
    setLoading(true)
    try {
      const [staffResult, locationsResult] = await Promise.all([getUsersWithLocations(), getAllLocations()])

      if (staffResult.success && staffResult.users) {
        setStaff(staffResult.users)
      } else {
        toast.error("Failed to load staff: " + (staffResult.error || "Unknown error"))
      }

      if (locationsResult.success && locationsResult.locations) {
        setLocations(locationsResult.locations)
      } else {
        toast.error("Failed to load locations: " + (locationsResult.error || "Unknown error"))
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast.error("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  // Filter staff based on search and filters
  const filteredStaff = staff.filter((member) => {
    const matchesSearch =
      member.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesRole = roleFilter === "all" || member.role === roleFilter
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && member.is_active) ||
      (statusFilter === "inactive" && !member.is_active)

    const matchesLocation =
      locationFilter === "all" || member.view_all_locations || member.location_ids.includes(locationFilter)

    return matchesSearch && matchesRole && matchesStatus && matchesLocation
  })

  // Handle staff creation
  const handleCreateStaff = async (userData: CreateUserData) => {
    try {
      const result = await createUser(userData)
      if (result.success && result.profile) {
        toast.success("Staff member created successfully")
        setShowCreateForm(false)
        await loadData() // Reload data
      } else {
        toast.error("Failed to create staff member: " + (result.error || "Unknown error"))
      }
    } catch (error) {
      console.error("Error creating staff:", error)
      toast.error("Failed to create staff member")
    }
  }

  // Handle staff update
  const handleUpdateStaff = async (userData: UpdateUserData) => {
    if (!selectedStaff) return

    try {
      const result = await updateUser(selectedStaff.id, userData)
      if (result.success && result.user) {
        toast.success("Staff member updated successfully")
        setShowEditForm(false)
        setSelectedStaff(null)
        await loadData() // Reload data
      } else {
        toast.error("Failed to update staff member: " + (result.error || "Unknown error"))
      }
    } catch (error) {
      console.error("Error updating staff:", error)
      toast.error("Failed to update staff member")
    }
  }

  // Handle staff deletion
  const handleDeleteStaff = async (staffId: string) => {
    if (!confirm("Are you sure you want to deactivate this staff member?")) return

    try {
      const result = await deleteUser(staffId)
      if (result.success) {
        toast.success("Staff member deactivated successfully")
        await loadData() // Reload data
      } else {
        toast.error("Failed to deactivate staff member: " + (result.error || "Unknown error"))
      }
    } catch (error) {
      console.error("Error deleting staff:", error)
      toast.error("Failed to deactivate staff member")
    }
  }

  // Handle location assignment
  const handleLocationAssignment = async (staffId: string, locationId: string, assign: boolean) => {
    try {
      const result = assign
        ? await assignUserToLocation(staffId, locationId)
        : await removeUserFromLocation(staffId, locationId)

      if (result.success) {
        toast.success(`Location ${assign ? "assigned" : "removed"} successfully`)
        await loadData() // Reload data
      } else {
        toast.error(`Failed to ${assign ? "assign" : "remove"} location: ` + (result.error || "Unknown error"))
      }
    } catch (error) {
      console.error("Error with location assignment:", error)
      toast.error(`Failed to ${assign ? "assign" : "remove"} location`)
    }
  }

  // Get role badge color
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "default"
      case "office":
        return "secondary"
      case "aesthetician":
        return "outline"
      case "consultant":
        return "destructive"
      default:
        return "secondary"
    }
  }

  // Get staff statistics
  const getStaffStats = () => {
    const total = staff.length
    const active = staff.filter((s) => s.is_active).length
    const inactive = total - active
    const byRole = staff.reduce(
      (acc, s) => {
        acc[s.role] = (acc[s.role] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    return { total, active, inactive, byRole }
  }

  const stats = getStaffStats()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Comprehensive Staff Management
          </DialogTitle>
          <DialogDescription>
            Manage all staff members, their roles, permissions, and location assignments
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs defaultValue="overview" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="staff-list">Staff List</TabsTrigger>
              <TabsTrigger value="locations">Location Assignments</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="flex-1 overflow-auto">
              <div className="space-y-6">
                {/* Quick Stats */}
                <div className="grid gap-4 md:grid-cols-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Active</CardTitle>
                      <UserCheck className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">{stats.active}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                      <UserX className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-red-600">{stats.inactive}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Locations</CardTitle>
                      <Building className="h-4 w-4 text-muted-foreground" />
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
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                      {Object.entries(stats.byRole).map(([role, count]) => (
                        <div key={role} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <Badge variant={getRoleBadgeColor(role)} className="mb-1">
                              {role}
                            </Badge>
                            <div className="text-2xl font-bold">{count}</div>
                          </div>
                          <Shield className="h-8 w-8 text-muted-foreground" />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2 flex-wrap">
                      <Button onClick={() => setShowCreateForm(true)}>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Add New Staff
                      </Button>
                      <Button variant="outline" onClick={loadData}>
                        <Activity className="h-4 w-4 mr-2" />
                        Refresh Data
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="staff-list" className="flex-1 overflow-auto">
              <div className="space-y-4">
                {/* Search and Filters */}
                <div className="flex gap-4 flex-wrap">
                  <div className="flex-1 min-w-64">
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search staff by name or email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-8"
                      />
                    </div>
                  </div>
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-40">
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
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={locationFilter} onValueChange={setLocationFilter}>
                    <SelectTrigger className="w-48">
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
                  <Button onClick={() => setShowCreateForm(true)}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add Staff
                  </Button>
                </div>

                {/* Staff List */}
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {loading ? (
                      <div className="text-center py-8">
                        <Activity className="h-8 w-8 animate-spin mx-auto mb-2" />
                        <p>Loading staff...</p>
                      </div>
                    ) : filteredStaff.length === 0 ? (
                      <div className="text-center py-8">
                        <Users className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-muted-foreground">No staff members found</p>
                      </div>
                    ) : (
                      filteredStaff.map((member) => (
                        <Card key={member.id} className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                <Users className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="font-medium">{member.full_name}</h3>
                                  <Badge variant={getRoleBadgeColor(member.role)}>{member.role}</Badge>
                                  {!member.is_active && <Badge variant="destructive">Inactive</Badge>}
                                </div>
                                <p className="text-sm text-muted-foreground">{member.email}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <MapPin className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">
                                    {member.view_all_locations
                                      ? "All Locations"
                                      : `${member.locations.length} location(s)`}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedStaff(member)
                                  setShowViewDetails(true)
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedStaff(member)
                                  setShowEditForm(true)
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteStaff(member.id)}
                                disabled={!member.is_active}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            </TabsContent>

            <TabsContent value="locations" className="flex-1 overflow-auto">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Location Assignments</CardTitle>
                    <CardDescription>Manage which staff members have access to each location</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-96">
                      <div className="space-y-4">
                        {locations.map((location) => {
                          const assignedStaff = staff.filter(
                            (s) => s.view_all_locations || s.location_ids.includes(location.id),
                          )

                          return (
                            <Card key={location.id} className="p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <h3 className="font-medium">{location.name}</h3>
                                  <p className="text-sm text-muted-foreground">
                                    {location.city}, {location.state}
                                  </p>
                                </div>
                                <Badge variant="outline">{assignedStaff.length} staff</Badge>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {assignedStaff.map((member) => (
                                  <Badge key={member.id} variant={member.view_all_locations ? "default" : "secondary"}>
                                    {member.full_name}
                                    {member.view_all_locations && " (All Access)"}
                                  </Badge>
                                ))}
                                {assignedStaff.length === 0 && (
                                  <span className="text-sm text-muted-foreground">No staff assigned</span>
                                )}
                              </div>
                            </Card>
                          )
                        })}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="analytics" className="flex-1 overflow-auto">
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Staff Distribution by Location</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {locations.map((location) => {
                          const assignedCount = staff.filter(
                            (s) => s.view_all_locations || s.location_ids.includes(location.id),
                          ).length

                          return (
                            <div key={location.id} className="flex items-center justify-between">
                              <span className="text-sm">{location.name}</span>
                              <Badge variant="outline">{assignedCount}</Badge>
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Activity</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {staff
                          .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
                          .slice(0, 5)
                          .map((member) => (
                            <div key={member.id} className="flex items-center gap-3">
                              <div className="w-2 h-2 bg-green-500 rounded-full" />
                              <div className="flex-1">
                                <p className="text-sm">{member.full_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  Updated {new Date(member.updated_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Create Staff Form Dialog */}
        {showCreateForm && (
          <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
              <CreateUserForm
                locations={locations}
                onSuccess={(user) => {
                  handleCreateStaff(user as any)
                }}
                onCancel={() => setShowCreateForm(false)}
              />
            </DialogContent>
          </Dialog>
        )}

        {/* Edit Staff Form Dialog */}
        {showEditForm && selectedStaff && (
          <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
              <EditUserForm
                user={selectedStaff}
                locations={locations}
                onSuccess={(user) => {
                  handleUpdateStaff(user as any)
                }}
                onCancel={() => {
                  setShowEditForm(false)
                  setSelectedStaff(null)
                }}
              />
            </DialogContent>
          </Dialog>
        )}

        {/* View Staff Details Dialog */}
        {showViewDetails && selectedStaff && (
          <Dialog open={showViewDetails} onOpenChange={setShowViewDetails}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Staff Details</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Full Name</Label>
                    <p className="text-sm">{selectedStaff.full_name}</p>
                  </div>
                  <div>
                    <Label>Email</Label>
                    <p className="text-sm">{selectedStaff.email}</p>
                  </div>
                  <div>
                    <Label>Role</Label>
                    <Badge variant={getRoleBadgeColor(selectedStaff.role)}>{selectedStaff.role}</Badge>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Badge variant={selectedStaff.is_active ? "default" : "destructive"}>
                      {selectedStaff.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>

                <Separator />

                <div>
                  <Label>Location Access</Label>
                  <div className="mt-2">
                    {selectedStaff.view_all_locations ? (
                      <Badge variant="default">All Locations Access</Badge>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {selectedStaff.locations.map((location) => (
                          <Badge key={location.id} variant="secondary">
                            {location.name}
                          </Badge>
                        ))}
                        {selectedStaff.locations.length === 0 && (
                          <span className="text-sm text-muted-foreground">No locations assigned</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Created</Label>
                    <p className="text-sm">{new Date(selectedStaff.created_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Label>Last Updated</Label>
                    <p className="text-sm">{new Date(selectedStaff.updated_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  )
}
