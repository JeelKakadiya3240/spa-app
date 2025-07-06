"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/hooks/use-toast"
import { DashboardLayout } from "@/components/dashboard-layout"
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Users,
  Stethoscope,
  Plus,
  Settings,
  Search,
  Building2,
  UserPlus,
  UserMinus,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react"
import {
  getAllLocations,
  createLocation,
  updateLocation,
  getLocationStaff,
  getUnassignedUsers,
  assignUserToLocation,
  removeUserFromLocation,
  getLocationTreatments,
  getAvailableTreatments,
  updateLocationTreatments,
  getLocationStats,
  debugLocationStaff,
  type Location,
  type StaffMember,
  type UserProfile,
  type LocationTreatment,
  type Treatment,
  type LocationTreatmentUpdate,
} from "@/lib/locations"

interface LocationWithStats extends Location {
  stats?: {
    totalTreatments: number
    activeTreatments: number
    inactiveTreatments: number
    staffCount: number
  }
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false)

  // Management dialog states
  const [locationStaff, setLocationStaff] = useState<StaffMember[]>([])
  const [unassignedUsers, setUnassignedUsers] = useState<UserProfile[]>([])
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [availableTreatments, setAvailableTreatments] = useState<Treatment[]>([])
  const [locationStats, setLocationStats] = useState<any>(null)
  const [debugInfo, setDebugInfo] = useState<any>(null)
  const [managementLoading, setManagementLoading] = useState(false)

  // Form states
  const [createForm, setCreateForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    phone: "",
    email: "",
    slug: "",
    timezone: "America/New_York",
  })

  const [editForm, setEditForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    phone: "",
    email: "",
    slug: "",
    timezone: "America/New_York",
  })

  // Load locations on mount
  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    try {
      setLoading(true)
      setError(null)

      const result = await getAllLocations()

      if (result.success) {
        // Load stats for each location
        const locationsWithStats = await Promise.all(
          result.locations.map(async (location) => {
            try {
              const stats = await getLocationStats(location.id)
              const staff = await getLocationStaff(location.id)

              return {
                ...location,
                stats: {
                  ...stats,
                  staffCount: staff.length,
                },
              }
            } catch (error) {
              console.error(`Error loading stats for location ${location.id}:`, error)
              return {
                ...location,
                stats: {
                  totalTreatments: 0,
                  activeTreatments: 0,
                  inactiveTreatments: 0,
                  staffCount: 0,
                },
              }
            }
          }),
        )

        setLocations(locationsWithStats)
      } else {
        setError(result.error || "Failed to load locations")
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      setError("Failed to load locations")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const result = await createLocation(createForm)

      if (result.success) {
        toast({
          title: "Success",
          description: "Location created successfully",
        })
        setIsCreateDialogOpen(false)
        setCreateForm({
          name: "",
          address: "",
          city: "",
          state: "",
          zip_code: "",
          phone: "",
          email: "",
          slug: "",
          timezone: "America/New_York",
        })
        loadLocations()
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to create location",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error creating location:", error)
      toast({
        title: "Error",
        description: "Failed to create location",
        variant: "destructive",
      })
    }
  }

  const handleUpdateLocation = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedLocation) return

    try {
      const result = await updateLocation(selectedLocation.id, editForm)

      if (result.success) {
        toast({
          title: "Success",
          description: "Location updated successfully",
        })
        loadLocations()
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update location",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating location:", error)
      toast({
        title: "Error",
        description: "Failed to update location",
        variant: "destructive",
      })
    }
  }

  const openManageDialog = async (location: Location) => {
    setSelectedLocation(location)
    setIsManageDialogOpen(true)
    setManagementLoading(true)

    // Populate edit form
    setEditForm({
      name: location.name,
      address: location.address,
      city: location.city,
      state: location.state,
      zip_code: location.zip_code || "",
      phone: location.phone || "",
      email: location.email || "",
      slug: location.slug,
      timezone: location.timezone,
    })

    try {
      // Load management data
      const [staffResult, unassignedResult, treatmentsResult, availableResult, statsResult, debugResult] =
        await Promise.all([
          getLocationStaff(location.id),
          getUnassignedUsers(),
          getLocationTreatments(location.id),
          getAvailableTreatments(),
          getLocationStats(location.id),
          debugLocationStaff(location.id),
        ])

      setLocationStaff(staffResult)
      setUnassignedUsers(unassignedResult)
      setLocationTreatments(treatmentsResult)
      setAvailableTreatments(availableResult)
      setLocationStats(statsResult)
      setDebugInfo(debugResult)
    } catch (error) {
      console.error("Error loading management data:", error)
      toast({
        title: "Error",
        description: "Failed to load location management data",
        variant: "destructive",
      })
    } finally {
      setManagementLoading(false)
    }
  }

  const handleAssignUser = async (userId: string) => {
    if (!selectedLocation) return

    try {
      await assignUserToLocation(userId, selectedLocation.id)

      toast({
        title: "Success",
        description: "User assigned to location successfully",
      })

      // Refresh data
      const [staffResult, unassignedResult] = await Promise.all([
        getLocationStaff(selectedLocation.id),
        getUnassignedUsers(),
      ])

      setLocationStaff(staffResult)
      setUnassignedUsers(unassignedResult)
    } catch (error) {
      console.error("Error assigning user:", error)
      toast({
        title: "Error",
        description: "Failed to assign user to location",
        variant: "destructive",
      })
    }
  }

  const handleRemoveUser = async (userId: string) => {
    if (!selectedLocation) return

    try {
      await removeUserFromLocation(userId, selectedLocation.id)

      toast({
        title: "Success",
        description: "User removed from location successfully",
      })

      // Refresh data
      const [staffResult, unassignedResult] = await Promise.all([
        getLocationStaff(selectedLocation.id),
        getUnassignedUsers(),
      ])

      setLocationStaff(staffResult)
      setUnassignedUsers(unassignedResult)
    } catch (error) {
      console.error("Error removing user:", error)
      toast({
        title: "Error",
        description: "Failed to remove user from location",
        variant: "destructive",
      })
    }
  }

  const handleTreatmentToggle = async (treatmentId: string, isActive: boolean) => {
    if (!selectedLocation) return

    try {
      const updates: LocationTreatmentUpdate[] = [
        {
          treatment_id: treatmentId,
          is_active: isActive,
        },
      ]

      await updateLocationTreatments(selectedLocation.id, updates)

      toast({
        title: "Success",
        description: `Treatment ${isActive ? "activated" : "deactivated"} successfully`,
      })

      // Refresh treatments
      const treatmentsResult = await getLocationTreatments(selectedLocation.id)
      setLocationTreatments(treatmentsResult)
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
    }
  }

  const filteredLocations = locations.filter(
    (location) =>
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
              <p className="text-muted-foreground">Manage your business locations</p>
            </div>
            <Skeleton className="h-10 w-32" />
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Alert className="max-w-md">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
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
            <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
            <p className="text-muted-foreground">Manage your business locations</p>
          </div>

          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create New Location</DialogTitle>
                <DialogDescription>Add a new business location to your system.</DialogDescription>
              </DialogHeader>

              <form onSubmit={handleCreateLocation} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Location Name *</Label>
                    <Input
                      id="name"
                      value={createForm.name}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Downtown Spa"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="slug">URL Slug *</Label>
                    <Input
                      id="slug"
                      value={createForm.slug}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, slug: e.target.value }))}
                      placeholder="downtown-spa"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    value={createForm.address}
                    onChange={(e) => setCreateForm((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder="123 Main Street"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={createForm.city}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, city: e.target.value }))}
                      placeholder="New York"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="state">State *</Label>
                    <Input
                      id="state"
                      value={createForm.state}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, state: e.target.value }))}
                      placeholder="NY"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="zip_code">ZIP Code</Label>
                    <Input
                      id="zip_code"
                      value={createForm.zip_code}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, zip_code: e.target.value }))}
                      placeholder="10001"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="(555) 123-4567"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="info@spa.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select
                    value={createForm.timezone}
                    onValueChange={(value) => setCreateForm((prev) => ({ ...prev, timezone: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="America/New_York">Eastern Time</SelectItem>
                      <SelectItem value="America/Chicago">Central Time</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Create Location</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="flex items-center space-x-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>

        {/* Locations Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredLocations.map((location) => (
            <Card key={location.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      {location.name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" />
                      {location.city}, {location.state}
                    </CardDescription>
                  </div>
                  <Badge variant={location.is_active ? "default" : "secondary"}>
                    {location.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    <span className="truncate">{location.address}</span>
                  </div>

                  {location.phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      <span>{location.phone}</span>
                    </div>
                  )}

                  {location.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      <span className="truncate">{location.email}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{location.timezone}</span>
                  </div>
                </div>

                {location.stats && (
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{location.stats.staffCount}</div>
                      <div className="text-xs text-muted-foreground">Staff</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{location.stats.activeTreatments}</div>
                      <div className="text-xs text-muted-foreground">Treatments</div>
                    </div>
                  </div>
                )}

                <Button onClick={() => openManageDialog(location)} className="w-full" variant="outline">
                  <Settings className="mr-2 h-4 w-4" />
                  Manage
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredLocations.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No locations found</h3>
            <p className="text-muted-foreground">
              {searchTerm ? "Try adjusting your search terms." : "Get started by creating your first location."}
            </p>
          </div>
        )}

        {/* Management Dialog */}
        <Dialog open={isManageDialogOpen} onOpenChange={setIsManageDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Manage {selectedLocation?.name}
              </DialogTitle>
              <DialogDescription>Configure location settings, staff assignments, and treatments.</DialogDescription>
            </DialogHeader>

            {managementLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="staff">Staff ({locationStaff.length})</TabsTrigger>
                  <TabsTrigger value="treatments">Treatments ({locationTreatments.length})</TabsTrigger>
                  <TabsTrigger value="debug">Debug</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  <form onSubmit={handleUpdateLocation} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-name">Location Name</Label>
                        <Input
                          id="edit-name"
                          value={editForm.name}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="edit-slug">URL Slug</Label>
                        <Input
                          id="edit-slug"
                          value={editForm.slug}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, slug: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-address">Address</Label>
                      <Input
                        id="edit-address"
                        value={editForm.address}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, address: e.target.value }))}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-city">City</Label>
                        <Input
                          id="edit-city"
                          value={editForm.city}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, city: e.target.value }))}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="edit-state">State</Label>
                        <Input
                          id="edit-state"
                          value={editForm.state}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, state: e.target.value }))}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="edit-zip">ZIP Code</Label>
                        <Input
                          id="edit-zip"
                          value={editForm.zip_code}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, zip_code: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-phone">Phone</Label>
                        <Input
                          id="edit-phone"
                          value={editForm.phone}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="edit-email">Email</Label>
                        <Input
                          id="edit-email"
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                        />
                      </div>
                    </div>

                    {locationStats && (
                      <div className="grid grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                        <div className="text-center">
                          <div className="text-2xl font-bold">{locationStats.totalTreatments}</div>
                          <div className="text-sm text-muted-foreground">Total Treatments</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{locationStats.activeTreatments}</div>
                          <div className="text-sm text-muted-foreground">Active</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-600">{locationStats.inactiveTreatments}</div>
                          <div className="text-sm text-muted-foreground">Inactive</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold">{locationStaff.length}</div>
                          <div className="text-sm text-muted-foreground">Staff Members</div>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <Button type="submit">Update Location</Button>
                    </div>
                  </form>
                </TabsContent>

                <TabsContent value="staff" className="space-y-4">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Current Staff ({locationStaff.length})
                      </h3>

                      {locationStaff.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <Users className="mx-auto h-8 w-8 mb-2" />
                          <p>No staff assigned to this location</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {locationStaff.map((staff) => (
                            <div key={staff.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div>
                                <div className="font-medium">
                                  {staff.first_name} {staff.last_name}
                                </div>
                                <div className="text-sm text-muted-foreground">{staff.email}</div>
                                <Badge variant="outline" className="text-xs mt-1">
                                  {staff.role}
                                </Badge>
                              </div>
                              <Button size="sm" variant="outline" onClick={() => handleRemoveUser(staff.user_id)}>
                                <UserMinus className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                        <UserPlus className="h-5 w-5" />
                        Available Staff ({unassignedUsers.length})
                      </h3>

                      {unassignedUsers.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <UserPlus className="mx-auto h-8 w-8 mb-2" />
                          <p>No unassigned staff available</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {unassignedUsers.map((user) => (
                            <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div>
                                <div className="font-medium">
                                  {user.first_name} {user.last_name}
                                </div>
                                <div className="text-sm text-muted-foreground">{user.email}</div>
                                <Badge variant="outline" className="text-xs mt-1">
                                  {user.role}
                                </Badge>
                              </div>
                              <Button size="sm" onClick={() => handleAssignUser(user.id)}>
                                <UserPlus className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="treatments" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Stethoscope className="h-5 w-5" />
                      Location Treatments
                    </h3>
                  </div>

                  {locationTreatments.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Stethoscope className="mx-auto h-8 w-8 mb-2" />
                      <p>No treatments configured for this location</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Treatment</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {locationTreatments.map((locationTreatment) => (
                          <TableRow key={locationTreatment.id}>
                            <TableCell className="font-medium">
                              {locationTreatment.treatment?.name || "Unknown Treatment"}
                            </TableCell>
                            <TableCell>
                              {locationTreatment.treatment?.category ? (
                                <Badge
                                  variant="outline"
                                  style={{
                                    backgroundColor: `${locationTreatment.treatment.category.color}20`,
                                    borderColor: locationTreatment.treatment.category.color,
                                    color: locationTreatment.treatment.category.color,
                                  }}
                                >
                                  {locationTreatment.treatment.category.name}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">No category</span>
                              )}
                            </TableCell>
                            <TableCell>
                              ${locationTreatment.price || locationTreatment.treatment?.base_price || 0}
                            </TableCell>
                            <TableCell>
                              {locationTreatment.duration_minutes || locationTreatment.treatment?.duration || 0} min
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {locationTreatment.is_active ? (
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                ) : (
                                  <XCircle className="h-4 w-4 text-red-600" />
                                )}
                                <span className={locationTreatment.is_active ? "text-green-600" : "text-red-600"}>
                                  {locationTreatment.is_active ? "Active" : "Inactive"}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Switch
                                checked={locationTreatment.is_active}
                                onCheckedChange={(checked) =>
                                  handleTreatmentToggle(locationTreatment.treatment_id, checked)
                                }
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </TabsContent>

                <TabsContent value="debug" className="space-y-4">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Debug Information</h3>

                    {debugInfo && (
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-medium mb-2">Location Info</h4>
                          <pre className="bg-muted p-3 rounded text-xs overflow-auto">
                            {JSON.stringify(debugInfo.location, null, 2)}
                          </pre>
                        </div>

                        <div>
                          <h4 className="font-medium mb-2">Raw Assignments ({debugInfo.assignments?.length || 0})</h4>
                          <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-32">
                            {JSON.stringify(debugInfo.assignments, null, 2)}
                          </pre>
                        </div>

                        <div>
                          <h4 className="font-medium mb-2">Test Query ({debugInfo.testQuery?.length || 0})</h4>
                          <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-32">
                            {JSON.stringify(debugInfo.testQuery, null, 2)}
                          </pre>
                        </div>

                        <div>
                          <h4 className="font-medium mb-2">Alt Query ({debugInfo.altQuery?.length || 0})</h4>
                          <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-32">
                            {JSON.stringify(debugInfo.altQuery, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
